FUNCTION /INOWITS/P_ALERT
  IMPORTING
    VALUE(IV_ALERT_TEMPLATE) TYPE /INOWITS/P_TEMP_ID OPTIONAL
    VALUE(IV_APP_NAME) TYPE /INOWITS/P_APP_NAME OPTIONAL
    VALUE(IV_SUBJECT) TYPE /INOWITS/P_SUBJECT OPTIONAL
  EXPORTING
    VALUE(ES_RETURN) TYPE BAPIRET2
  TABLES
    IT_RECIEVER_DETAIL LIKE /INOWITS/P_ALERT_AGENT OPTIONAL
    IT_KEY_VALUE LIKE /INOWITS/P_KEY_VALUES OPTIONAL.



*H**************************************************************************************
*H PROGRAM NAME     : /INOWITS/P_ALERT                                                 *
*H MODULE NAME      : MM                                                               *
*H SUB-MODULE       : NA                                                               *
*H AUTHOR           : Sathishkumar A                                                   *
*H FUNCTIONAL       : Adithya                                                          *
*H CREATE DATE      : Augest 1,2012                                                    *
*H LOGICAL DB       : NA                                                               *
*H SCRIPT NAME      : NA                                                               *
*H PROGRAM TYPE     : RFC / EXECUTABLE                                                 *
*H SAP RELEASE      : ECC 6.0                                                          *
*H TRANSACTION CODE : SE37                                                             *
*H TRANSPORT REQUEST: ONLK900004                                                       *
*H Function Group   : YIWE2S_FG                                                        *
*H Package          : YIWE2S                                                           *
*H DESCRIPTION      : Trigger the Alert                                                *
*H**************************************************************************************
*& CHANGE HISTORY   :                                                                  *
*& CHANGE LOG    DATE          CHANGED BY     CHANGE REQUEST            DESCRIPTION    *
*&                                                                                     *
*&                                                                                     *
*&**************************************************************************************
*

***Commented by Ashwini Anil 19/02/2015
***DATA ip_CAT type SALRTDCAT.
***DATA IT_CONTAINER type table of SWCONT.
***DATA ls_CONTAINER type SWCONT.
***DATA EP_ALERT_ID  TYPE  SALRTDID.
***DATA EP_EXT_ALERT_ID  TYPE  SALRTEXTID.
***DATA ls_RECIEVER_DETAIL type /INOWITS/P_ALERT_AGENT .
***DATA ls_KEY_VALUE type /INOWITS/P_KEY_VALUES .
***DATA ls_SWC_INDEX type SWC_INDEX.
***MOVE IV_ALERT_TEMPLATE to ip_cat.
***
***
***Clear : ls_swc_index .
***LOOP AT it_reciever_detail into ls_reciever_detail.
***
***clear: LS_CONtainer.
***ls_SWC_INDEX = ls_SWC_INDEX + 1.
***MOVE ls_swc_index to ls_container-tab_INDEX .
***Move '_ALERT_EXT_RECIPIENTS'  to ls_container-element.
***MOVE '004' to ls_container-elemlength.
***MOVE 'u' to ls_container-type.
***MOVE 'SALRTSCOMM' to ls_container-Value.
***APPEND LS_CONTAINER to it_Container.
***
***clear: LS_CONtainer.
***ls_SWC_INDEX = ls_SWC_INDEX + 1.
***MOVE ls_swc_index to ls_container-tab_INDEX .
***Move '_ALERT_EXT_RECIPIENTS'  to ls_container-element.
***MOVE '003' to ls_container-elemlength.
***MOVE 'INT' to ls_Container-VALUE.
***MOVE 'C' to ls_container-type.
***APPEND LS_CONTAINER to it_Container.
***
***clear: LS_CONtainer.
***ls_SWC_INDEX = ls_SWC_INDEX + 1.
***MOVE ls_swc_index to ls_container-tab_INDEX .
***Move '_ALERT_EXT_RECIPIENTS'  to ls_container-element.
***MOVE '241' to ls_container-elemlength.
***move ls_reciever_detail-RECIEVER to ls_container-value.
***MOVE 'C' to ls_container-type.
***APPEND ls_CONTAINER to it_container.
***
***clear: LS_CONtainer.
***ls_SWC_INDEX = ls_SWC_INDEX + 1.
***MOVE ls_swc_index to ls_container-tab_INDEX .
***MOVE '060' to ls_container-elemlength.
***Move '_ALERT_EXT_RECIPIENTS'  to ls_container-element.
***MOVE 'C' to ls_container-type.
***APPEND LS_CONTAINER to it_Container.
***
***clear: LS_CONtainer.
***ls_SWC_INDEX = ls_SWC_INDEX + 1.
***MOVE '001' to ls_container-elemlength.
***MOVE ls_swc_index to ls_container-tab_INDEX .
***Move '_ALERT_EXT_RECIPIENTS'  to ls_container-element.
***MOVE 'C' to ls_container-type.
***APPEND LS_CONTAINER to it_Container.
***
***ENDLOOP.
***clear ls_container.
***
***LOOP AT it_key_value into ls_key_value.
***MOve ls_key_value-OBJECT_KEY to  ls_Container-ELEMENT.
***MOVE 'C' to ls_container-type.
***MOVE 255 to ls_container-elemlength.
***MOve ls_key_value-OBJECT_VALUE to LS_CONTAINER-VALUE.
***
***APPEND ls_CONTAINER to it_container.
***ENDLOOP.
***
***CALL FUNCTION 'SALERT_CREATE'
*** EXPORTING
***   IP_CAT                       = ip_cat
****   IP_ALIAS                     =
****   IP_APPLICATION_GUID          =
****   IP_XML_CONTAINER             =
*** IMPORTING
***   EP_ALERT_ID                  = EP_ALERT_ID
***   EP_EXT_ALERT_ID              = EP_EXT_ALERT_ID
*** TABLES
***   IT_CONTAINER                 = it_container
*** EXCEPTIONS
***   ALERT_CATEGORY_UNKNOWN       = 1
***   ALERT_NO_RECIPIENTS          = 2
***   ALERT_ERROR_UNKNOWN          = 3
***   OTHERS                       = 4
***          .
***IF sy-subrc <> 0.
**** Implement suitable error handling here
***ENDIF.
***



  DATA LV_RFC_DEST TYPE STRING.

  DATA LS_TVARVC   TYPE TVARVC.

  CLEAR :LS_TVARVC, LV_RFC_DEST.

*  SELECT SINGLE *
*    FROM tvarvc
*    INTO ls_tvarvc
*   WHERE name EQ '/INOWITS/MDM_RFC_ALERT'.
*
*  IF sy-subrc EQ 0.
*
*
*    MOVE ls_tvarvc-low TO lv_rfc_dest.
*

  CALL FUNCTION '/INOWITS/P_ALERT_RFC' DESTINATION LV_RFC_DEST
    EXPORTING
      IV_ALERT_TEMPLATE  = IV_ALERT_TEMPLATE
      IV_APP_NAME        = IV_APP_NAME
      IV_SUBJECT         = IV_SUBJECT
    IMPORTING
      ES_RETURN          = ES_RETURN
    TABLES
      IT_RECIEVER_DETAIL = IT_RECIEVER_DETAIL[]
      IT_KEY_VALUE       = IT_KEY_VALUE[].
*
*  ELSE.
*
*    MOVE 'E' TO es_return-type.
*    MOVE 'Destination RFC is not Available ' TO es_return-message.
*
*  ENDIF.
*
*
*

***  INCLUDE <cntn01>.                 "definition of container makros
***
***  DATA lt_link          TYPE TABLE OF   salrtsact.
***  DATA lt_external_id   TYPE TABLE OF   salrtscomm.
***
***  DATA lv_category      TYPE            salrtdcat.
***  DATA lv_alert_id      TYPE            salrtextid.
***  DATA ls_link          TYPE            salrtsact.
***  DATA ls_rec           TYPE            salrtsrcp.
***  DATA ls_external_id   TYPE            salrtscomm.
***  DATA lv_url           TYPE            string.
***  DATA lv_app_name      TYPE            string.
***  DATA t_parameter      TYPE            tihttpnvp.
***  DATA ls_parameter     TYPE            ihttpnvp.
***  DATA ls_reciever      TYPE            /inowits/p_alert_agent.
***  DATA ls_key_values    TYPE            /inowits/p_key_values.
***
***  MOVE iv_alert_template TO lv_category.
***
***  swc_container lt_alert_container.  "Declaration
***
***  LOOP AT it_key_value INTO ls_key_values.
***
***    swc_set_element lt_alert_container ls_key_values-object_key ls_key_values-object_value.
***
***    IF sy-subrc EQ 0.
***
***      CLEAR ls_key_values.
***
***    ENDIF.
***
***  ENDLOOP.
***
***  LOOP AT it_reciever_detail INTO ls_reciever.
***
***    MOVE 'INT'                TO ls_external_id-type.
***    MOVE ls_reciever-reciever TO ls_external_id-value.
***    MOVE ls_reciever-reciever TO ls_external_id-name.
***    MOVE sy-langu             TO ls_external_id-langu.
***
***    APPEND ls_external_id TO lt_external_id.
***    CLEAR ls_external_id.
***
***  ENDLOOP.
***
***  IF iv_app_name IS NOT INITIAL.  ""Link Details
***
***    MOVE iv_app_name TO lv_app_name.
***
***    MOVE 'sap-system-login-basic_auth' TO ls_parameter-name.
***    MOVE 'X'                           TO ls_parameter-value.
***
***    APPEND ls_parameter TO t_parameter.
***    CLEAR ls_parameter.
***
***    MOVE 'sap-client'   TO ls_parameter-name.
***    MOVE sy-mandt       TO ls_parameter-value.
***
***    APPEND ls_parameter TO t_parameter.
***    CLEAR ls_parameter.
***
***    MOVE 'sap-language' TO ls_parameter-name.
***    MOVE sy-langu       TO ls_parameter-value.
***
***    APPEND ls_parameter TO t_parameter.
***    CLEAR ls_parameter.
***
***    CALL METHOD cl_wd_utilities=>construct_wd_url
***      EXPORTING
***        application_name = lv_app_name
***        in_parameters    = t_parameter
***      IMPORTING
***        out_absolute_url = lv_url.
***
***    MOVE lv_url TO ls_link-acturl.
***    MOVE '1'    TO ls_link-urltype.
***
***    APPEND ls_link TO lt_link.
***    CLEAR ls_link.
***
***  ENDIF.
***
***  CALL FUNCTION 'SALRT_CREATE_API'
***    EXPORTING
***      ip_category            = lv_category
***    IMPORTING
***      ep_alert_id            = lv_alert_id
***    TABLES
***      it_activities          = lt_link
***      it_container           = lt_alert_container
***      it_ext_recipients      = lt_external_id
***    EXCEPTIONS
***      alert_category_unknown = 1
***      alert_no_recipients    = 2
***      alert_error_unknown    = 3
***      destination_undefined  = 4
***      communication_failure  = 5
***      system_failure         = 6
***      OTHERS                 = 7.
***
***  IF sy-subrc EQ 0 .
***
***    COMMIT WORK.
***
***  ELSE.
***
***    MOVE 'E' TO es_return-type.
***
***    CASE sy-subrc .
***      WHEN '1'.
***
***        es_return-message = text-001.
***
***      WHEN '2'.
***
***        es_return-message = text-002.
***
***      WHEN '3'.
***
***        es_return-message = text-003.
***
***      WHEN '4'.
***
***        es_return-message = text-004.
***
***      WHEN '5'.
***
***        es_return-message = text-005.
***      WHEN '6'.
***
***        es_return-message = text-006.
***
***      WHEN OTHERS.
***
***        es_return-message = text-007.
***
***    ENDCASE.
***
***  ENDIF.
****
****
*

ENDFUNCTION.