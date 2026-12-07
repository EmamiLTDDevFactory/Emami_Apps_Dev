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
    left outer join ZI_MG_DEPOT as df on df.depot_plant = i.from_plant
    left outer join mara        as m  on m.matnr = i.material
    left outer join vttk        as v  on v.tknum = i.shipment
    left outer join tvro        as r  on r.route = i.route
    left outer join t001w       as wf on wf.werks = i.from_plant
    left outer join t001w       as wt on wt.werks = i.to_plant
    left outer join ZI_SHP_ITMVOL as iv on iv.shipment = i.shipment and iv.delivery = i.delivery and iv.item = i.item
    left outer join ZI_SHP_SHPVOL as sv on sv.shipment = i.shipment
    left outer join zbus_grp    as bg on bg.zbusiness = m.zbusiness
    left outer join lfa1        as lv on lv.lifnr = v.tdlnr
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
      case when mf.mother_plant is not null and mt.mother_plant is null and ( dd.depot_plant is not null or i.to_plant like 'DP%' ) then cast( 'MG2DEP' as abap.char( 7 ) )
           when mt.mother_plant is not null and ( i.from_plant like 'UN%' or i.from_plant like '3P%' ) then cast( 'MFG2MG' as abap.char( 7 ) )
           /* (04.12.2026) movements between two plants of the same kind: unit -> unit (UN.. / 3P.. both) and depot -> depot (selling depots: ZMGD_DEPOT-WERKS or any DP.. that is not a mother godown) */
           when ( i.from_plant like 'UN%' or i.from_plant like '3P%' ) and ( i.to_plant like 'UN%' or i.to_plant like '3P%' ) then cast( 'MFG2MFG' as abap.char( 7 ) )
           when mf.mother_plant is null and mt.mother_plant is null and ( df.depot_plant is not null or i.from_plant like 'DP%' )
            and ( dd.depot_plant is not null or i.to_plant like 'DP%' ) then cast( 'DEP2DEP' as abap.char( 7 ) )
           else cast( 'OTHER' as abap.char( 7 ) ) end                    as lane_type,
      /* (04.12.2026) transit: standard = route master TVRO-TRAZTD (raw, hhmmss text of the transit duration); actual days = VTTK end date - start date.
         Read only: ZVTTKJOIN and the freight / carton columns are not touched. Weighted by cartons so the lane rows can be averaged. */
      r.traztd                                                           as std_transit,
      case when v.datbg is null or v.datbg = '00000000' or v.daten is null or v.daten = '00000000' or v.daten < v.datbg then cast( 0 as abap.dec( 17, 3 ) )
           else cast( dats_days_between( v.datbg, v.daten ) as abap.dec( 17, 3 ) ) * i.cartons end as act_days_ctn,
      case when v.datbg is null or v.datbg = '00000000' or v.daten is null or v.daten = '00000000' or v.daten < v.datbg then cast( 0 as abap.dec( 17, 3 ) )
           else i.cartons end                                            as act_days_base,
      wf.ort01                                                           as from_city,
      wt.ort01                                                           as to_city,
      /* (07.12.2026) business line (MARA-ZBUSINESS, text ZBUS_GRP), on-time cartons (actual transit <= standard) and the load: fill % = vol_fill / truck_vol */
      /* (07.12.2026) transporter of the shipment (VTTK-TDLNR) and its name (LFA1-NAME1) */
      v.tdlnr                                                            as vendor,
      lv.name1                                                           as vendor_text,
      m.zbusiness                                                        as business,
      bg.zdesc                                                           as business_text,
      case when iv.act_days >= 0 and iv.std_days > 0 and iv.act_days <= iv.std_days then i.cartons else cast( 0 as abap.dec( 17, 3 ) ) end as ontime_ctn,
      case when iv.act_days >= 0 and iv.std_days > 0 then i.cartons else cast( 0 as abap.dec( 17, 3 ) ) end                                   as ontime_base,
      iv.wt_kg                                                           as wt_kg,
      case when sv.truck_vol_m3 > 0 and sv.shp_vol_m3 > 0 then iv.vol_m3 else cast( 0 as abap.dec( 20, 6 ) ) end as vol_fill_m3,
      case when sv.truck_vol_m3 > 0 and sv.shp_vol_m3 > 0 then cast( division( cast( sv.truck_vol_m3 as abap.dec( 15, 6 ) ) * cast( iv.vol_m3 as abap.dec( 15, 6 ) ), sv.shp_vol_m3, 6 ) as abap.dec( 20, 6 ) )
           else cast( 0 as abap.dec( 20, 6 ) ) end                       as truck_vol_m3,
      m.zskugrcodecrs                                                    as crs,
      m.zskugroupcrs                                                     as crs_text,
      d.currency                                                         as currency,
      i.cartons                                                          as cartons,
      @Semantics.amount.currencyCode: 'currency'
      case when d.cartons = 0 or d.freight is null then cast( 0 as abap.dec( 17, 2 ) )
           else division( cast( d.freight as abap.dec( 17, 2 ) ) * i.cartons, d.cartons, 2 ) end as freight
}
