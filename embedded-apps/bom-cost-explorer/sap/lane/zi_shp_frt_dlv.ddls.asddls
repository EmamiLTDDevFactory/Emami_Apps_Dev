@AbapCatalog.sqlViewName: 'ZISHPFRTDLV'
@AbapCatalog.compiler.compareFilter: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Shipment freight cost per delivery (shipment cost items)'
/* Freight cost of a delivery straight from the shipment-cost items VFKN (REBEL = the delivery; the cost lines ZVTTKJOIN joins to the delivery items), without joining the
   delivery items again: one row per delivery. Same total as ZVTTKJOIN with each freight line counted once, and much cheaper to read. */
define view ZI_SHP_FRT_DLV
  as select from vfkn as n
    inner join   vfkp as p on p.fknum = n.fknum and p.fkpos = n.fkpos
{
  key n.rebel                       as delivery,
  key p.waers                       as currency,
      @Semantics.amount.currencyCode: 'currency'
      sum( n.netwr )                as freight
}
group by n.rebel, p.waers
