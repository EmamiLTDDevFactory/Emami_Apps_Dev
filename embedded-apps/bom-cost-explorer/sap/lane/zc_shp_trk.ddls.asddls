@AbapCatalog.sqlViewName: 'ZCSHPTRK'
@AbapCatalog.compiler.compareFilter: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Truck type, business line and lane per month: load, transit, cost'
/* (07.12.2026) Budget > Lane wise shipments > Dashboard: one row per month, lane, business line and truck type: shipments (trips), cartons, freight, transit, on-time cartons,
   weight and load (fill % = vol_fill / truck_vol). The shipment date is a grouping column so a date range is applied before the grouping. */
define view ZC_SHP_TRK
  as select from ZI_SHP_ITM as t
{
  key t.ship_month                       as ship_month,
  key t.shipment_date                    as shipment_date,
  key t.lane_type                        as lane_type,
  key t.business                         as business,
  key t.truck_type                       as truck_type,
      t.currency                         as currency,
      min( t.business_text )             as business_text,
      count( distinct t.shipment )       as shipments,
      sum( t.cartons )                   as cartons,
      @Semantics.amount.currencyCode: 'currency'
      sum( t.freight )                   as freight,
      sum( t.act_days_ctn )              as act_days_ctn,
      sum( t.act_days_base )             as act_days_base,
      sum( t.ontime_ctn )                as ontime_ctn,
      sum( t.ontime_base )               as ontime_base,
      sum( t.wt_kg )                     as wt_kg,
      sum( t.vol_fill_m3 )               as vol_fill,
      sum( t.truck_vol_m3 )              as truck_vol
}
group by t.ship_month, t.shipment_date, t.lane_type, t.business, t.truck_type, t.currency
