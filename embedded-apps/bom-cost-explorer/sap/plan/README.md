# ZCL_MM_BOM_COST_PLAN (production plan breakup)

`zcl_mm_bom_cost_plan.orig.abap` is the class as it was on EDS on 14.12.2026 (first copy into the repo), `zcl_mm_bom_cost_plan.abap` the current one.

## 14.12.2026 - assemblies at every level get the "last production plant" BOM too (request EDSK9B0F31)

An FG without a BOM in its plant already takes the BOM of the plant that last produced it (`find_fallbacks`, goods receipts 101 with a production order in the last
`PLAN_PROD_DAYS` days, default 730). The same rule now applies to every item of the breakup, at every level:

- `explode_group` explodes the FG as before; `absorb` (new) takes each explosion into the node list (the old loop body) and, with the Fallback switch on, collects the leaves
  (no deeper line follows) with their month quantities.
- `asm_resolve` (new) keeps only leaves that have an active BOM (`ZBOMACT`) in some plant but not in their own plant, and asks `find_fallbacks` for the plant of their last
  production (answers cached in `mt_asm` for the request). Raw and packing materials have no BOM anywhere and drop out at once.
- Each found assembly is exploded in the source plant per month and its lines hang under it (`xid` keeps the explosions apart); new leaves of that BOM go round again
  (6 passes at most; a material already above it in the chain is never broken again).
- Rows of a borrowed assembly BOM carry their own `BOM_SRC = LASTPROD`, `BOM_PLANT`, `BOM_SRC_DATE`, are costed at that plant, and one message per assembly is added
  ("Assembly 250001410 broken with the BOM of plant UN09 (last production ...)"). With Fallback off nothing changes.

Tested on EDS (rolled back, `PLAN_PROD_DAYS` raised for the test): FG 250000513 / UN07: 13 items without, 18 with (5 lines under WIP 250001410 from plant UN09);
FG 400002015 / UN02: 2 without, 4 with (2 lines under WIP 250000435 from plant UN07).
