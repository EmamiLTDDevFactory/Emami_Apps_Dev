@AbapCatalog.sqlViewName: 'ZISHPCOSTITM'
@AbapCatalog.compiler.compareFilter: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Shipment freight cost: one row per freight item and delivery'
/* ZVTTKJOIN joins the freight cost (VFKN) to every delivery ITEM (LIPS), so the cost of one freight item is repeated on each item of the
   delivery. Grouping by freight document / item / cost line / delivery gives the cost once. */
define view ZI_SHP_COST_ITEM
  as select from zvttkjoin as j
{
  key j.fknum                  as freight_doc,
  key j.fkpos                  as freight_item,
  key j.seqno                  as cost_line,
  key j.delivery_number        as delivery,
      j.waers                  as currency,
      @Semantics.amount.currencyCode: 'currency'
      max( j.netwr )           as cost
}
group by j.fknum, j.fkpos, j.seqno, j.delivery_number, j.waers
