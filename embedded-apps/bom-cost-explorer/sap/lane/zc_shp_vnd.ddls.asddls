@AbapCatalog.sqlViewName: 'ZCSHPVND'
@AbapCatalog.compiler.compareFilter: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Transporter, business line and lane per month: cost, transit, load'
/* (07.12.2026) Budget > Lane wise shipments > Dashboard > vendor wise analysis: one row per month, lane, business line and transporter of the shipment.
   The shipment date is a grouping column so a date range is applied before the grouping. */
define view ZC_SHP_VND
  as select from ZI_SHP_ITM as t
{
  key t.ship_month                       as ship_month,
  key t.shipment_date                    as shipment_date,
  key t.lane_type                        as lane_type,
  key t.business                         as business,
  key t.vendor                           as vendor,
      t.currency                         as currency,
      min( t.vendor_text )               as vendor_text,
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
group by t.ship_month, t.shipment_date, t.lane_type, t.business, t.vendor, t.currency
