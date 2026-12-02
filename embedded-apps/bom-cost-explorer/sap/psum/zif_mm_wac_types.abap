INTERFACE zif_mm_wac_types PUBLIC.
  TYPES: ty_amt TYPE p LENGTH 15 DECIMALS 6,
         ty_pct TYPE p LENGTH 9  DECIMALS 4,
         ty_qty TYPE p LENGTH 16 DECIMALS 3.
  TYPES: ty_r_matnr TYPE RANGE OF matnr,
         ty_r_werks TYPE RANGE OF werks_d,
         ty_r_prodh TYPE RANGE OF prodh_d.

  TYPES: BEGIN OF ty_par,
           matnr     TYPE ty_r_matnr,
           werks     TYPE ty_r_werks,
           prodha    TYPE ty_r_prodh,
           date_from TYPE d,
           date_to   TYPE d,
           incl_cmp  TYPE abap_bool,
           var_pct   TYPE ty_pct,
           var_high  TYPE ty_pct,
           src       TYPE c LENGTH 8,
           grp       TYPE c LENGTH 5,
           incl_util TYPE abap_bool,          " also the activity quantities (machine, labour, power, steam, conversion) of the process orders
         END OF ty_par.

  " actual of one finished good and plant: TOTALS of the period in INR
  TYPES: BEGIN OF ty_act,
           matnr         TYPE matnr,
           werks         TYPE werks_d,
           maktx         TYPE maktx,
           mtart         TYPE mtart,
           zbrand        TYPE zpbrand,
           prodha        TYPE zpproduct,
           zskugrcodecrs TYPE zskugrcodecrs,
           zskugroupcrs  TYPE zskugroupcrs,
           uom           TYPE meins,
           docs          TYPE i,
           batches       TYPE i,
           dup_docs      TYPE i,
           qty           TYPE ty_qty,
           rm            TYPE ty_amt,
           pm            TYPE ty_amt,
           perf          TYPE ty_amt,
           conv          TYPE ty_amt,
           landed        TYPE ty_amt,
           " conversion split (ZMB31_POUTILITY: cost elements 943201 machine, 943202 labour, 943204 power, 943205 steam, 944201 conversion; other)
           mach          TYPE ty_amt,
           lab           TYPE ty_amt,
           pow           TYPE ty_amt,
           stm           TYPE ty_amt,
           cvel          TYPE ty_amt,
           oth           TYPE ty_amt,
           " activity quantities of the same (incl_util), in the units of COEP-MEINB
           q_mach        TYPE ty_amt,
           q_lab         TYPE ty_amt,
           q_pow         TYPE ty_amt,
           q_stm         TYPE ty_amt,
           q_cvel        TYPE ty_amt,
         END OF ty_act,
         ty_t_act TYPE STANDARD TABLE OF ty_act WITH DEFAULT KEY.

  " cost of one finished-good unit by source and group (INR)
  TYPES: BEGIN OF ty_src,
           matnr   TYPE matnr,
           werks   TYPE werks_d,
           src     TYPE c LENGTH 8,
           grp     TYPE c LENGTH 5,
           cost    TYPE ty_amt,
           n_comp  TYPE i,
           n_rated TYPE i,
         END OF ty_src,
         ty_t_src TYPE STANDARD TABLE OF ty_src WITH DEFAULT KEY.
ENDINTERFACE.
