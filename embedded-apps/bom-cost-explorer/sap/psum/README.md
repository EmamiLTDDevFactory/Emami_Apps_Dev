# Plant production summary: conversion split (EDSK9B0EU6, on EDS 02.12.2026)

WacRowSet (ZMM_BOM_COST_SRV) also sends, per finished good and plant, per piece:
- values `ActMach` / `ActLab` / `ActPow` / `ActStm` / `ActCvel` / `ActOth` from ZMB31_POUTILITY (via ZC_FG_PO_COST_DETAIL), same basis,
  reversal and FX handling as the existing RM / PM / conversion figures (ZCL_MM_WAC_ACTUAL). Cost elements: 943201 machine, 943202 labour,
  943204 power, 943205 steam, 944201 conversion.
- with filter `InclUtil eq 'X'`: activity quantities per piece `QpcMach` ... `QpcCvel` and units `UMach` ... (COEP-MEINB: MIN, MIN, KWH, KG, PC),
  `UtilState` X = worked out, L = skipped (more than cfg WAC_UTIL_MAX = 400 process orders).

Quantities: ZCL_MM_WAC_UTILQTY->per_unit( order ) repeats ZCL_AUFM_UTILITY3=>GET_MAT_CONSUMPTION_DETAILS (the logic behind the ZMB31 values)
with COEP quantities (MBGBTR) instead of values: the order's own RKL activity postings, the prorated share of bulk / WIP sub-orders, and the
share of a nested finished-good batch with its own utility row (recursively, depth 4). Per piece = order total / quantity received (AUFM 101 / 102).
Checked on EDS 02.12.2026: orders 200088095 / 200088096 / 200088100 / 280015928 give 2 machine min, 5 labour min, 3 kWh per piece, the same as the
utility class's values; where ZMB31_POUTILITY is older than the postings, the stored values lag behind the quantities.

Objects: ZMM_WAC_S_ROW (fields), ZIF_MM_WAC_TYPES (ty_par incl_util, ty_act split), ZCL_MM_WAC_UTILQTY (new), ZCL_MM_WAC_ACTUAL, ZCL_MM_WAC_SERVICE,
ZCL_ZMM_BOM_COST_DPC_EXT (wac_par INCLUTIL), ZCL_ZMM_BOM_COST_MPC_EXT (WacRow properties, stamp 20261202120000).
