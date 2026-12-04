@AbapCatalog.sqlViewName: 'ZIMGPLANT'
@AbapCatalog.compiler.compareFilter: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Mother godowns (ZMGD_DEPOT)'
/* (04.12.2026) a manufacturing unit (UN.. / 3P..) is never a mother godown, even when ZMGD_DEPOT lists it as supplying plant of depots */
define view ZI_MG_PLANT
  as select from zmgd_depot
{
  key m_werks as mother_plant
}
where m_werks not like 'UN%'
  and m_werks not like '3P%'
group by m_werks
