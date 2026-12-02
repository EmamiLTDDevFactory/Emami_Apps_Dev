# Budget rate (RM Budget) SAP classes — copies of what is active on EDS

Not generated: kept so the app's budget logic and SAP stay readable side by side. Transport **EDSK9B0ERF** (with the CSTB / CSTO exclusion views).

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
