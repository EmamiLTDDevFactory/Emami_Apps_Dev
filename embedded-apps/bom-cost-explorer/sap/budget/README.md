# Budget rate (RM Budget) SAP classes — copies of what is active on EDS

## 11.12.2026: approved rate also goes to ZCOMPONENT / ZCOMPONENT_N (transport EDSK9B0F1P)

`ZCL_BOM_BUD_APPROVAL=>publish_rates`, called after the APPROVE status update of ZBOM_BUD_RATE (which stays as it was). Per approved rate row:
India (LAND1 = IN) writes `ZCOMPONENT` for every plant of the country where the material is extended (MARC, not flagged for deletion, T001W-LAND1 = IN); any other country writes `ZCOMPONENT_N` (LAND1, AYU_COS = 'A') for its extended plants.
Rate = FINAL_BASIC (BASIC / TOTAL, B_RATE), FREIGHT = FRT_TOTAL, LANDED = LANDED_RATE (basic if empty), price unit, UoM, currency, validity from the rate row; category 'A'. MODIFY by table key, so re-approving updates and the other columns stay. No table structure changed. A material extended in no plant of the country gets no row.
**Valid from / Valid to / year are typed in at the approval** (Review tab, Approve): sent as HistFrom / HistTo and the year in Reason (the action entity has no own properties for them) and saved to ZCOMPONENT / ZCOMPONENT_N; without them the rate row's own values are used. Packing material: the Finalise dialog sends ValidFrom / ValidTo and the year in Descr, used for the same two tables only (the scenario keeps its own period).
**Overall delivery charge = average of the plant totals (EDSK9B0F2S):** the plain average of the plant totals of the plants that have a charge (excluded plants and plants without a charge out); it is the History "Delivery Charges", the HO00 freight and the freight of plants without a charge of their own (build_rows, History loader via BudFrtPlntSet, CDS ZI_BUD_FRT_TOTSUM / ZI_BUD_FRT_TOTAL, ZI_BUD_FRT_PLANT got Excluded). The condition-wise weighted figure (FrtDtlSet, 11.687 style) stays only in the old Freight breakup dialog.
**ZCOMPONENT layout / approval plant freight window (EDSK9B0F2Q):** build_rows reads each plant's delivery charge over the History window of the rates' budget year (01.04.(year-1) to 31.03.(year), the Generate / History default), no longer the last 365 days from today (which found no lines for a past year and gave every plant the consolidated charge).
**Delivery charge CDS views to validate the data (EDSK9B0F2O, sources in cds/):** all take p_date_from / p_date_to (the History window), amounts in the document currency (the app converts to INR at the plant's rate; INR plants match 1:1).
`ZI_BUD_FRT_PLCOND` (sums per material, plant, condition type) -> `ZI_BUD_FRT_PLRATE` (Rate = amount / quantity, Excluded = X for KOSM HEMA UN01 UN03-06) -> `ZI_BUD_FRT_PLANT` (PlantTotal = sum of the condition rates: the ZCOMPONENT freight of that plant) and `ZI_BUD_FRT_OVAGG` -> `ZI_BUD_FRT_OVERALL` (all plants, excluded left out) -> `ZI_BUD_FRT_TOTAL` (DeliveryCharge = the History screen's Delivery Charges). Data preview: `SELECT * FROM zi_bud_frt_plant( p_date_from = '20230401', p_date_to = '20240331' ) WHERE matnr = '000000000100003292'`. Checked on EDS: material 150002936 UN02 0.136429 in PLANT and TOTAL = the service figures.
**Plant delivery charge = same method as the History Delivery Charges (EDSK9B0F2M):** per plant and condition type the total actual amount (group currency) / the total actual quantity of every delivery-cost line (ZI_BUD_FREIGHT_LATEST over EKBZ, PO date in the window, lines without quantity skipped), the plant total = the sum of all condition types (before: only the latest line per condition type, 4 types, standard figures as fallback). Checked on EDS: material 150002936 plant UN02 0.136429 = FrtDtlSet.
**Plant-wise delivery charges and excluded plants (EDSK9B0F2K, whole classes + structures ZBOM_S_COMP_PREV, ZBOM_S_FRT_PLNT):** entity BudFrtPlnt / BudFrtPlntSet (filters Matnr, Land1, HistFrom, HistTo; ZCL_BOM_BUD_APPROVAL=>frt_plants / frt_core, the same code build_rows takes the plant freight from) feeds the History screen's "Plant-wise delivery charges" dialog. Plants KOSM, HEMA, UN01, UN03-UN06 (ZCL_BOM_BUD_APPROVAL=>is_excluded_plant) get no ZCOMPONENT / ZCOMPONENT_N row and no plant delivery charge (HO00 stays); packing material finalise skips them as extra plants. zcl_zmm_bom_cost_dpc_ext.abap here is the full live source (the new block sits before BudCompPrevSet in get_entityset).
**SAVEDRAFT (EDSK9B0F24):** action of BudRateActionSet, MatnrCsv = `MATNR~DERIVED~SOURCE~DELIVERYCHARGES;...`, writes the History screen's derived rate and delivery charges (as FRT cond TOTA) onto the draft rows (status D / V), final basic follows unless adjusted / overridden, landed = final + delivery charges. An unknown action now changes nothing. App: only with NEXT_PUBLIC_BUDGET_SAVEDRAFT=1 at build time, after this transport is on the SAP system the app reads.
**ZCOMPONENT preview (EDSK9B0F1Y):** structure ZBOM_S_COMP_PREV (zbom_s_comp_prev.create.abap = the temporary class that created it), entity BudCompPrev / set BudCompPrevSet (MPC_EXT define, DPC_EXT get_entityset block, read only, filters Gjahr, Land1, ApprStatus, Matnr, ValidFrom, ValidTo, TgtYear) fed by ZCL_BOM_BUD_APPROVAL=>preview; the approval itself writes the same rows (build_rows -> publish_rates). The DPC_EXT change is a whitelist entry and one block before the MatGrpSet block in /iwbep/if_mgw_appl_srv_runtime~get_entityset. App: components/budget-mgmt/CompPreview.tsx in Rates & Edit and Review.
**Mapping (EDSK9B0F1W):** ZCOMPONENT-BASIC (ZCOMPONENT_N-B_RATE) = the budget **Derived rate** (DERIVED_RATE, currency DERIVED_CURR), the same for every plant of the material; TOTAL = BASIC; FREIGHT = **Delivery charges** (FRT_TOTAL), plant-wise where the plant has its own, HO00 = the consolidated material-level delivery charge; LANDED = BASIC + FREIGHT. Packing material: BASIC = its budget rate, FREIGHT = its delivery charges, same HO00 rule.
**Saving rules (earlier transport EDSK9B0F1S):** the basic rate is the same for every plant of the country; India also gets plant HO00 (even if the material is not extended there). FREIGHT = delivery charges: the plant's own charge (ZCL_BOM_RATE_DERIV->attach_freight for that plant) where it has one, else the overall average of the rate row (FRT_TOTAL); HO00 always the average. Freight and landed (= basic + freight) are written only when the basic rate is not blank.
Tested on EDS in a rolled-back run: IN material in 9 plants -> 9 ZCOMPONENT rows; LK material -> 2 ZCOMPONENT_N rows.

Not generated: kept so the app's budget logic and SAP stay readable side by side. Transport **EDSK9B0ERF** (with the CSTB / CSTO exclusion views).

## 07.12.2026: second weighted average, on the invoices (MIRO) (transport EDSK9B0EX4)

`ZI_BASPRC_IR_DOC` (EKBE VGABE = 2 with a quantity; SHKZG H = credit memo = negative quantity and amounts), `ZI_BASPRC_IR_ITEM` (PO data, same exclusions as the MIGO version: held / deleted POs, orgs outside the 13, CSTB / CSTO, subcontracting PSTYP 3, 3P -> 3P) and
`ZI_BASPRC_IR_GRP` (group currency at the invoice posting date). Quantity = invoiced quantity in base unit, value = invoiced amount (EKBE-DMBTR local, WRBTR document currency; delivery-cost lines have no quantity so they stay out).
`BasePrcDetSet` takes the filter `Basis eq 'MIRO'` (new filterable property Basis, structure field BASIS appended to ZBOM_S_BASPRC_DTL): rows are then invoice lines, field Podate = invoice posting date, Qtybase / Valuelocal = invoiced quantity / amount. Default (no Basis) = goods receipts, unchanged.
The History grid shows `Avg Base Price (MIGO)` and `Avg Base Price (MIRO)`, the breakup popup switches between the two.

## 04.12.2026 (2): weighted average from GR quantity and GR value (transport EDSK9B0EWO)

`ZI_BASPRC_GR_DOC` (new, signed GR 101 / reversal 102 lines of EKBE) feeds `ZI_BASPRC_ITEM`, which is now **one row per goods-receipt document line** (keys add GrYear / GrDocument / GrDocItem; _C2 and _GRP carry them).
GR qty = received quantity in base unit; GR value = PO base price (base conditions only, no freight / duty) x received quantity, in local currency at the rate posted with the receipt (EKBE-DMBTR / WRBTR, PO rate when absent); group value converted at the GR posting date.
Excluded: purchasing orgs CSTO / CSTB (and anything outside the 13 orgs), subcontracting items (EKPO-PSTYP 3), POs with supplying plant 3P.. and receiving plant 3P.. (EKKO-RESWK / EKPO-WERKS).
`ZI_BASPRC_MATL_AGG` = sum over the GR lines posted in the range; `BasePrcDetSet` returns one row per GR line (field Podate = GR posting date, Qtybase / Valuelocal = GR qty / value). No gateway model change.

## 04.12.2026: average base price by goods-receipt posting date (transport EDSK9B0EW4)

A PO line now counts in the average base price when its goods receipt (latest movement 101 posting date, EKBE-BUDAT) falls in the From / To range; PO creation date (EKKO-BEDAT) no longer matters, and a PO with no GR yet is left out.
`ZI_BASPRC_GR_RAW` adds PostingDate, `ZI_BASPRC_GR_QTY` LastGrDate, `ZI_BASPRC_ITEM` / `_C2` / `_GRP` carry GrDate, `ZI_BASPRC_MATL_AGG` filters on it.
`BasePrcDetSet` (class ZCL_ZMM_BOM_COST_DPC_EXT) filters on GrDate and sends it in the existing `Podate` field (no model change); the app labels it "GR posting date".

## 03.12.2026: held POs out of the average base price (transport EDSK9B0EVK)

`ZI_BASPRC_ITEM` (the single PO-item source behind ZI_BASPRC_ITEM_C2 / _GRP / _MATL_AGG / _MATL, i.e. the weighted average and the PO lines of BasePrcDetSet)
now has `and ekko.memory = ''`: a held PO (EKKO-MEMORY = 'X') never counts. Active on EDS; 0 held POs left in the view (EDS has 210 of ~302k).
The history-window grid average itself is restated in the app from BasePrcDetSet (see `withWindowBase` in src/lib/budgetMgmt/rules.ts).

## 29.11.2026 changes (every change is marked `(29.11.2026)` in the source)

Only these two classes changed; the shared CDS views (ZMM_INFO_RATE_MATL, ZMM_CONT_RATE_MATL, ZI_BUD_HIST_PURCHASE ...) are untouched.
Callers of the classes: only the budget sets of ZMM_BOM_COST_SRV (BudHistSet, BudRateSrcDtlSet, ...) and ZCL_BOM_BUD_APPROVAL (Generate Draft Rates).

1. `ZCL_BOM_RATE_DERIV->load_history`, step 5: a material **not bought** in the history window (no 101 / 102 / 122 / 123 in the 13 purchasing
   orgs) but **consumed** (261 less 262) in the country gets one row with nil quantity / value and its **moving average price** as AvgRate
   (MBEW-VERPR / PEINH, plain valuation, weighted by each plant's consumption; plants KOSM, HEMA, UN01, UN03-06 left out). Category = by value 0.
   Bought materials: unchanged.
2. `derive_basic_rate`: such a row (NetQty 0 and AvgRate > 0, which a bought material never has) takes that price, source **CMAP**, no market
   rate, no Info record / Contract; `attach_freight` adds no freight to CMAP. Every other row takes the unchanged path.
3. `ZCL_BOM_BUD_APPROVAL->generate_draft_rates`: a chosen source (SourceSel) is not applied to such a row; it keeps the moving average price.
4. `get_rate_by_source` CONTRACT / INFOREC (BudRateSrcDtlSet and Generate with a chosen source): the **latest** contract / Info record of
   company code + material, whatever the history window (it used to drop a record that started outside the window, leaving none);
   valid-from not in the future (filters the 9999 records), rate > 0, purchasing orgs CSTB / CSTO excluded. Read from ZMM_CONT_RATE / ZMM_INFO_RATE_BASE.

Verified on EDS: IN / ROH / 01.04-29.11.2026: 16 purchase rows as before + 5 moving-average rows (100000215 = MBEW 46.54 at UN11);
BudRateSrcDtlSet 100000523 now returns its last contract (2014) and Info record (2020), which were blank before.

## 14.12.2026 - Packing material budget follows the raw material rules

Request EDSK9B0F2U (`ZCL_PKG_BUDGET_CALC`, `ZCL_ZMM_BOM_COST_DPC_EXT`, `ZCL_BOM_BUD_APPROVAL`, whole classes).

- **Final approval (`finalize`)**: the plant delivery charge is the weighted one of the raw material budget (`ZCL_BOM_BUD_APPROVAL=>FRT_PLANTS`, History window of the
  typed budget year: 01.04.(year-1) - 31.03.(year)). Overall = plain average of the plant totals of the non-excluded plants that have a charge. `HO00` and plants without a
  charge of their own get the overall figure; plants with one keep it. Where the window has no delivery lines at all, the scenario row's own charge is the fallback.
  A plant of a material reached from several scenario rows is written once; plants KOSM, HEMA, UN01, UN03-UN06 stay excluded, `HO00` stays.
- **`PREVIEW`**: `ZCL_PKG_BUDGET_CALC->PREVIEW( scenario )` runs the same code as `FINALIZE` with `mv_dry` set (no writes, no status change) and returns the `ZBOM_S_COMP_PREV` rows.
  Served by the existing `BudCompPrevSet` with the filter `Tabname eq 'SCEN=<scenario id>'` (plus `ValidFrom` / `ValidTo` / `TgtYear` as typed).
- **`BudFrtPlntSet` with `Land1 eq '*'`** returns the plants of every country (the packing screen does not know the country of a row); each row carries its plant's own country.
- App: Packing budget gets a tab "ZCOMPONENT layout" and the Freight / unit cell of a material opens the plant-wise delivery charges.
- Tested on EDS (rolled back): window with data gives UN02 own 0.0401, `HO00` and a plant without a charge the average; window without data falls back to the scenario charges.

## 14.12.2026 - plant rules per country for ZCOMPONENT / ZCOMPONENT_N and the plant delivery charges (in request EDSK9B0F2U)

`ZCL_BOM_BUD_APPROVAL=>IS_EXCLUDED_PLANT( werks [, land1 ] )` now decides by country (the country is read from `T001W` when not given):

- **IN (and any other country):** every plant except UN01, UN03, UN04, UN05, UN06, KOSM, HEMA, UN9A and DP*. So 3P*, UN02, UN07, UN08, UN09, UN11, UN13, UN9B ... are updated. `HO00` (India's consolidated line) is never excluded.
- **BD:** only UB01 (ZCOMPONENT_N). **LK:** only UL01 and EMOX (ZCOMPONENT_N).
- The delivery charge is per plant (the plant's own charge, else the overall average of the non-excluded plants of that country). `HO00` is India only.
- One rule for RM approval, packing finalise (the scenario row's own plant is checked too), the History "Delivery Charges" and the plant-wise dialog.
- Rows are still written only for plants where the material is extended (MARC, not flagged for deletion).

## 14.12.2026 - CDS views on the budget tables (request EDSK9B0F3L)

`ZI_BUD_FBUDCOST_SUM` (SQL view `ZVBUDFSUM`) on `ZMM_FBUDCOST_SUM` and `ZI_BUD_FBUDCOST_DET` (`ZVBUDFDET`) on `ZMM_FBUDCOST_DET`: every field of the table (all except `MANDT`),
key fields as the table's keys, names in camel case (`COST_PERPC1` -> `CostPerpc1`, `ZSKUGRCODECRS` -> `Zskugrcodecrs`, as in the OData sets). Read only, no authorization check
(`#NOT_REQUIRED`), no filter or join: they show the saved budget versions (status I = initiated, A = approved) as they are. Checked on EDS: 7 / 34 rows, same as the tables.

**Summary total = split total (2026-12-15, request EDSK9B0F4J, class ZCL_MM_BUDGET_COST):** "Remove manufactured WIP / FRT2 lines" (check1) deletes the manufactured (XTLTY M) rows from the split AFTER the roll-up, so a manufactured WIP row that has its own ZCOMPONENT rate was still counted in the summary (on top of its children) while the split no longer showed it. `step_rollup_summary` now skips exactly the rows check1 will delete (same rule incl. the `ZMM_BUD_REMOVE_WIP_FRT2_ONLY` switch), so every summary cost column, plan cost and WIP cost equal the sum of the split rows. WIP row data (WIP code, base / used qty) is still read from that row. Checked on EDS (plant UN11, FG 400001790, temporary rates, removed afterwards): option on 65.333 = 65.333, option off 65.833 = 65.833.

**Job-work / subcontracted FGs without a production version (2026-12-16, request EDSK9B0F5A, class ZCL_MM_BUDGET_COST `step_explode_bom`):** a BOM was exploded only when the FG had a valid, unlocked production version (MKAL, usage 1) or special procurement key 30. A job-work FG made without process orders has no production version, so it came out with no components. Now an FG with NO production version at all (no MKAL row for the plant) is exploded from its active BOM (ZBOMACT). An FG whose production versions exist but are locked or expired is still left out, as before. Checked on EDS in a rolled-back test: FG 400000095 UN13 with its production version removed: before the change summary 0 / split 0, after 1 / 5 (same as with the production version); FG 400001790 with the FG and its WIP item both without production version: split 5 = 5.
