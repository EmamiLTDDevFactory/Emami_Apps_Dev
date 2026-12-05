@AbapCatalog.sqlViewName: 'ZISHPDLVCTN'
@AbapCatalog.compiler.compareFilter: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Cartons and freight per shipment delivery'
/* The shipment date is a grouping column on purpose: a date range asked of the views above is then applied before the grouping. */
define view ZI_SHP_DLV_CTN
  as select from ZI_SHP_DTL_BASE as i
    left outer join ZI_SHP_FRT_DLV as f on f.delivery = i.delivery
{
  key i.shipment                      as shipment,
  key i.delivery                      as delivery,
  key i.shipment_date                 as shipment_date,
      f.currency                      as currency,
      @Semantics.amount.currencyCode: 'currency'
      f.freight                       as freight,
      sum( i.cartons )                as cartons
}
group by i.shipment, i.delivery, i.shipment_date, f.currency, f.freight
