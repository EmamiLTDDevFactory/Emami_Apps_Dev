# Supply protection (S/4HANA advanced ATP style, on ECC)

**Why.** Modern Trade key accounts carry fill-rate penalties and delisting risk. When stock is short, a small order from
a low-priority customer can be confirmed first and use up stock that a key account needed. S/4HANA solves this with
*supply protection* in advanced ATP (app "Manage Supply Protection", F4569). ECC has no such feature. ECC's product
allocation caps quantities; it does not reserve them. So the same rules are built here.

## Rules (same as S/4HANA)
| | |
|---|---|
| Protection object | Material + plant, bucket type (week Mon-Sun / month), validity on the requested delivery date, mode |
| Protection group | Characteristic combination (sold-to, customer group, sales org, channel; empty = any), priority (1 = highest), protected quantity per bucket, optional per-bucket quantities |
| Which group | The highest-priority group whose characteristics the order matches; no match = unprotected demand |
| Consumption | Confirmed quantities of open orders of the group, in the bucket of their delivery date. A rejected or deleted item gives the quantity back. The app recomputes this every time, so there is no ledger to drift |
| Who must leave what | An order must leave the remaining protection of every **higher**-priority group. It may use its own group's protection and that of lower groups. Unprotected demand leaves all of it |
| Expiry | Unused protection ends with its bucket; past buckets protect nothing |
| Not a cap | A protected group may order more than its protection, out of free stock (a cap is product allocation, which is a different feature) |
| Modes | **Log only** (default): confirm as today, show and log what would be kept back. **Protecting**: confirm at most free stock minus what is held for others. **Off** |

Sources: SAP community, "Supply protection: reserve stock for specific customers and markets" (2021); SAP S/4HANA
advanced ATP product page; SAP KBA 3649071 (planning-horizon limit of supply protection).

## Where it applies
1. **In the app, now.** Retailer POs: the engine keeps protected stock for higher groups. A line can still be ordered,
   but it shows "Supply protection: N PC kept for Key accounts" and confirms only the rest. The "What if I order?" check
   uses the same rules. Screen: Sell > Supply protection (maintained by approvers, visible to everyone).
2. **In SAP, for every sales order, after activation.** ZCL_MT_SUPPLY_PROTECT=>CHECK runs inside the sales-order stock
   check, so VA01, EDI (IDoc) and BAPI orders (including the ones the app creates) follow the same rules. This is where
   S/4HANA has it too. It is safe for other channels: it does nothing unless TVARVC ZMT_SP_ACTIVE = X **and** a
   protection object exists for that material and plant. Each object can start in log mode.

## SAP objects (package ZMT_O2C, uncompiled until activated)
- `sap/ddic/ZMT_SP.tabl.txt`: ZMT_SP_OBJ, ZMT_SP_GRP, ZMT_SP_CHR, ZMT_SP_QTY, ZMT_SP_LOG, TVARVC ZMT_SP_ACTIVE.
- `sap/abap/ZCL_MT_SUPPLY_PROTECT.clas.abap`: CHECK (same cases as `backend/mtCommandCentre/tests/supplyprotect.test.js`).
- ZMT_O2C_SRV: entity SupplyProtectionSet (GET list, PUT one object with its groups) that writes the four tables. The
  app then saves there instead of its own store (`/supply-protection` PUT), and reads ZMT_SP_LOG for the dashboard.

## Hook in the ECC stock check (open checks before activation)
- **Hook.** Use the sales availability-check user exit `USEREXIT_AVAILABILITY_OUT` (include FV45VFZY, program SAPFV45V).
  After the standard check, reduce the confirmed quantity of the schedule lines to `rs-confirm` when `rs-enforce = X`.
- **Check 1.** In SE80, confirm that the include and form exist in EDS 900 and are not already used by another
  enhancement. If they are, add this as one more call inside that enhancement, never as a replacement.
- **Check 2.** Confirm the confirmed-quantity field to change in that form (the ATP result table versus XVBEP-BMENG) on
  a test order with two schedule lines, before switching TVARVC on.
- **Check 3.** Run with every object in log mode for one to two weeks. Compare ZMT_SP_LOG with what planners expected,
  then switch the key materials to Protecting.
- **Not covered.** Rescheduling (V_V2) and backorder processing (V_RA) also run the stock check, so they follow the
  same exit. That matches S/4, where backorder processing respects supply protection.
