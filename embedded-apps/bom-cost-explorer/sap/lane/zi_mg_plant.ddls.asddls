@AbapCatalog.sqlViewName: 'ZIMGPLANT'
@AbapCatalog.compiler.compareFilter: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Mother godowns (ZMGD_DEPOT)'
define view ZI_MG_PLANT
  as select from zmgd_depot
{
  key m_werks as mother_plant
}
group by m_werks
