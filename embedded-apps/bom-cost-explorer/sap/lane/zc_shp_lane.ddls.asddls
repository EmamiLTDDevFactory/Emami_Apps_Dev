@AbapCatalog.sqlViewName: 'ZCSHPLANE'
@AbapCatalog.compiler.compareFilter: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Lane wise cartons shipped and freight value per day'
/* One row per lane (shipment route) and shipment date: shipments, deliveries, cartons shipped and the freight value (ZVTTKJOIN cost, counted
   once per freight item). Sum over dates for a period. Used by OData ZMM_BOM_COST_SRV LaneSet (Costing Cockpit > Budget > Lane wise shipments). */
define view ZC_SHP_LANE
  as select from ZI_SHP_DLV as d
    left outer join ZI_SHP_COST_DLV as c on c.delivery = d.delivery
{
  key d.route                                  as route,
  key d.route_text                             as route_text,
  key d.shipment_date                          as shipment_date,
      c.currency                               as currency,
      count( distinct d.shipment )             as shipments,
      count( distinct d.delivery )             as deliveries,
      sum( d.cartons )                         as cartons,
      @Semantics.amount.currencyCode: 'currency'
      sum( c.freight_cost )                    as freight_value
}
group by d.route, d.route_text, d.shipment_date, c.currency
