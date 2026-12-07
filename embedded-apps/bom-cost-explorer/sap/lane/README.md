# Budget > Lane wise shipments (logistics budget)

Lanes (mother godowns and their depots from table ZMGD_DEPOT, WERKS = depot, M_WERKS = mother godown):
- `MFG2MG` manufacturing unit (any plant that is not a mother godown) to a mother godown
- `MG2DEP` mother godown to a selling depot
- `OTHER` everything else (shown as "Other movements", counted in the overall quantity)

CDS (package ZEMAMI), read in this order:
`ZI_SHP_DTL_BASE` (ZMMSHIPMNTDTL items, as the report ZMM_SHIPMENT_DTL_TRUCK_DTL; UMREZ = cartons, widened to dec 15) ->
`ZI_SHP_FRT_DLV` (freight per delivery: VFKN-NETWR by VFKN-REBEL, currency VFKP-WAERS; VFKN-VBELN is empty) ->
`ZI_SHP_DLV_CTN` (cartons and freight per shipment + delivery; shipment date is a grouping column so a date filter is applied before grouping) ->
`ZI_SHP_ITM` (item rows: lane type, CRS = MARA-ZSKUGRCODECRS, freight shared over the delivery's items by cartons; helper views `ZI_MG_PLANT`, `ZI_MG_DEPOT`) ->
`ZC_SHP_LNCRS` (month x lane x route x plants x CRS) and `ZC_SHP_BRK` (shipment + delivery breakup).
`ZI_SHP_COST_ITEM` / `ZI_SHP_COST_DLV` / `ZI_SHP_DLV` / `ZC_SHP_LANE` (+ `LaneSet`) are the first version (via ZVTTKJOIN), no longer used by the screen.

OData ZMM_BOM_COST_SRV (ZCL_ZMM_BOM_COST_MPC_EXT `lcrs_define` / `shpbrk_define`, DPC_EXT branch in `lcrs_dpc.abap`; model stamp 20261204120000):
- `LaneCrsSet` key ShipMonth, LaneType, Route, FromPlant, ToPlant, Crs; filter ShipMonth ge / le (YYYYMM, required), LaneType, Route, FromPlant, ToPlant, Crs. Structure ZSHP_LCRS_S_ROW.
- `LaneShpSet` key Shipment, Delivery, FromPlant, ToPlant; filter ShipDate ge / le (required), LaneType, Route, FromPlant, ToPlant, Shipment; newest first, at most 20000 rows. Structure ZSHP_BRK_S_ROW.

Transports on EDS: EDSK9B0EUY (first version, released) and EDSK9B0EVV (the objects above + class changes; Basis to release and import into NGQ, then NWP).
Freight of a delivery without freight cost shows 0; the budget then uses the lane's average carton rate for that CRS (marked on screen).

## 04.12.2026: transit time and city columns (transport EDSK9B0EW0)

`ZI_SHP_ITM` now also reads (left joins, read only; ZVTTKJOIN and every freight / carton column are untouched) VTTK start / end date, TVRO-TRAZTD of the route and T001W-ORT01 of both plants.
`ZC_SHP_LNCRS` / `ZC_SHP_BRK` carry `std_transit` (raw TRAZTD, hhmmss: 720000 = 72 h = 3 days), `act_days_ctn` / `act_days_base` (actual days x cartons and the cartons they cover, so the app averages weighted by cartons) and `from_city` / `to_city`.
Structures ZSHP_LCRS_S_ROW / ZSHP_BRK_S_ROW and the LaneCrsSet / LaneShpSet properties StdTransit, ActDaysCtn, ActDaysBase, FromCity, ToCity were added at the end. The km comes from the hub backend (route-distance: OpenStreetMap + OSRM, no key).

Lane types now also `MFG2MFG` (UN.. / 3P.. to UN.. / 3P..) and `DEP2DEP` (both plants in ZMGD_DEPOT-WERKS); lane_type is CHAR 7. They have their own tab in the app and stay out of the two budget lanes.

## 04.12.2026 (3): lane rules by plant kind (transport EDSK9B0EWQ)

NWP's ZMGD_DEPOT lists a manufacturing unit (UN13) as supplying plant of depots, which made UN13 -> DP44 count as Mother godown -> Depot.
`ZI_MG_PLANT` now leaves out UN.. / 3P.. plants (a mother godown is never a manufacturing unit). `ZI_SHP_ITM`: MG2DEP = from a mother godown to a depot that is not a mother godown (ZMGD_DEPOT-WERKS or any DP..);
MFG2MG = from UN.. / 3P.. to a mother godown; MFG2MFG; DEP2DEP = depot (ZMGD_DEPOT-WERKS or DP.. that is not a mother godown) to depot.

## 04.12.2026 (4): faster LaneCrsSet (transport EDSK9B0EWQ)

`ZC_SHP_LNCRS` has the shipment date as a grouping column and the DPC turns the ShipMonth range into a date range, so SAP applies the dates before grouping (a filter on the derived month alone cannot be used). The app reads one month per request, four at a time, and filters LaneType in SAP when not every lane is ticked.

## 07.12.2026: business line, load, on-time and the dashboard (transports EDSK9B0EX2, EX4, EWY, EX0, and the earlier EX transports of the same day: all hold lane objects)

- `ZI_SHP_ITM` adds business (MARA-ZBUSINESS) and its text (ZBUS_GRP-ZDESC), `ontime_ctn` / `ontime_base` (cartons whose actual transit <= the route's standard transit / cartons that have both), `wt_kg`, `vol_fill_m3` and `truck_vol_m3` (truck capacity shared over the items by volume, so loaded volume / capacity adds up over any group).
- New views: `ZI_SHP_ITMVOL` (carton volume m3 and weight kg from MARM unit KAR, actual / standard transit days), `ZI_SHP_SHPVOL` (shipment volume and truck capacity), `ZI_SHP_TRUCK` (ZMM_TRUCK_DIMEN per truck type), `ZC_SHP_TRK` (month x lane x business line x truck type).
- `ZC_SHP_LNCRS` / `ZC_SHP_BRK` carry business (`Business` filter works in LaneCrsSet and LaneShpSet); `ZC_SHP_LNCRS` also ontime and weight sums.
- OData: new entity set `LaneTruckSet` (structure ZSHP_DSHT_S_ROW); LaneCrs adds Business, BusinessText, OntimeCtn, OntimeBase, WtKg; LaneShp adds Business, BusinessText.
- Old CDS restrictions met: no arithmetic or `$session` in conditions, no case as an arithmetic operand, decimal results under 37 digits.

Vendor wise (07.12.2026): `ZI_SHP_ITM` adds `vendor` (VTTK-TDLNR, transporter) and `vendor_text` (LFA1-NAME1); `ZC_SHP_VND` (month x lane x business x vendor) feeds the new entity set `LaneVendorSet` (structure ZSHP_VNDS_S_ROW). Gotcha met: the DPC class only activated once the class AND its changed method were both listed in the activation request, and `get_entityset` has a guard list of the sets it answers (add every new set there).
