# MigoDtlSet (Freight analysis > PO line breakup > Goods receipt details)

Read-only entity set on ZMM_BOM_COST_SRV, key `Mblnr` + `Mjahr`, bound to table MIGO_BADI_EXAMP2 (append ZAMIGO_BADI_EXAMP2:
gate entry, truck, weights, LR, transporter, permit, ARE-3, route, mode, days, SF compliance, remarks).

- Filter: `Mblnr` (required, at most 500 per call, ALPHA IN applied) and optionally `Mjahr`. The app sends documents or-ed and years or-ed
  and keeps the exact pairs itself (src/lib/freight/migo.ts).
- Only goods-receipt postings (EKBE Vgabe 1) are looked up: their Belnr / Gjahr are MBLNR / MJAHR.
- Active on EDS since 2026-11-29 in transport EDSK9B0ER0 (same request as the Variance check). NGQ / NWP answer "not available" until it is imported;
  the drawer then shows that message in the MIGO section only, the rest of the drawer is unchanged.

Source of the change: migo_dtl.abap.

## PoConfSet: inbound deliveries + goods supplier of a PO line (EDSK9B0ESV, on EDS 30.11.2026)
Sources: `po_conf.abap` (MPC_EXT `poconf_define` + DPC_EXT branch), structure `zpoconf_s_row.ddls.txt` (ZPOCONF_S_ROW). Model stamp 20261130180000.
ME23N > item > Confirmations (EKES): inbound delivery (VBELN), created on (ERDAT), delivery date (EINDT); goods supplier = EKKO-LIFNR + LFA1-NAME1.
One header row per PO (Ebelp 00000, Etens 0000) carries the supplier even when the PO has no confirmation. Filter: Ebeln (required, max 500), Ebelp.
The app (PO view of Freight analysis) shows Goods supplier, Inb. delivery, Dlv. created, Dlv. date and In transit (days) = gate entry date (MIGO Gtdt)
- delivery created on; each delivery is paired with the first gate entry on or after its creation date.
Basis: release EDSK9B0ESV and import into NGQ, then NWP (after EDSK9B0ER0, which brought MigoDtlSet).

## MatGrpSet: material group by material (EDSK9B0ESV, on EDS 30.11.2026)
Sources: `mat_grp.abap` (MPC_EXT `matgrp_define` + DPC_EXT branch), structure `zmatgrp_s_row.ddls.txt` (ZMATGRP_S_ROW). Model stamp 20261130200000.
Key Matnr (filter required, max 500): Mtart, Matkl (MARA), Wgbez (T023T). Used by the Freight analysis MIS to put each material in an MIS category
(LLP, RRBO, RIGID, CHEMICALS, FLEXIBLE, PERFUMES, HERBS, OTHERS; default mapping in src/lib/freight/mis.ts, changeable on screen).
Until EDSK9B0ESV is in NGQ / NWP the MIS shows every material as OTHERS with a note.

**Freight analysis: From / To date = MIGO date (2026-12-15, request EDSK9B0F4X):** SAP (`ZCL_MM_BOM_COST_FREIGHT`, AllItems path) used to read the PO lines whose PO date (EKKO-AEDAT) lay in [today - FreightDays, today] and ignored BudatFrom / BudatTo; the app then cut the rows again on the PO date. Now, when BudatFrom / BudatTo are sent, a PO line is read when it has a goods receipt (EKBE VGABE 1, debit S) posted in that range and ALL its postings come back, with the new property `Migodate` (latest receipt date inside the range; structure ZMM_COST_BOM_S_FREIGHT, MPC property added). The app applies From / To to `Migodate` (falls back to the PO date on an older SAP). FreightDays is only used by a call without dates; the look-back box is removed from the screen (the saved value is still sent). Checked on EDS plant UN08 (2012 data): MIGO ranges return only lines with a receipt in the range, including POs dated before it.
