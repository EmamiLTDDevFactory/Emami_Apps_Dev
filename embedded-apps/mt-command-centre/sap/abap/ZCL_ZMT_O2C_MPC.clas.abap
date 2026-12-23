"! Model provider of OData service ZMT_O2C_SRV (MT Command Centre), written in the form SEGW generates for a
"! "Referenced Data Source" (same SADL calls as SAP's generated ZCL_*_MPC classes on this system):
"!  - every read entity set over a CDS view is exposed through SADL (paging, $filter, $select, $orderby run in
"!    the database; the CDS access controls (DCL) apply to the gateway user);
"!  - the table-function sets (parameters), the retailer PO substitutes and the document requests are defined
"!    here in code and served by ZCL_ZMT_O2C_DPC.
"! Register once: /IWBEP/REG_MODEL ZMT_O2C_MDL (this class), /IWBEP/REG_SERVICE ZMT_O2C_SRV (ZCL_ZMT_O2C_DPC),
"! then /IWFND/MAINT_SERVICE - see sap/README.md.
CLASS zcl_zmt_o2c_mpc DEFINITION PUBLIC INHERITING FROM /iwbep/cl_mgw_push_abs_model CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_sadl_gw_model_exposure_data.

    TYPES:
      ts_availability TYPE ztf_mt_availability,
      ts_batchstock   TYPE ztf_mt_batchstock,
      ts_worklist     TYPE ztf_mt_bopworklist,
      ts_lastshipped  TYPE ztf_mt_lastshippedbatch,
      BEGIN OF ts_docrequest,
        request_id TYPE c LENGTH 40,
        action     TYPE c LENGTH 20,
        test_run   TYPE c LENGTH 1,
        payload    TYPE string,
        result     TYPE string,
        status     TYPE c LENGTH 10,
      END OF ts_docrequest,
      BEGIN OF ts_substitute,
        po_no         TYPE bstkd,
        po_item       TYPE ebelp,
        material      TYPE matnr,
        material_text TYPE maktx,
        crs           TYPE string,
        level         TYPE string,
        fresh_qty     TYPE i,
        enough        TYPE c LENGTH 1,
        batch         TYPE charg_d,
        mrp           TYPE p LENGTH 8 DECIMALS 2,
        remaining_pct TYPE p LENGTH 5 DECIMALS 1,
      END OF ts_substitute.

    "! Change this time stamp whenever the model changes (metadata cache of the gateway).
    CONSTANTS gc_generated TYPE timestamp VALUE '20261223200000'.

    "! SADL definition: entity set name -> CDS view (read only). Shared with the data provider.
    CLASS-METHODS sadl_xml RETURNING VALUE(rv) TYPE string.
    "! CDS view behind a SADL entity set (blank for a code-defined set).
    CLASS-METHODS cds_of IMPORTING iv_set TYPE string RETURNING VALUE(rv) TYPE string.

    METHODS define REDEFINITION.
    METHODS get_last_modified REDEFINITION.

  PRIVATE SECTION.
    CLASS-METHODS set_list RETURNING VALUE(rv) TYPE string.
    "! Code-defined entity: properties 'ODataName[:ABAP_FIELD],...' in order; keys by OData name.
    METHODS add_entity
      IMPORTING iv_name TYPE string iv_type TYPE string iv_props TYPE string iv_keys TYPE string
                iv_creatable TYPE abap_bool DEFAULT abap_false
      RAISING   /iwbep/cx_mgw_med_exception.
ENDCLASS.



CLASS zcl_zmt_o2c_mpc IMPLEMENTATION.

  METHOD cds_of.
    DATA(lv_all) = set_list( ).
    SPLIT lv_all AT `,` INTO TABLE DATA(lt_pairs).
    LOOP AT lt_pairs INTO DATA(lv_pair).
      SPLIT lv_pair AT '=' INTO DATA(lv_set) DATA(lv_cds).
      IF lv_set = iv_set OR to_upper( lv_cds ) = to_upper( iv_set ).
        rv = lv_cds. RETURN.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.

  METHOD set_list.
    " app set name = CDS view, spelt exactly as its DDL entity name (SADL looks it up case-sensitively). All read only (maxEditMode RO).
    rv =
      `SalesOrderSet=ZI_MT_SalesOrder,DeliverySet=ZI_MT_Delivery,DeliveryItemSet=ZI_MT_DeliveryItem,BillingSet=ZI_MT_Billing,` &&
      `OpenItemSet=ZI_MT_OpenItem,CustomerLedgerSet=ZI_MT_CustomerLedger,CustomerMonthBalanceSet=ZI_MT_CustomerMonthBalance,` &&
      `InvoiceReturnableSet=ZI_MT_InvoiceReturnable,CreditLimitSet=ZI_MT_CreditLimit,` &&
      `B2bPoSet=ZI_MT_B2bPo,B2bLineSet=ZI_MT_B2bLine,B2bRuleSet=ZI_MT_B2bRule,B2bRunSet=ZI_MT_B2bRun,` &&
      `SalesOrgVHSet=ZI_MT_SalesOrgVH,DistChannelVHSet=ZI_MT_DistChannelVH,DivisionVHSet=ZI_MT_DivisionVH,` &&
      `PlantVHSet=ZI_MT_PlantVH,ShippingPointVHSet=ZI_MT_ShippingPointVH,StorageLocationVHSet=ZI_MT_StorageLocationVH,` &&
      `CustomerGroupVHSet=ZI_MT_CustomerGroupVH,OrderTypeVHSet=ZI_MT_OrderTypeVH,DeliveryPriorityVHSet=ZI_MT_DeliveryPriorityVH,` &&
      `OrderReasonVHSet=ZI_MT_OrderReasonVH,MaterialGroupVHSet=ZI_MT_MaterialGroupVH,DeliveryBlockVHSet=ZI_MT_DeliveryBlockVH,` &&
      `BillingBlockVHSet=ZI_MT_BillingBlockVH,RejectionReasonVHSet=ZI_MT_RejectionReasonVH,BillingTypeVHSet=ZI_MT_BillingTypeVH,` &&
      `PurchasingDocTypeVHSet=ZI_MT_PurchasingDocTypeVH,CustomerVHSet=ZI_MT_CustomerVH,ShipToVHSet=ZI_MT_ShipToVH,` &&
      `CustomerMaterialVHSet=ZI_MT_CustomerMaterialVH,MaterialVHSet=ZI_MT_MaterialVH,` &&
      `StoItemSet=ZI_MT_StoItem,StoLaneSet=ZI_MT_StoLane,BatchMrpSet=ZI_MT_BatchMrp,` &&
      `FgStockSet=ZI_MT_FgStock,FgOrderQtySet=ZI_MT_FgOrderQty,FgReqSet=ZI_MT_FgReq,StockMoveSet=ZI_MT_StockMove,MatStockSet=ZI_MT_MatStock,FgMatSet=ZI_MT_FgMat`.
  ENDMETHOD.

  METHOD sadl_xml.
    DATA(lv_list) = set_list( ).
    DATA(lv_src) = ``.
    DATA(lv_res) = ``.
    SPLIT lv_list AT ',' INTO TABLE DATA(lt_pairs).
    LOOP AT lt_pairs INTO DATA(lv_pair).
      SPLIT lv_pair AT '=' INTO DATA(lv_set) DATA(lv_cds).
      " SADL always names a CDS entity set after the CDS view (as SEGW generates it); the app maps its own names
      lv_src = lv_src && | <sadl:dataSource type="CDS" name="{ lv_cds }" binding="{ to_upper( lv_cds ) }" />|.
      lv_res = lv_res && |<sadl:structure name="{ lv_cds }" dataSource="{ lv_cds }" maxEditMode="RO" exposure="TRUE" >| &&
                         | <sadl:query name="SADL_QUERY"> </sadl:query></sadl:structure>|.
    ENDLOOP.
    rv = |<?xml version="1.0" encoding="utf-16"?>| &&
         |<sadl:definition xmlns:sadl="http://sap.com/sap.nw.f.sadl" syntaxVersion="" >| &&
         lv_src && |<sadl:resultSet>| && lv_res && |</sadl:resultSet></sadl:definition>|.
  ENDMETHOD.

  METHOD if_sadl_gw_model_exposure_data~get_model_exposure.
    ro_model_exposure = cl_sadl_gw_model_exposure=>get_exposure_xml( iv_uuid      = CONV #( 'ZMT_O2C' )
                                                                     iv_timestamp = gc_generated
                                                                     iv_sadl_xml  = sadl_xml( ) ).
  ENDMETHOD.

  METHOD define.
    model->set_schema_namespace( 'ZMT_O2C_SRV' ).
    TRY.
        if_sadl_gw_model_exposure_data~get_model_exposure( )->expose( model )->expose_vocabulary( vocab_anno_model ).
      CATCH cx_sadl_exposure_error INTO DATA(lx_sadl).
        RAISE EXCEPTION TYPE /iwbep/cx_mgw_med_exception EXPORTING previous = lx_sadl.
    ENDTRY.

    add_entity( iv_name = `Availability` iv_type = `ZCL_ZMT_O2C_MPC=>TS_AVAILABILITY`
                iv_props = `Plant,Material,Bucket,Stock,Inbound,Committed,AtpQty` iv_keys = `Plant,Material,Bucket` ).
    add_entity( iv_name = `BatchStock` iv_type = `ZCL_ZMT_O2C_MPC=>TS_BATCHSTOCK`
                iv_props = `Plant,Material,StorageLocation,Batch,StockStatus,FreeQty,ManufactureDate,ShelfLifeExpirationDate,Mrp,ManufacturingPlant`
                iv_keys = `Plant,Material,StorageLocation,Batch,StockStatus` ).
    add_entity( iv_name = `BopWorklist` iv_type = `ZCL_ZMT_O2C_MPC=>TS_WORKLIST`
                iv_props = `SalesOrder,Item,ScheduleLine,OrderType,SalesOrg,DistChannel,Division,SoldTo,SoldToName,ShipTo,ShipToName,` &&
                           `CustomerGroup,Plant,Material,MaterialText,MaterialGroup,Uom,RequestedQty,ConfirmedQty,DeliveredQty,PickedQty,` &&
                           `RequestedDate,ConfirmedDate,CreatedOn,CustomerPo,CustomerPoDate,PoValidTo,DeliveryPriority,CreditBlocked,` &&
                           `DeliveryBlock,UnitPrice,Currency,Etag`
                iv_keys = `SalesOrder,Item,ScheduleLine` ).
    add_entity( iv_name = `LastShippedBatch` iv_type = `ZCL_ZMT_O2C_MPC=>TS_LASTSHIPPED`
                iv_props = `SoldTo,Material,ManufactureDate,Batch` iv_keys = `SoldTo,Material` ).
    add_entity( iv_name = `B2bSubstitute` iv_type = `ZCL_ZMT_O2C_MPC=>TS_SUBSTITUTE`
                iv_props = `PoNo:PO_NO,PoItem:PO_ITEM,Material:MATERIAL,MaterialText:MATERIAL_TEXT,Crs:CRS,Level:LEVEL,` &&
                           `FreshQty:FRESH_QTY,Enough:ENOUGH,Batch:BATCH,Mrp:MRP,RemainingPct:REMAINING_PCT`
                iv_keys = `PoNo,PoItem,Material` ).
    add_entity( iv_name = `DocRequest` iv_type = `ZCL_ZMT_O2C_MPC=>TS_DOCREQUEST`
                iv_props = `RequestId:REQUEST_ID,Action:ACTION,TestRun:TEST_RUN,Payload:PAYLOAD,Result:RESULT,Status:STATUS`
                iv_keys = `RequestId` iv_creatable = abap_true ).
  ENDMETHOD.

  METHOD add_entity.
    DATA(lo_sd) = CAST cl_abap_structdescr( cl_abap_typedescr=>describe_by_name( iv_type ) ).
    DATA(lt_comp) = lo_sd->components.
    DATA(lo_et) = model->create_entity_type( iv_entity_type_name = CONV #( iv_name ) iv_def_entity_set = abap_false ).
    SPLIT iv_props AT ',' INTO TABLE DATA(lt_props).
    SPLIT iv_keys AT ',' INTO TABLE DATA(lt_keys).
    LOOP AT lt_props INTO DATA(lv_spec).
      SPLIT lv_spec AT ':' INTO DATA(lv_prop) DATA(lv_field).
      IF lv_field IS INITIAL.
        lv_field = to_upper( lv_prop ).   " CDS element names: ABAP component = name in upper case
      ENDIF.
      READ TABLE lt_comp INTO DATA(ls_c) WITH KEY name = lv_field.
      IF sy-subrc <> 0.
        CONTINUE.
      ENDIF.
      DATA(lo_p) = lo_et->create_property( iv_property_name = CONV #( lv_prop ) iv_abap_fieldname = CONV #( lv_field ) ).
      CASE ls_c-type_kind.
        WHEN cl_abap_typedescr=>typekind_date.
          lo_p->set_type_edm_datetime( ).
          lo_p->set_nullable( abap_true ).
        WHEN cl_abap_typedescr=>typekind_packed.
          lo_p->set_type_edm_decimal( ).
          " Gateway naming (as SEGW generates it): SET_PRECISON = decimals, SET_MAXLENGTH = total digits
          lo_p->set_precison( iv_precision = CONV #( ls_c-decimals ) ).
          lo_p->set_maxlength( iv_max_length = CONV #( ls_c-length * 2 - 1 ) ).
        WHEN cl_abap_typedescr=>typekind_int.
          lo_p->set_type_edm_int32( ).
        WHEN cl_abap_typedescr=>typekind_int1.
          lo_p->set_type_edm_byte( ).
        WHEN cl_abap_typedescr=>typekind_string.
          lo_p->set_type_edm_string( ).
        WHEN OTHERS.
          lo_p->set_type_edm_string( ).
          lo_p->set_maxlength( iv_max_length = CONV #( ls_c-length / cl_abap_char_utilities=>charsize ) ).
      ENDCASE.
      IF line_exists( lt_keys[ table_line = lv_prop ] ).
        lo_p->set_is_key( ).
      ENDIF.
      lo_p->set_creatable( iv_creatable ).
      lo_p->set_updatable( abap_false ).
      CLEAR: lv_prop, lv_field.
    ENDLOOP.
    lo_et->bind_structure( iv_structure_name = iv_type iv_bind_conversions = abap_false ).
    DATA(lo_set) = lo_et->create_entity_set( CONV #( iv_name && `Set` ) ).
    lo_set->set_creatable( iv_creatable ).
    lo_set->set_updatable( abap_false ).
    lo_set->set_deletable( abap_false ).
  ENDMETHOD.

  METHOD get_last_modified.
    rv_last_modified = super->get_last_modified( ).
    IF rv_last_modified < gc_generated.
      rv_last_modified = gc_generated.
    ENDIF.
    TRY.
        DATA(lv_sadl) = CAST cl_sadl_gw_model_exposure( if_sadl_gw_model_exposure_data~get_model_exposure( ) )->get_last_modified( ).
        IF rv_last_modified < lv_sadl.
          rv_last_modified = lv_sadl.
        ENDIF.
      CATCH cx_root ##CATCH_ALL.
        " keep the generation time stamp
    ENDTRY.
  ENDMETHOD.

ENDCLASS.
