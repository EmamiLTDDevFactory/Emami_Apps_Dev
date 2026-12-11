@AbapCatalog.sqlViewName: 'ZCSHPBRK'
@AbapCatalog.compiler.compareFilter: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Shipment breakup: one row per shipment and delivery'
/* Budget > Lane wise shipments > Shipment breakup: the shipments behind a lane, with cartons and freight. Used by OData LaneShpSet. */
define view ZC_SHP_BRK
  as select from ZI_SHP_ITM as t
{
  key t.shipment                         as shipment,
  key t.delivery                         as delivery,
  key t.shipment_date                    as shipment_date,
  key t.lane_type                        as lane_type,
  key t.route                            as route,
  key t.from_plant                       as from_plant,
  key t.to_plant                         as to_plant,
  key t.business                         as business,
      t.truck_type                       as truck_type,
      t.currency                         as currency,
      min( t.route_text )                as route_text,
      min( t.business_text )             as business_text,
      min( t.std_transit )               as std_transit,
      sum( t.act_days_ctn )              as act_days_ctn,
      sum( t.act_days_base )             as act_days_base,
      min( t.from_city )                 as from_city,
      min( t.to_city )                   as to_city,
      count( * )                         as items,
      sum( t.cartons )                   as cartons,
      @Semantics.amount.currencyCode: 'currency'
      sum( t.freight )                   as freight
}
group by t.shipment, t.delivery, t.shipment_date, t.lane_type, t.route, t.from_plant, t.to_plant, t.business, t.truck_type, t.currency
