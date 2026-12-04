@AbapCatalog.sqlViewName: 'ZISHPDTLBASE'
@AbapCatalog.compiler.compareFilter: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Shipment details (ZMM_SHIPMENT_DTL_TRUCK_DTL) item rows'
/* Item rows of table ZMMSHIPMNTDTL as read by the report ZMM_SHIPMENT_DTL_TRUCK_DTL; cartons = MAT_QTY / UMREZ (UMREZ is pieces per carton, KAR numerator), 3 decimals. */
define view ZI_SHP_DTL_BASE
  as select from zmmshipmntdtl as s
{
  key s.tknum                                   as shipment,
  key s.vbeln                                   as delivery,
  key s.posnr                                   as item,
      s.matnr                                   as material,
      s.shpmnt_date                             as shipment_date,
      s.vttk_route                              as route,
      s.bezei                                   as route_text,
      s.add01                                   as truck_type,
      s.delitm_plant                            as from_plant,
      s.delh_plant                              as to_plant,
      case when s.umrez = 0 then cast( 0 as abap.dec( 15, 3 ) )
           else division( cast( s.mat_qty as abap.dec( 15, 3 ) ), cast( s.umrez as abap.dec( 15, 3 ) ), 3 ) end as cartons
}
