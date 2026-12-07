@AbapCatalog.sqlViewName: 'ZVBASPRCIRDOC'
@AbapCatalog.compiler.compareFilter: true
@AbapCatalog.preserveKey: true
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Base Price: invoice receipt (MIRO) lines, signed'
/* (07.12.2026) one row per invoice (MIRO) line of a PO item: EKBE VGABE = 2 with a quantity (delivery-cost lines carry none). Debit (SHKZG S) counts plus,
   credit (H, credit memo) counts minus, for quantity and for the invoiced amounts (document and local currency). */
define view ZI_BASPRC_IR_DOC
  as select from ekbe
{
  key ekbe.ebeln                                        as PurchaseOrder,
  key ekbe.ebelp                                        as PurchaseOrderItem,
  key ekbe.zekkn                                        as AcctAssign,
  key ekbe.vgabe                                        as TransType,
  key ekbe.gjahr                                        as GrYear,
  key ekbe.belnr                                        as GrDocument,
  key ekbe.buzei                                        as GrDocItem,
      ekbe.budat                                        as GrDate,
      ekbe.waers                                        as DocCurrency,
      case when ekbe.shkzg = 'H' then cast( ekbe.menge * -1 as abap.dec(15,3) )
           else cast( ekbe.menge as abap.dec(15,3) ) end as SignedQty,
      case when ekbe.shkzg = 'H' then cast( ekbe.dmbtr * -1 as abap.dec(15,2) )
           else cast( ekbe.dmbtr as abap.dec(15,2) ) end as LocalAmt,
      case when ekbe.shkzg = 'H' then cast( ekbe.wrbtr * -1 as abap.dec(15,2) )
           else cast( ekbe.wrbtr as abap.dec(15,2) ) end as DocAmt
}
where ekbe.vgabe = '2'
  and ekbe.menge <> 0
