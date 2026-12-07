@AbapCatalog.sqlViewName: 'ZVBASPRCIRGRP'
@AbapCatalog.compiler.compareFilter: true
@AbapCatalog.preserveKey: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Base Price: invoice (MIRO) lines with group currency'
define view ZI_BASPRC_IR_GRP
  as select from ZI_BASPRC_IR_ITEM as src
{
  key src.PurchaseOrder,
  key src.PurchaseOrderItem,
  key src.AcctAssign,
  key src.TransType,
  key src.GrYear,
  key src.GrDocument,
  key src.GrDocItem,
      src.PODate,
      src.GrDate,
      src.Vendor,
      src.CompanyCode,
      src.Plant,
      src.Country,
      src.Material,
      src.MaterialDescription,
      src.BaseUnit,
      src.QtyBase,
      src.DocCurrency,
      src.ValueDoc,
      src.LocalCurrency,
      src.ValueLocal,
      @Semantics.currencyCode: true
      cast( 'INR' as abap.cuky(5) )         as GroupCurrency,
      cast(
        currency_conversion(
          amount             => src.ValueLocalC,
          source_currency    => src.LocalCurrency,
          target_currency    => cast( 'INR' as abap.cuky(5) ),
          exchange_rate_date => src.GrDate,
          exchange_rate_type => 'M',
          error_handling     => 'SET_TO_NULL' )
        as abap.dec(17,2) )                  as ValueGroup
}
