@AbapCatalog.sqlViewName: 'ZISHPITM'
@AbapCatalog.compiler.compareFilter: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Shipment items: lane type, CRS and allocated freight'
/* One row per shipment item (ZMMSHIPMNTDTL, as the report ZMM_SHIPMENT_DTL_TRUCK_DTL).
   Lane type (mother godowns and depots from ZMGD_DEPOT):
     MG2DEP = from a mother godown to a selling depot;  MFG2MG = from a plant that is not a mother godown (manufacturing unit) to a mother godown;  OTHER = the rest.
   CRS = MARA-ZSKUGRCODECRS of the material.
   Freight of the delivery (shipment cost) is shared over its items by cartons. */
define view ZI_SHP_ITM
  as select from ZI_SHP_DTL_BASE as i
    inner join   ZI_SHP_DLV_CTN as d on d.shipment = i.shipment and d.delivery = i.delivery
    left outer join ZI_MG_PLANT as mf on mf.mother_plant = i.from_plant
    left outer join ZI_MG_PLANT as mt on mt.mother_plant = i.to_plant
    left outer join ZI_MG_DEPOT as dd on dd.depot_plant = i.to_plant
    left outer join mara        as m  on m.matnr = i.material
{
  key i.shipment                                                         as shipment,
  key i.delivery                                                         as delivery,
  key i.item                                                             as item,
      i.shipment_date                                                    as shipment_date,
      substring( i.shipment_date, 1, 6 )                                 as ship_month,
      i.route                                                            as route,
      i.route_text                                                       as route_text,
      i.truck_type                                                       as truck_type,
      i.from_plant                                                       as from_plant,
      i.to_plant                                                         as to_plant,
      case when mf.mother_plant is not null and dd.depot_plant is not null then cast( 'MG2DEP' as abap.char( 6 ) )
           when mt.mother_plant is not null and ( i.from_plant like 'UN%' or i.from_plant like '3P%' ) then cast( 'MFG2MG' as abap.char( 6 ) )
           else cast( 'OTHER' as abap.char( 6 ) ) end                    as lane_type,
      m.zskugrcodecrs                                                    as crs,
      m.zskugroupcrs                                                     as crs_text,
      d.currency                                                         as currency,
      i.cartons                                                          as cartons,
      @Semantics.amount.currencyCode: 'currency'
      case when d.cartons = 0 or d.freight is null then cast( 0 as abap.dec( 17, 2 ) )
           else division( cast( d.freight as abap.dec( 17, 2 ) ) * i.cartons, d.cartons, 2 ) end as freight
}
