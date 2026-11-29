# MigoDtlSet (Freight analysis > PO line breakup > Goods receipt details)

Read-only entity set on ZMM_BOM_COST_SRV, key `Mblnr` + `Mjahr`, bound to table MIGO_BADI_EXAMP2 (append ZAMIGO_BADI_EXAMP2:
gate entry, truck, weights, LR, transporter, permit, ARE-3, route, mode, days, SF compliance, remarks).

- Filter: `Mblnr` (required, at most 500 per call, ALPHA IN applied) and optionally `Mjahr`. The app sends documents or-ed and years or-ed
  and keeps the exact pairs itself (src/lib/freight/migo.ts).
- Only goods-receipt postings (EKBE Vgabe 1) are looked up: their Belnr / Gjahr are MBLNR / MJAHR.
- Active on EDS since 2026-11-29 in transport EDSK9B0ER0 (same request as the Variance check). NGQ / NWP answer "not available" until it is imported;
  the drawer then shows that message in the MIGO section only, the rest of the drawer is unchanged.

Source of the change: migo_dtl.abap.
