@AbapCatalog.sqlViewName: 'ZVBASPRCIRITM'
@AbapCatalog.compiler.compareFilter: true
@AbapCatalog.preserveKey: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Base Price: invoice (MIRO) lines with PO data'
/* (07.12.2026) weighted average base price on the INVOICED quantity and INVOICED amount (the MIGO version is ZI_BASPRC_ITEM). Same exclusions: held / deleted POs,
   purchasing orgs outside the 13 (CSTB and CSTO never), subcontracting items, transfers between two 3P plants. */
define view ZI_BASPRC_IR_ITEM
  as select from ZI_BASPRC_IR_DOC as ir
    inner join ekpo
      on  ekpo.ebeln = ir.PurchaseOrder
      and ekpo.ebelp = ir.PurchaseOrderItem
    inner join ekko
      on  ekko.ebeln = ekpo.ebeln
    inner join t001
      on  t001.bukrs = ekko.bukrs
    inner join t001w
      on  t001w.werks = ekpo.werks
    inner join makt
      on  makt.matnr = ekpo.matnr
      and makt.spras = 'E'
{
  key ir.PurchaseOrder                                  as PurchaseOrder,
  key ir.PurchaseOrderItem                              as PurchaseOrderItem,
  key ir.AcctAssign                                     as AcctAssign,
  key ir.TransType                                      as TransType,
  key ir.GrYear                                         as GrYear,
  key ir.GrDocument                                     as GrDocument,
  key ir.GrDocItem                                      as GrDocItem,
      ekko.bedat                                        as PODate,
      ir.GrDate                                         as GrDate,
      ekko.lifnr                                        as Vendor,
      ekko.bukrs                                        as CompanyCode,
      ekpo.werks                                        as Plant,
      t001w.land1                                       as Country,
      ekpo.matnr                                        as Material,
      makt.maktx                                        as MaterialDescription,
      ekpo.lmein                                        as BaseUnit,
      case
        when ekpo.umren > 0
        then cast( division( ir.SignedQty * ekpo.umrez, ekpo.umren, 3 ) as abap.dec(15,3) )
        else cast( 0 as abap.dec(15,3) )
      end                                               as QtyBase,
      @Semantics.currencyCode: true
      ir.DocCurrency                                    as DocCurrency,
      @Semantics.amount.currencyCode: 'DocCurrency'
      ir.DocAmt                                         as ValueDoc,
      @Semantics.currencyCode: true
      t001.waers                                        as LocalCurrency,
      @Semantics.amount.currencyCode: 'LocalCurrency'
      cast( ir.LocalAmt as abap.curr(15,2) )            as ValueLocalC,
      cast( ir.LocalAmt as abap.dec(17,2) )             as ValueLocal
}
where ekko.loekz = ''
  and ekpo.loekz = ''
  and ekpo.matnr <> ''
  and ekko.memory = ''
  and ( ekko.ekorg = 'CPD' or ekko.ekorg = 'CPIM' or ekko.ekorg = 'BCPD' or ekko.ekorg = 'BIMP' or ekko.ekorg = 'DDOM' or ekko.ekorg = 'DIMP'
     or ekko.ekorg = 'LDOM' or ekko.ekorg = 'LIMP' or ekko.ekorg = 'LIM4' or ekko.ekorg = 'Z3P' or ekko.ekorg = 'Z4P' or ekko.ekorg = 'Z5P'
     or ekko.ekorg = 'ZGCD' )
  and ekko.ekorg <> 'CSTB'
  and ekko.ekorg <> 'CSTO'
  and ekpo.pstyp <> '3'
  and not ( ekko.reswk like '3P%' and ekpo.werks like '3P%' )
