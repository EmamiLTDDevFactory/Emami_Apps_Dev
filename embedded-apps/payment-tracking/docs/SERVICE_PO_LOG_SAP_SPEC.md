# Service PO log — SAP backend (built on EDS, 2026-12-11)

Transport request **EDSK9B0F1D** (task EDSK9B0F1E), package ZEMAMI. Nothing existing was changed except two
classes of service `ZMM_PO_FOLLOWUP_SRV`, and only by adding to them. `ZMM_SRV_DOCPO` is untouched.
Source copies: `sap-eds/`.

## New table `ZSRVPO_LOG` (transparent, client-dependent)
Key MANDT + EBELN. Fields: GUID (upload id), EMAIL (app user), ERNAM (SAP user), ERDAT/ERZET (when),
FILENAME, BUKRS, LIFNR, WAERS, NETWR (PO net value), ITEM_CNT. Release state is NOT stored.

## Write path — `ZCL_ZMM_PO_FOLLOWUP_DPC_EXT`
- New private method `LOG_SERVICE_PO`: one `MODIFY zsrvpo_log` row per created PO, after the PO's own commit.
  It swallows its own errors, so logging can never fail or undo an upload.
- `CREATE_DEEP_ENTITY` (`ZSrvPOUpload` branch): one call to it after each `create_service_po` that succeeded.
  `create_service_po` itself is not changed.

## Read path — entity set `ZSrvPOLogSet`
- `ZCL_ZMM_PO_FOLLOWUP_MPC_EXT` defines entity `ZSrvPOLog` / set `ZSrvPOLogSet` (regeneration-safe, SEGW model untouched).
- `DPC_EXT` redefines `GET_ENTITYSET`: `ZSrvPOLogSet` handled here, every other set goes to `super` unchanged.
- Needs an `Email eq '...'` filter (no email = no rows). Returns every logged PO, newest first (max 2000), so a
  Finance colleague's POs are visible too; `Email`/`Ernam` columns say who created each.
- `RelState` `R`/`U`, `RelTxt`: **Unreleased when EKKO-FRGRL = 'X'** (release still pending), Released otherwise
  (a PO with no strategy counts as released); a PO missing from EKKO shows `U` / "PO not found".
- Dates/times are strings: Erdat `YYYYMMDD`, Erzet `HHMMSS`; Netwr `1234.50`.

## PO copy PDF — entity set `ZPoCopySet` (transport EDSK9B0F1N)
`GET ZPoCopySet?$filter=Ebeln eq '...'` returns one row `{Ebeln, Mimetype, Value (PDF, base64)}`, or none when SAP prints
nothing. It calls the public `PRINT_FORM` of `ZCL_ZFMPODEVIATION_DPC_EXT` (the PO Approval form: draft until released, final
after), so PO Approval's own service is untouched. Needed because that service's filtered `PrintformSet` read is an empty
stub, its keyed read 500s as JSON, and `$value` is blocked by the Azure proxy. Verified on EDS for a service PO and a
released PO.

## Still open on SAP
- **Not yet verified end to end:** the write path (`LOG_SERVICE_PO` via a real upload). Syntax-checked and the read
  path is verified with test rows (removed). Run one real upload on EDS and check the row appears.
- Dashboard Posting Date: `Budat` is on `ZProvisionTrackSet` (added in SEGW as non-nullable, which made every row fail
  with a 500). Fixed: `MPC_EXT` makes it nullable and `zprovisiontracks_get_entityset` fills it with the latest GR /
  service-entry posting date of the item (EKBE). Items with neither yet (status 01) have no posting date, so a date
  range on the Dashboard leaves them out.
- Release `EDSK9B0F1D` and import to the production system before pointing the production build at it.
