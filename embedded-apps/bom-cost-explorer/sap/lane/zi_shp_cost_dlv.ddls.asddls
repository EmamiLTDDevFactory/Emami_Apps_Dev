@AbapCatalog.sqlViewName: 'ZISHPCOSTDLV'
@AbapCatalog.compiler.compareFilter: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Shipment freight cost per delivery'
define view ZI_SHP_COST_DLV
  as select from ZI_SHP_COST_ITEM as c
{
  key c.delivery             as delivery,
  key c.currency             as currency,
      @Semantics.amount.currencyCode: 'currency'
      sum( c.cost )          as freight_cost,
      count( * )             as cost_lines
}
group by c.delivery, c.currency
