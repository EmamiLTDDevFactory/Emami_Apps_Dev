@AbapCatalog.sqlViewName: 'ZCSHPLNCRS'
@AbapCatalog.compiler.compareFilter: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Cartons and freight by month, lane type, route and CRS'
/* Budget > Lane wise shipments: one row per month, lane type, route (with its from / to plants) and CRS. Used by OData ZMM_BOM_COST_SRV LaneCrsSet. The shipment date is a grouping column on purpose (04.12.2026): a date range asked of the view is then applied before the grouping; the OData class sums the days back to months. */
define view ZC_SHP_LNCRS
  as select from ZI_SHP_ITM as t
{
  key t.ship_month                       as ship_month,
  key t.shipment_date                    as shipment_date,
  key t.lane_type                        as lane_type,
  key t.route                            as route,
  key t.from_plant                       as from_plant,
  key t.to_plant                         as to_plant,
  key t.crs                              as crs,
  key t.business                         as business,
      t.currency                         as currency,
      min( t.route_text )                as route_text,
      min( t.crs_text )                  as crs_text,
      min( t.business_text )             as business_text,
      sum( t.ontime_ctn )                as ontime_ctn,
      sum( t.ontime_base )               as ontime_base,
      sum( t.wt_kg )                     as wt_kg,
      count( distinct t.shipment )       as shipments,
      count( distinct t.delivery )       as deliveries,
      min( t.std_transit )               as std_transit,
      sum( t.act_days_ctn )              as act_days_ctn,
      sum( t.act_days_base )             as act_days_base,
      min( t.from_city )                 as from_city,
      min( t.to_city )                   as to_city,
      sum( t.cartons )                   as cartons,
      @Semantics.amount.currencyCode: 'currency'
      sum( t.freight )                   as freight
}
group by t.ship_month, t.shipment_date, t.lane_type, t.route, t.from_plant, t.to_plant, t.crs, t.business, t.currency
