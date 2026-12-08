@AbapCatalog.sqlViewName: 'ZIMGDEPOT'
@AbapCatalog.compiler.compareFilter: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Selling depots served by a mother godown (ZMGD_DEPOT)'
define view ZI_MG_DEPOT
  as select from zmgd_depot
{
  key werks as depot_plant
}
group by werks
