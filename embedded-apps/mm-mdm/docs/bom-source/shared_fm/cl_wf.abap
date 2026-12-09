class /INOWITS/CL_WF definition
  public
  final
  create public .

public section.

  interfaces BI_OBJECT .
  interfaces BI_PERSISTENT .
  interfaces IF_WORKFLOW .
  interfaces IF_SWF_IFS_WORKITEM_EXIT .

  class-methods START
    importing
      value(IV_APP_ID) type /INOWITS/WF_APP_ID
      value(IV_GEN_TYPE) type /INOWITS/WF_GEN_TYPE optional
      value(IV_GEN_FIELD) type /INOWITS/WF_GEN_FIELD optional
      value(IV_GEN_FIELD2) type /INOWITS/WF_GEN_FIELD2 optional
      value(IV_GEN_FIELD3) type /INOWITS/WF_GEN_FIELD3 optional
      value(IV_GEN_FIELD4) type /INOWITS/WF_GEN_FIELD4 optional
      value(IV_LEGAL) type CHAR1 optional
      value(IV_ACCOUNT) type CHAR1 optional
      value(IV_DEPARTMENT) type CHAR1 optional
      value(IV_TRANS_ID) type /INOWITS/TRANSID optional
      value(IV_WORKITEM_TEXT) type STRING optional
      value(IV_SIMULATE) type CHAR1 optional
      value(IV_EXTEND_TYPE) type CHAR1 optional
      value(IV_PIR_WF) type /INOWITS/PIR_WF_TYPE optional
      value(IV_UNAME) type SY-UNAME optional
      value(IV_OPEN_ITEM) type DMBTR optional
      value(ASSIGN_COSTCENTER) type CHAR1 optional
    exporting
      value(EV_INITIATOR_MAIL_ID) type STRING
      value(EV_WORKITEM_ID) type SWR_STRUCT-WORKITEMID
      value(ET_MESSAGE) type /INOWITS/WF_MSG_TT
      value(ET_AGENT) type /INOWITS/M_AGENT_TT
      value(ET_MAIL_ID) type /INOWITS/M_MAIL_ID_TT
      value(EV_IS_NEXT_LVL) type CHAR1 .
  class-methods READ
    importing
      value(IV_WORKITEM_ID) type SWR_STRUCT-WORKITEMID
    exporting
      value(ET_CONTAINER) type /INOWITS/WF_CONTAINER_TT
      value(ET_MESSAGE) type /INOWITS/WF_MSG_TT .
  class-methods MAT_COMPLETE
    importing
      value(IV_WORKITEM_ID) type SWR_STRUCT-WORKITEMID
      value(IV_WORKITEM_TEXT) type STRING optional
    exporting
      value(EV_INITIATOR_MAIL_ID) type STRING
      value(EV_IS_NEXT_LVL) type CHAR1
      value(ET_MESSAGE) type /INOWITS/WF_MSG_TT
      value(ET_AGENT) type /INOWITS/M_AGENT_TT
      value(ET_MAIL_ID) type /INOWITS/M_MAIL_ID_TT .
  class-methods COMPLETE
    importing
      value(IV_WORKITEM_ID) type SWR_STRUCT-WORKITEMID
      value(IV_WORKITEM_TEXT) type STRING optional
    exporting
      value(EV_INITIATOR_MAIL_ID) type STRING
      value(EV_IS_NEXT_LVL) type CHAR1
      value(ET_MESSAGE) type /INOWITS/WF_MSG_TT
      value(ET_AGENT) type /INOWITS/M_AGENT_TT
      value(ET_MAIL_ID) type /INOWITS/M_MAIL_ID_TT .
  class-methods GET_FINAL
    importing
      value(IV_WORKITEM_ID) type SWR_STRUCT-WORKITEMID optional
    exporting
      value(EV_IS_FINAL) type CHAR1
      value(ET_MESSAGE) type /INOWITS/WF_MSG_TT
      value(ET_MAIL_ID) type /INOWITS/M_MAIL_ID_TT .
  class-methods REJECT
    importing
      value(IV_WORKITEM_ID) type SWR_STRUCT-WORKITEMID
    exporting
      value(EV_INITIATOR_MAIL_ID) type STRING
      value(ET_MESSAGE) type /INOWITS/WF_MSG_TT
      value(ET_MAIL_ID) type /INOWITS/M_MAIL_ID_TT .
  class-methods SENDBACK
    importing
      value(IV_WORKITEM_ID) type SWR_STRUCT-WORKITEMID
      value(IV_WORKITEM_TEXT) type STRING optional
    exporting
      value(EV_INITIATOR_MAIL_ID) type STRING
      value(EV_IS_NEXT_LVL) type CHAR1
      value(ET_MESSAGE) type /INOWITS/WF_MSG_TT
      value(ET_AGENT) type /INOWITS/M_AGENT_TT
      value(ET_MAIL_ID) type /INOWITS/M_MAIL_ID_TT .
  class-methods DYNAMIC_AGENT
    importing
      !IV_CUR_LVL type /INOWITS/WF_LEVEL optional
      !IV_APP_ID type /INOWITS/WF_APP_ID
      !IV_GEN_TYPE type /INOWITS/WF_GEN_TYPE
      !IV_GEN_FIELD type /INOWITS/WF_GEN_FIELD
      !IV_GEN_FIELD2 type /INOWITS/WF_GEN_FIELD2
      !IV_TRANS_ID type /INOWITS/TRANSID
    changing
      !CT_DEF type /INOWITS/WF_DEF_TT
      !CT_AGENT type /INOWITS/WF_ROLE_TT optional .
  class-methods MAT_START
    importing
      value(IV_APP_ID) type /INOWITS/WF_APP_ID
      value(IV_GEN_TYPE) type /INOWITS/WF_GEN_TYPE optional
      value(IV_GEN_FIELD) type /INOWITS/WF_GEN_FIELD optional
      value(IV_GEN_FIELD2) type /INOWITS/WF_GEN_FIELD2 optional
      value(IV_TRANS_ID) type /INOWITS/TRANSID optional
      value(IV_WORKITEM_TEXT) type STRING optional
      value(IV_SIMULATE) type CHAR1 optional
      !IV_SEL_FLAG type BOOLEAN optional
      value(IV_GEN_FIELD3) type /INOWITS/WF_GEN_FIELD3 optional
      value(IV_GEN_FIELD4) type /INOWITS/WF_GEN_FIELD4 optional
    exporting
      value(EV_INITIATOR_MAIL_ID) type STRING
      value(EV_WORKITEM_ID) type SWR_STRUCT-WORKITEMID
      value(ET_MESSAGE) type /INOWITS/WF_MSG_TT
      value(ET_AGENT) type /INOWITS/M_AGENT_TT
      value(ET_MAIL_ID) type /INOWITS/M_MAIL_ID_TT
      value(EV_IS_NEXT_LVL) type CHAR1 .
  class-methods START11
    importing
      value(IV_APP_ID) type /INOWITS/WF_APP_ID
      value(IV_GEN_TYPE) type /INOWITS/WF_GEN_TYPE optional
      value(IV_GEN_FIELD) type /INOWITS/WF_GEN_FIELD optional
      value(IV_GEN_FIELD2) type /INOWITS/WF_GEN_FIELD2 optional
      value(IV_TRANS_ID) type /INOWITS/TRANSID optional
      value(IV_WORKITEM_TEXT) type STRING optional
      value(IV_SIMULATE) type CHAR1 optional
      !IV_SEL_FLAG type BOOLEAN optional
    exporting
      value(EV_INITIATOR_MAIL_ID) type STRING
      value(EV_WORKITEM_ID) type SWR_STRUCT-WORKITEMID
      value(ET_MESSAGE) type /INOWITS/WF_MSG_TT
      value(ET_AGENT) type /INOWITS/M_AGENT_TT
      value(ET_MAIL_ID) type /INOWITS/M_MAIL_ID_TT
      value(EV_IS_NEXT_LVL) type CHAR1 .
  class-methods START_SEP
    importing
      value(IV_APP_ID) type /INOWITS/WF_APP_ID
      value(IV_GEN_TYPE) type /INOWITS/WF_GEN_TYPE optional
      value(IV_GEN_FIELD) type /INOWITS/WF_GEN_FIELD optional
      value(IV_GEN_FIELD2) type /INOWITS/WF_GEN_FIELD2 optional
      value(IV_TRANS_ID) type /INOWITS/TRANSID optional
      value(IV_WORKITEM_TEXT) type STRING optional
      value(IV_SIMULATE) type CHAR1 optional
    exporting
      value(EV_INITIATOR_MAIL_ID) type STRING
      value(EV_WORKITEM_ID) type SWR_STRUCT-WORKITEMID
      value(ET_MESSAGE) type /INOWITS/WF_MSG_TT
      value(ET_AGENT) type /INOWITS/M_AGENT_TT
      value(ET_MAIL_ID) type /INOWITS/M_MAIL_ID_TT
      value(EV_IS_NEXT_LVL) type CHAR1 .
  class-methods FORWARD
    importing
      !IV_GEN_TYPE type /INOWITS/WF_GEN_TYPE
      !IV_GEN_FIELD type /INOWITS/WF_GEN_FIELD optional
      !IV_GEN_FIELD2 type /INOWITS/WF_GEN_FIELD2 optional
      !IV_TRANS_ID type /INOWITS/TRANSID
      !IV_WORKITEM_TEXT type STRING
      !IV_SIMULATE type CHAR1
      !IV_APP_ID type /INOWITS/WF_APP_ID
      !IV_LVL type /INOWITS/WF_LEVEL
      !IV_ROLE type /INOWITS/WF_ROLE_NAME
      !IV_AGENT type /INOWITS/WF_AGENT
    exporting
      !EV_INITIATOR_MAIL_ID type STRING
      !EV_WORKITEM_ID type SWR_STRUCT-WORKITEMID
      !ET_MESSAGE type /INOWITS/WF_MSG_TT
      !ET_MAIL_ID type /INOWITS/M_MAIL_ID_TT
      !EV_IS_NEXT_LVL type CHAR1 .
  class-methods COMPLETE_FRWD
    importing
      value(IV_WORKITEM_ID) type SWR_STRUCT-WORKITEMID
      value(IV_WORKITEM_TEXT) type STRING optional
    exporting
      value(EV_INIT_EMAIL) type STRING
      value(EV_IS_NEXT_LVL) type CHAR1
      value(ET_MESSAGE) type /INOWITS/WF_MSG_TT
      value(ET_AGENT) type /INOWITS/M_AGENT_TT
      value(ET_EMAILS) type /INOWITS/M_MAIL_ID_TT .
  class-methods GET_MAIL_ID
    importing
      value(IV_USER_ID) type BAPIBNAME-BAPIBNAME optional
    exporting
      value(EV_MAIL_ID) type STRING .
  class-methods FORWARD_AGENT
    importing
      !LV_WI_ID type SWR_STRUCT-WORKITEMID
      !LV_OLD_AGENT type SY-UNAME
      !LV_NEW_AGENT type SYUNAME
      !LV_LVL type /INOWITS/WF_LEVEL
      !TYPE_LVL type /INOWITS/WF_TYPE_LVL
    exporting
      !LT_LINES type /INOWITS/SWR_MESSAG_TT .
  methods GET_SLA
    importing
      value(IV_TRANSID) type /INOWITS/TRANSID optional
    exporting
      value(EV_DATE) type SY-DATUM
      value(EV_TIME) type SY-UZEIT .
  class-methods SEND_SLA_MAIL
    importing
      value(IV_TRANSID) type /INOWITS/TRANSID optional .
  class-methods RE_INITIATE
    importing
      value(IV_APP_ID) type /INOWITS/WF_APP_ID optional
      value(IV_GEN_TYPE) type /INOWITS/WF_GEN_TYPE optional
      value(IV_GEN_FIELD) type /INOWITS/WF_GEN_FIELD optional
      value(IV_GEN_FIELD2) type /INOWITS/WF_GEN_FIELD2 optional
      value(IV_GEN_FIELD3) type /INOWITS/WF_GEN_FIELD3 optional
      value(IV_GEN_FIELD4) type /INOWITS/WF_GEN_FIELD4 optional
      value(IV_LEGAL) type CHAR1 optional
      value(IV_ACCOUNT) type CHAR1 optional
      value(IV_DEPARTMENT) type CHAR1 optional
      value(IV_TRANS_ID) type /INOWITS/TRANSID optional
      value(IV_WORKITEM_TEXT) type STRING optional
      value(IV_SIMULATE) type CHAR1 optional
      value(IV_SEL_FLAG) type BOOLEAN optional
      value(IV_UNAME) type SY-UNAME optional
      value(IV_EXTEND_TYPE) type CHAR1 optional
    exporting
      value(EV_INITIATOR_MAIL_ID) type STRING
      value(EV_WORKITEM_ID) type SWR_STRUCT-WORKITEMID
      value(ET_MESSAGE) type /INOWITS/WF_MSG_TT
      value(ET_AGENT) type /INOWITS/M_AGENT_TT
      value(ET_MAIL_ID) type /INOWITS/M_MAIL_ID_TT
      value(EV_IS_NEXT_LVL) type CHAR1 .
  class-methods RE_SUBMIT
    importing
      value(IV_WORKITEM_ID) type SWR_STRUCT-WORKITEMID
      value(IV_WORKITEM_TEXT) type STRING optional
      value(IV_UNAME) type SY-UNAME
    exporting
      value(EV_INITIATOR_MAIL_ID) type STRING
      value(EV_IS_NEXT_LVL) type CHAR1
      value(ET_MESSAGE) type /INOWITS/WF_MSG_TT
      value(ET_AGENT) type /INOWITS/M_AGENT_TT
      value(ET_MAIL_ID) type /INOWITS/M_MAIL_ID_TT .
protected section.
private section.
ENDCLASS.



CLASS /INOWITS/CL_WF IMPLEMENTATION.


  METHOD bi_object~default_attribute_value.

  ENDMETHOD.


  METHOD bi_object~release.

  ENDMETHOD.


  method BI_PERSISTENT~FIND_BY_LPOR.

  endmethod.


  METHOD bi_persistent~lpor.

  ENDMETHOD.


  METHOD bi_persistent~refresh.

  ENDMETHOD.


METHOD complete.

*H**************************************************************************************
*H CLASS NAME       : /INOWITS/CL_WF                                                   *
*H METHOD NAME      : COMPLETE                                                         *
*H DESCRIPTION      : Completed the Workflow                                           *
*H AUTHOR           : Sathishkumar A                                                   *
*H CREATE DATE      : Dec 26,2012                                                      *
*H TRANSACTION CODE : SE24                                                             *
*H Package          : /INOWITS/MDM                                                     *
*H Company          : Inowits Technologies                                             *
*H**************************************************************************************
*& CHANGE HISTORY   :                                                                  *
*& CHANGE LOG    DATE          CHANGED BY     CHANGE REQUEST            DESCRIPTION    *
*&                                                                                     *
*&                                                                                     *
*&**************************************************************************************
************************************************************************
*----------------------------------------------------------------------*
* Description   : Checking product is already assigned with cost center*
*                 or not, if assigned then it will not flow to L1 level*
*                                                                      *
* CR/Solman CD  : 4100004298                                           *
* Creation date : 24-04-2023                                           *
* IT Functional : Subhankar Dasgupta                                   *
* Author        : Raktim Mandal                                        *
* Transport Req : EDSK991864                                           *
*----------------------------------------------------------------------*
* Change Tag    : "++IT_FCOMMON:24-04-2023:4100004298                  *
*                                                                      *
*----------------------------------------------------------------------*
************************************************************************

  TYPES : BEGIN OF ty_level_flow,
            lvl TYPE /inowits/wf_def-lvl,
          END OF ty_level_flow.

  DATA ls_level_flow            TYPE              ty_level_flow.
  DATA lt_level_flow            TYPE TABLE OF     ty_level_flow.

  DATA ls_message               TYPE              swr_messag.
  DATA lt_message               TYPE TABLE OF     swr_messag.

  DATA lt_swwwihead             TYPE TABLE OF     swwwihead.
  DATA ls_swwwihead             TYPE              swwwihead.

  DATA lt_container             TYPE TABLE OF     swr_cont.
  DATA lt_con_new               TYPE TABLE OF     swr_cont.
  DATA ls_container             TYPE              swr_cont.

  DATA ls_level_def             TYPE              /inowits/wf_def.
  DATA lt_level_def             TYPE TABLE OF     /inowits/wf_def.

  DATA ls_role                  TYPE              /inowits/wf_role.
  DATA lt_role                  TYPE TABLE OF     /inowits/wf_role.

  DATA ls_wf_temp_cuont         TYPE              /inowits/wf_coun.
  DATA lv_wi_cd                 TYPE              swwwihead-wi_cd.
  DATA lv_wi_ct                 TYPE              swwwihead-wi_ct.
  DATA lv_trans_id              TYPE              /inowits/transid.
  DATA lv_appr_skip             TYPE              char1."++IT_FCOMMON:24-04-2023:4100004298
**  DATA lv_no_of_completed       TYPE              i.
**  DATA lv_tot_no_of_level       TYPE              i.

  DATA lv_no_of_completed       TYPE              int1.
  DATA lv_tot_no_of_level       TYPE              int1.

  DATA lv_top_id                TYPE              swr_struct-workitemid.
  DATA lv_wf_type               TYPE              /inowits/wf_type.
  DATA lv_role                  TYPE              /inowits/wf_role_name.

  DATA lt_agent2                TYPE              /inowits/m_agent_tt.
  DATA ls_agent2                TYPE LINE OF      /inowits/m_agent_tt.

  DATA lv_app_id                TYPE              /inowits/wf_app_id.
  DATA lv_gen_type              TYPE              /inowits/wf_gen_type.
  DATA lv_level                 TYPE              /inowits/wf_level.
  DATA lv_pre_level             TYPE              /inowits/wf_level.
  DATA lv_gen_filed             TYPE              /inowits/wf_gen_field.
  DATA lv_gen_filed2            TYPE              /inowits/wf_gen_field2.
  DATA lv_gen_filed3            TYPE              /inowits/wf_gen_field3.
  DATA lv_gen_filed4            TYPE              /inowits/wf_gen_field4.

  DATA lv_workitem_text_appr    TYPE              string.
  DATA lv_workitem_text_init    TYPE              string.
  DATA lv_workitem_text_review  TYPE              string.
  DATA lv_workitem_text         TYPE              string.
  DATA lv_count                 TYPE              int4 VALUE IS INITIAL.

  DATA lv_last_lvl_type         TYPE              /inowits/wf_def-type_lvl.
  DATA lv_appcation_id          TYPE              /inowits/m_trans-app_id.
  DATA lv_currt_role            TYPE              /inowits/role_id.
  DATA lv_text                  TYPE              string.
  DATA lv_initiated_role        TYPE              /inowits/wf_role_name.
  DATA ls_agent                 TYPE LINE OF      /inowits/m_agent_tt.
  DATA lv_initiator_id          TYPE              swwwihead-wi_aagent.
  DATA ls_mail_id               TYPE LINE OF      /inowits/m_mail_id_tt.
  DATA lv_user_id               TYPE              bapibname-bapibname.
  DATA lv_mail_id               TYPE              string.

  DATA lv_no_of_seq_appr.
  DATA lv_flag_next_level.
  DATA lv_flag_complete_all .

  CONSTANTS c_01                TYPE              string VALUE '01'.
  CONSTANTS c_02                TYPE              string VALUE '02'.
  CONSTANTS c_03                TYPE              string VALUE '03'.
  CONSTANTS c_e                TYPE              c      VALUE 'E'.

  CLEAR lv_top_id.

  SELECT SINGLE top_wi_id " Top Workitem ID
    FROM swwwihead
    INTO lv_top_id
    WHERE wi_id =  iv_workitem_id.

  IF sy-subrc EQ 0.

    CLEAR lv_initiator_id.

    SELECT SINGLE wi_aagent
      FROM swwwihead
      INTO lv_initiator_id
      WHERE top_wi_id = lv_top_id.

*Mail id
    CALL METHOD /inowits/cl_wf=>get_mail_id
      EXPORTING
        iv_user_id = lv_initiator_id
      IMPORTING
        ev_mail_id = ev_initiator_mail_id.

  ENDIF.

  CALL FUNCTION 'SAP_WAPI_READ_CONTAINER' " Read Container Value
    EXPORTING
      workitem_id      = lv_top_id
    TABLES
      simple_container = lt_container
      message_lines    = et_message.

* transation id
  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = TEXT-017.                       "TRANS_ID.

  MOVE  ls_container-value TO lv_trans_id.

*   last level
  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = TEXT-016.                       "LEVEL.

  MOVE  ls_container-value TO lv_level.


*   Application id
  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = TEXT-018.                      "APP_ID.

  MOVE  ls_container-value TO lv_app_id.

  IF lv_app_id EQ 'PH'.
*   appr level skip
    CLEAR ls_container."++IT_FCOMMON:24-04-2023:4100004298

    READ TABLE lt_container INTO ls_container
    WITH KEY element = 'LV_APPR_SKIP'.                       "Appr Level skip.

    MOVE  ls_container-value TO lv_appr_skip.
    "++IT_FCOMMON:24-04-2023:4100004298
  ENDIF.

*   Workflow type
  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = TEXT-019.                      "WF_TYPE.

  MOVE  ls_container-value TO lv_wf_type.

*  Generic Type
  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = TEXT-020.                       "GEN_TYPE.

  MOVE  ls_container-value TO lv_gen_type.

*   Generic filed1
  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = TEXT-021.                       "GEN_FIELD.

  MOVE  ls_container-value TO lv_gen_filed.

*   Generic filed2
  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = TEXT-022.                       "GEN_FIELD2.

  MOVE  ls_container-value TO lv_gen_filed2.

  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = TEXT-022.                       "GEN_FIELD3.

  MOVE  ls_container-value TO lv_gen_filed3.

  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = TEXT-022.                       "GEN_FIELD4.

  MOVE  ls_container-value TO lv_gen_filed4.

*   Last role no
  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = TEXT-015.                       "ROLE.

  MOVE  ls_container-value TO lv_role.
  MOVE  ls_container-value TO lv_currt_role.

*   Work item text
  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = TEXT-023.                        "WORKITEM_TEXT_INIT.

  MOVE  ls_container-value TO lv_workitem_text_init.

  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = TEXT-024.                        "WORKITEM_TEXT_REVIEW.

  MOVE  ls_container-value TO lv_workitem_text_review.

  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = TEXT-025.                        "WORKITEM_TEXT_APPR.

  MOVE  ls_container-value TO lv_workitem_text_appr.

*  Level Definition
  LOOP AT lt_container
    INTO ls_container
  WHERE element = TEXT-027.                            "LEVEL_DEFINITION.

    MOVE ls_container-value TO ls_level_def.

    APPEND ls_level_def TO lt_level_def.
    CLEAR ls_level_def.

  ENDLOOP.

*  Approver details -Role
  LOOP AT lt_container
    INTO ls_container
  WHERE element = TEXT-028.                             "ROLE_DETAILS.

    MOVE ls_container-value TO ls_role.

    APPEND ls_role TO lt_role.
    CLEAR ls_role.

  ENDLOOP.

*  Level flow details
  LOOP AT lt_container
    INTO ls_container
  WHERE element = TEXT-026.                             "LEVEL_FLOW.

    MOVE ls_container-value TO ls_level_flow-lvl.

    APPEND ls_level_flow TO lt_level_flow.
    CLEAR ls_level_flow.

  ENDLOOP.

  lv_appcation_id = lv_app_id.

  CALL FUNCTION '/INOWITS/M_TRANSID_UPDATE'            "Update Tranaction Details
    EXPORTING
      iv_trans_id = lv_trans_id
      iv_app_id   = lv_appcation_id
      iv_role_id  = lv_currt_role
*     iv_type_lvl =
      iv_level    = lv_level
      iv_status   = TEXT-030.                          "C-completed

  IF lv_level EQ TEXT-029.                             "L0 is Workflow Initiated

    MOVE TEXT-000 TO lv_flag_next_level.               "X-Do next level process
    lv_last_lvl_type = TEXT-011.                       "I.

  ELSE.

    CLEAR ls_level_def.

    READ TABLE lt_level_def                            "Get last level definition details
    INTO ls_level_def
    WITH KEY lvl = lv_level.

    lv_last_lvl_type = ls_level_def-type_lvl.

    IF lv_wf_type EQ c_01.                             "01-Sequential

      LOOP AT lt_role INTO ls_role
        WHERE lvl EQ lv_level
          AND role LE lv_role                          "Finding no of approver in Sequential case
          AND is_appr = TEXT-000.                      "X.

        ADD 1 TO lv_no_of_seq_appr.

      ENDLOOP.

      IF ls_level_def-max_role EQ lv_no_of_seq_appr.

        MOVE TEXT-000 TO lv_flag_next_level.          "X-Do next level process

      ELSE.

        UPDATE /inowits/m_trans
        SET status = c_02                              "02-Inprogress
        WHERE transid = lv_trans_id.

*   Getting next role( approver id )
        SORT lt_role ASCENDING BY lvl role.

        LOOP AT lt_role
          INTO ls_role
          WHERE role GT lv_role
            AND lvl EQ lv_level
            AND is_appr = TEXT-000.                     "X.

          lv_role = ls_role-role.
          EXIT.

        ENDLOOP.

*  Assigning Next role
        ls_container-value   = lv_role.
        ls_container-element = TEXT-015.                "ROLE.

        APPEND ls_container TO lt_con_new.
        CLEAR ls_container.

*  Next approver
        CLEAR ls_role.

        READ TABLE lt_role
        INTO ls_role
        WITH KEY role = lv_role
                  lvl = lv_level.

        IF sy-subrc EQ 0.

          CONCATENATE TEXT-014 ls_role-agent            "US
          INTO  ls_container-value.

          ls_container-element = TEXT-013.              "AGENT.

          APPEND ls_container TO lt_con_new.
          CLEAR ls_container.

        ENDIF.

*   Loop Condition value
        ls_container-value   =  TEXT-030.               "C-Continue
        ls_container-element = TEXT-031.                "LOOP_CON.

        APPEND ls_container TO lt_con_new.
        CLEAR ls_container.

      ENDIF.

    ELSE.  "02-parallel

*  Get work item text
      IF ls_level_def-type_lvl EQ TEXT-011.             "I- Initiator
        MOVE lv_workitem_text_init TO lv_workitem_text.
      ELSEIF ls_level_def-type_lvl EQ TEXT-006.         "R- Reviewer
        MOVE lv_workitem_text_review TO lv_workitem_text.
      ELSEIF ls_level_def-type_lvl EQ TEXT-007.         "A-Approver
        MOVE lv_workitem_text_appr TO lv_workitem_text.
      ENDIF.

      "  ..............checking 2 out of 3 approving conditions for wach level..........................
***
***      SELECT SINGLE wi_cd wi_ct  "Getting current level(I/R/A) task list
***        FROM swwwihead
***        INTO (lv_wi_cd, lv_wi_ct)
***      WHERE wi_id = iv_workitem_id.
***
***      SELECT *
***        FROM swwwihead
***        INTO TABLE lt_swwwihead
***        WHERE top_wi_id = lv_top_id
***        AND wi_text  = lv_workitem_text
***        AND wi_cd = lv_wi_cd
***        AND wi_ct = lv_wi_ct
***        AND wi_type = text-032.                         "W-Dialog Work Item; Represents a Single-Step Task

***      LOOP AT lt_swwwihead
***        INTO ls_swwwihead
***        WHERE wi_stat = text-033.                       "COMPLETED.
***
***        ADD 1 TO lv_no_of_completed.
***
***      ENDLOOP.
***
***      ADD 1 TO lv_no_of_completed.


      "'' Edited by sebin  15/07/2014

      CLEAR ls_wf_temp_cuont.

      SELECT SINGLE * "completed
        FROM /inowits/wf_coun
        INTO ls_wf_temp_cuont  "lv_no_of_completed
       WHERE transid    EQ lv_trans_id   AND
             app_id     EQ lv_app_id     AND
             gen_type   EQ lv_gen_type   AND
             gen_field  EQ lv_gen_filed  AND
             gen_field2 EQ lv_gen_filed2 AND
             lvl        EQ lv_level.

      IF sy-subrc NE 0.                              " If no records exists, adding record to the table (First time)

      ENDIF.

      ADD 1 TO ls_wf_temp_cuont-completed.             " counting the currently processing agent too

      MOVE ls_wf_temp_cuont-completed TO lv_no_of_completed.

      "................code ends here....................................................................

      IF lv_no_of_completed EQ ls_level_def-min_appr."    if equal means this is the final approver in this level
*                                                       Then complete the further Workitems and do next level process
        MOVE TEXT-000 TO lv_flag_next_level.             "X
        MOVE TEXT-000 TO lv_flag_complete_all.

      ELSE.

        UPDATE /inowits/m_trans
        SET status = c_02                               "02-Inprogress
        WHERE transid = lv_trans_id.

      ENDIF.

    ENDIF.

    MOVE lv_level        TO ls_wf_temp_cuont-lvl.

  ENDIF.

  IF lv_flag_next_level EQ TEXT-000.                    "If X-process the next level

* Check whether current level is final level or not
    DESCRIBE TABLE lt_level_flow LINES lv_tot_no_of_level.

    READ TABLE lt_level_flow
    INTO ls_level_flow
    WITH KEY lvl = lv_level.

    IF sy-subrc EQ 0.
      "Normal process
    ELSE.
      CLEAR sy-tabix. "Workflow initiated agent submitted agein
    ENDIF.

    IF sy-tabix NE lv_tot_no_of_level.  "if final level(Approver) means just complete the workitem

* Get next level detials
      ADD 1 TO sy-tabix.

      READ TABLE lt_level_flow
      INTO ls_level_flow
      INDEX sy-tabix.

      MOVE ls_level_flow-lvl TO lv_level.

      CLEAR ls_level_def.

      READ TABLE lt_level_def
      INTO ls_level_def
      WITH KEY lvl = lv_level.

      IF sy-subrc EQ 0.

        IF ls_level_def-type_lvl NE lv_last_lvl_type.

          ls_container-value =  TEXT-001.                   "E-EXIT
          ev_is_next_lvl = TEXT-000."'X'.

        ELSE.
          ls_container-value =  TEXT-030.                   "C-Continue
        ENDIF.

        ls_container-element = TEXT-031.                    "LOOP_CON.

        APPEND ls_container TO lt_con_new.
        CLEAR ls_container.

        IF ls_level_def-type EQ c_01.                       "01-Sequential

          SORT lt_role ASCENDING BY lvl role.

          CLEAR ls_role.

          READ TABLE lt_role
          INTO ls_role
          WITH KEY lvl = lv_level
               is_appr = TEXT-000.                           "X.

          IF sy-subrc EQ 0.

            ls_container-element = TEXT-013.                 "AGENT.

            CONCATENATE TEXT-014 ls_role-agent               "US
            INTO  ls_container-value.

            APPEND ls_container TO lt_con_new.
            CLEAR ls_container.

            ls_container-element = TEXT-015.                "ROLE.
            ls_container-value   = ls_role-role.            "Current agent

            APPEND ls_container TO lt_con_new.
            CLEAR ls_container.

          ENDIF.

        ELSE.  "Parallel

          LOOP AT lt_role INTO ls_role
                          WHERE lvl = lv_level
                          AND is_appr = TEXT-000.          "X.

            ls_container-element = TEXT-013.               "AGENT.

            CONCATENATE TEXT-014 ls_role-agent             "US
            INTO  ls_container-value.

            APPEND ls_container TO lt_con_new.
            CLEAR ls_container.

          ENDLOOP.

        ENDIF.

      ENDIF.

*   Workflow type
      ls_container-value   =  ls_level_def-type.
      ls_container-element = TEXT-019.                  "WF_TYPE.   "( Sequential or Parallel )

      APPEND ls_container TO lt_con_new.
      CLEAR ls_container.

*   Current level

      ls_container-element = TEXT-016.                  "LEVEL.
      ls_container-value   =  lv_level.

      APPEND ls_container TO lt_con_new.
      CLEAR ls_container.

    ELSE. "final approval

      UPDATE /inowits/m_trans
       SET status    = c_03                             "03-Completed
       WHERE transid = lv_trans_id.

      ls_container-value   =  TEXT-001.                 "E.
      ls_container-element = TEXT-031.                  "LOOP_CON.

      APPEND ls_container TO lt_con_new.
      CLEAR ls_container.

      DATA lt_f_mail TYPE TABLE OF /inowits/f_mail.
      DATA ls_f_mail TYPE /inowits/f_mail.

      SELECT * FROM /inowits/f_mail
               INTO TABLE lt_f_mail
               WHERE app_id EQ lv_app_id
               AND gen_type EQ lv_gen_type
               AND gen_field EQ lv_gen_filed
               AND gen_field2 EQ lv_gen_filed2.

      LOOP AT lt_f_mail INTO ls_f_mail.

        MOVE ls_f_mail-mail TO lv_mail_id.

        ls_mail_id = lv_mail_id  .

        APPEND ls_mail_id TO et_mail_id.
        CLEAR ls_mail_id.

      ENDLOOP.

    ENDIF.

  ENDIF.

* Work flow initiated details
  ls_container-value   =  lv_initiated_role.
  ls_container-element = TEXT-034.                      "LV_INITIATED_ROLE.

  APPEND ls_container TO lt_con_new.
  CLEAR ls_container.

  ls_container-value   =  lv_appr_skip."++IT_FCOMMON:24-04-2023:4100004298
  ls_container-element = TEXT-035.                       "LV_APPR_SKIP.

  APPEND ls_container TO lt_con_new.
  CLEAR ls_container.

* Condition for Return to Reviewer
  ls_container-value   =  space.
  ls_container-element = TEXT-036.                        "LV_GOTO_REVIEWER.

  APPEND ls_container TO lt_con_new.
  CLEAR ls_container.

  ls_container-value   =  space.
  ls_container-element = TEXT-037.                        "LV_GOTO_INIT.

  APPEND ls_container TO lt_con_new.
  CLEAR ls_container.

*   Work item text
  ls_container-element = TEXT-023.                         "WORKITEM_TEXT_INIT.
  ls_container-value   =  iv_workitem_text.

  APPEND ls_container TO lt_con_new.
  CLEAR ls_container.

  ls_container-element = TEXT-024.                        "WORKITEM_TEXT_REVIEW.
  ls_container-value   =  iv_workitem_text.

  APPEND ls_container TO lt_con_new.
  CLEAR ls_container.

  ls_container-element = TEXT-025.                        "WORKITEM_TEXT_APPR.
  ls_container-value   =  iv_workitem_text.

  APPEND ls_container TO lt_con_new.
  CLEAR ls_container.

  "Testing Please delete this comment section
  ls_container-element = 'Remind_Mailid'.               "WORKITEM_TEXT_APPR
  ls_container-value   =  'Reminding@gmail.com'.

  APPEND ls_container TO lt_container.
  CLEAR ls_container.
  "Delete up to here


* Next level Approval agent details
  LOOP AT lt_con_new INTO ls_container
                       WHERE element = TEXT-013.          "AGENT.

    CLEAR ls_agent.

    SPLIT ls_container-value AT TEXT-014                  "US
    INTO lv_text ls_agent.

    APPEND ls_agent TO et_agent.

*Get mail id's
    lv_user_id = ls_agent.

    CALL METHOD /inowits/cl_wf=>get_mail_id
      EXPORTING
        iv_user_id = lv_user_id
      IMPORTING
        ev_mail_id = lv_mail_id.

    ls_mail_id = lv_mail_id  .

    APPEND ls_mail_id TO et_mail_id.
    CLEAR ls_mail_id.

  ENDLOOP.

*Get External person mail id's

  LOOP AT  lt_role INTO ls_role
                   WHERE lvl = lv_level
                   AND is_appr NE TEXT-000.              "X.

    IF ls_role-agent IS NOT INITIAL. "This is External person or approver with user id

      lv_user_id = ls_role-agent.

      CALL METHOD /inowits/cl_wf=>get_mail_id
        EXPORTING
          iv_user_id = lv_user_id
        IMPORTING
          ev_mail_id = lv_mail_id.

      ls_mail_id = lv_mail_id  .

    ELSEIF ls_role-mail_id IS NOT INITIAL. "This is External person with mail id
      MOVE ls_role-mail_id  TO ls_mail_id.
    ENDIF.

    IF ls_mail_id IS NOT INITIAL.

      APPEND ls_mail_id TO et_mail_id.
      CLEAR ls_mail_id.

    ENDIF.

  ENDLOOP.

*  DELETE lt_level_flow
*    WHERE lvl GT lv_level.
*
*  SORT lt_level_flow DESCENDING BY lvl.
*
*  CLEAR ls_level_flow.
*
*  READ TABLE lt_level_flow
*    INTO ls_level_flow
*    INDEX 1.
*
*  MOVE ls_level_flow-lvl TO lv_level.
*
**  Get previous External person mail id's
*  LOOP AT  lt_role INTO ls_role
*                   WHERE lvl = lv_level
*                   AND is_appr NE text-000.              "X.
*
*    IF ls_role-agent IS NOT INITIAL. "This is External person or approver with user id
*
*      lv_user_id = ls_role-agent.
*
*      CALL METHOD /inowits/cl_wf=>get_mail_id
*        EXPORTING
*          iv_user_id = lv_user_id
*        IMPORTING
*          ev_mail_id = lv_mail_id.
*
*      ls_mail_id = lv_mail_id  .
*
*    ELSEIF ls_role-mail_id IS NOT INITIAL. "This is External person with mail id
*      MOVE ls_role-mail_id  TO ls_mail_id.
*    ENDIF.
*
*    IF ls_mail_id IS NOT INITIAL.
*
*      APPEND ls_mail_id TO et_mail_id.
*      CLEAR ls_mail_id.
*
*    ENDIF.
*
*  ENDLOOP.

  DELETE lt_con_new WHERE element IS INITIAL.

  CALL FUNCTION 'SAP_WAPI_WRITE_CONTAINER'
    EXPORTING
      workitem_id                  = lv_top_id
      overwrite_tables_simple_cont = TEXT-000         "X
    TABLES
      simple_container             = lt_con_new
      message_lines                = et_message.

  READ TABLE et_message
  INTO ls_message
  WITH KEY msg_type = TEXT-001.                       "E- Error Check

  IF sy-subrc NE 0.

    WAIT UP TO 2 SECONDS.

    CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
      EXPORTING
        wait = TEXT-000.                             "X.

    CALL FUNCTION 'SAP_WAPI_WORKITEM_COMPLETE'
      EXPORTING
        workitem_id   = iv_workitem_id
      TABLES
        message_lines = et_message.

    " Added by sebin 15/07/2014..............................

    IF et_message IS NOT INITIAL.

      READ TABLE et_message
      TRANSPORTING NO FIELDS
      WITH KEY msg_type = c_e.

      IF sy-subrc NE 0.

        IF lv_wf_type EQ c_01.                             "01-Sequential

          ADD 1 TO ls_wf_temp_cuont-completed.             " counting the currently processing agent too

        ENDIF.

        MOVE lv_trans_id     TO ls_wf_temp_cuont-transid.
        MOVE lv_app_id       TO ls_wf_temp_cuont-app_id.
        MOVE lv_gen_type     TO ls_wf_temp_cuont-gen_type.
        MOVE lv_gen_filed    TO ls_wf_temp_cuont-gen_field.
        MOVE lv_gen_filed2   TO ls_wf_temp_cuont-gen_field2.

        MODIFY /inowits/wf_coun FROM ls_wf_temp_cuont.            " Updating completed agents counts

      ENDIF.

    ENDIF.

    "" code ends here 15/07/2014..............................


    IF lv_flag_complete_all EQ TEXT-000.            "X-Flag to complete other  Workitem Id

      READ TABLE et_message
      INTO ls_message
      WITH KEY msg_type = TEXT-001.                 "E-Error Check

      IF sy-subrc NE 0.

        SELECT *
          FROM swwwihead
          INTO TABLE lt_swwwihead
          WHERE top_wi_id EQ lv_top_id
            AND wi_id     NE iv_workitem_id
            AND wi_type   EQ text-032                         "W-Dialog Work Item; Represents a Single-Step Task
            AND ( wi_stat EQ text-038                         " READY
             OR   wi_stat EQ text-040                         " STARTED - In process
             OR   wi_stat EQ text-041 ).                      " WAITING

        IF sy-subrc EQ 0.
          SELECT * FROM swwuserwi
                     INTO TABLE @DATA(lt_user)
                     FOR ALL ENTRIES IN @lt_swwwihead
                     WHERE wi_id = @lt_swwwihead-wi_id.

          DATA lv_agent TYPE syuname.

          LOOP AT lt_swwwihead INTO ls_swwwihead.

            READ TABLE lt_user INTO DATA(ls_user) WITH KEY wi_id = ls_swwwihead-wi_id.
            IF sy-subrc EQ 0.
              lv_agent = ls_user-user_id.
            ENDIF.

            IF lv_agent IS INITIAL.

              lv_agent = sy-uname.

            ENDIF.
            CLEAR lt_message.

            CALL FUNCTION 'SAP_WAPI_WORKITEM_COMPLETE'
              EXPORTING
                workitem_id   = ls_swwwihead-wi_id
                actual_agent  = lv_agent
              TABLES
                message_lines = lt_message.

            CLEAR lv_agent.

          ENDLOOP.


***          LOOP AT lt_swwwihead
***            INTO ls_swwwihead.
***
***            CALL FUNCTION 'SAP_WAPI_WORKITEM_COMPLETE'
***              EXPORTING
***                workitem_id   = ls_swwwihead-wi_id
***              TABLES
***                message_lines = et_message.
***
***          ENDLOOP.

        ENDIF.

        WAIT UP TO 2 SECONDS.

        CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
          EXPORTING
            wait = TEXT-000.                             "X.

      ENDIF.

    ENDIF.

  ENDIF.

ENDMETHOD.


  METHOD complete_frwd.

    DATA ls_message               TYPE              swr_messag.
    DATA lt_message               TYPE TABLE OF     swr_messag.
**
    DATA lt_swwwihead             TYPE TABLE OF     swwwihead.
    DATA ls_swwwihead             TYPE              swwwihead.
**
    DATA lt_container             TYPE TABLE OF     swr_cont.
    DATA lt_con_new               TYPE TABLE OF     swr_cont.
    DATA ls_container             TYPE              swr_cont.

    DATA lv_top_id                TYPE              swr_struct-workitemid.
    DATA lv_role                  TYPE              char2.

    DATA lv_currt_role            TYPE              char2.
**
    DATA lv_level                 TYPE              char2.
    DATA lv_workitem_text_appr    TYPE              string.
    DATA lv_workitem_text_init    TYPE              string.
    DATA lv_workitem_text         TYPE              string.
    DATA lv_trans_id              TYPE              /inowits/transid.
    DATA lv_text                  TYPE              string.
    DATA ls_agent                 TYPE LINE OF      /inowits/m_agent_tt.
    DATA lv_initiator_id          TYPE              swwwihead-wi_aagent.

    DATA lv_rfc_dest    TYPE tvarv_val.
    DATA lv_wi_cd       TYPE swwwihead-wi_cd.
    DATA lv_wi_ct       TYPE swwwihead-wi_ct.
    DATA lv_agent       TYPE /inowits/wf_agent.
    DATA lv_subagent    TYPE /inowits/wf_agent.
    DATA lv_curr_agent  TYPE /inowits/wf_agent.

    CONSTANTS c_01      TYPE string VALUE '01'.
    CONSTANTS c_02      TYPE string VALUE '02'.
    CONSTANTS c_03      TYPE string VALUE '03'.
    CONSTANTS c_e       TYPE c      VALUE 'E'.

    SELECT SINGLE top_wi_id  " Top Workitem ID
      FROM swwwihead
      INTO lv_top_id
      WHERE wi_id =  iv_workitem_id.

    CALL FUNCTION 'SAP_WAPI_READ_CONTAINER' " Read Container Value
      EXPORTING
        workitem_id      = lv_top_id
      TABLES
        simple_container = lt_container
        message_lines    = et_message.
**
    CLEAR ls_container.
    READ TABLE lt_container INTO ls_container
    WITH KEY element = text-017.                       "TRANS_ID.

    MOVE  ls_container-value TO lv_trans_id.

    CLEAR ls_container.
    READ TABLE lt_container INTO ls_container
    WITH KEY element = text-015.                       "ROLE.

    MOVE  ls_container-value TO lv_role.

    CLEAR ls_container.
    READ TABLE lt_container INTO ls_container
    WITH KEY element = text-023.                        "WORKITEM_TEXT_INIT.

    MOVE  ls_container-value TO lv_workitem_text_init.

    ls_container-element = text-017.              "TRANS_ID
    ls_container-value   = lv_trans_id.

    APPEND ls_container TO lt_con_new.
    CLEAR ls_container.

*   Work item text
    ls_container-element = text-023.               "WORKITEM_TEXT_appr
    ls_container-value   =  iv_workitem_text.

    APPEND ls_container TO lt_con_new.
    CLEAR ls_container.


    ls_container-value =  'E'.
    ls_container-element = text-031.                    "LOOP_CON.

    APPEND ls_container TO lt_con_new.
    CLEAR ls_container.

    CALL FUNCTION 'SAP_WAPI_WRITE_CONTAINER'
      EXPORTING
        workitem_id                  = lv_top_id
        overwrite_tables_simple_cont = abap_true         "X
      TABLES
        simple_container             = lt_con_new
        message_lines                = et_message.
**
    READ TABLE et_message
    INTO ls_message
    WITH KEY msg_type = 'E'.                       "E- Error Check

    IF sy-subrc NE 0.
**
      CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
        EXPORTING
          wait = abap_true.                             "X.

      WAIT UP TO 2 SECONDS.

      CALL FUNCTION 'SAP_WAPI_WORKITEM_COMPLETE'
        EXPORTING
          workitem_id   = iv_workitem_id
        TABLES
          message_lines = et_message.

      CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
        EXPORTING
          wait = abap_true.                             "X.

      READ TABLE et_message
     INTO ls_message
     WITH KEY msg_type = 'E'.                 "E- Error Detail


    ENDIF.

  ENDMETHOD.


METHOD dynamic_agent.
  "Temp Block for testing.

  TYPES: BEGIN OF ty_role,
    lvl TYPE  /inowits/wf_level,
    agent TYPE  /inowits/wf_agent,
    view_name	TYPE /inowits/wf_view,
    END OF ty_role.


  DATA ls_vwsel      TYPE          /inowits/m_vwsel.
  DATA ls_agent_all  TYPE          /inowits/wf_role.

  DATA lt_role       TYPE TABLE OF ty_role.
  DATA ls_role       TYPE          ty_role.

  DATA lt_role_pl    TYPE TABLE OF ty_role.
  DATA ls_role_pl    TYPE          ty_role.

  DATA lv_transid    TYPE          /inowits/transid.

  DATA lt_agents_fil TYPE TABLE OF ty_role.
  DATA ls_agents_fil TYPE          ty_role.
  DATA lv_wf_type    TYPE          /inowits/wf_type.

  DATA lt_def       TYPE TABLE OF  /inowits/wf_def.
  DATA ls_def       TYPE           /inowits/wf_def.


  FIELD-SYMBOLS <fs_vwsel> TYPE   any." TO avoid view HardCoding
  FIELD-SYMBOLS <fs_def>   TYPE   /inowits/wf_def.

  " fetching for all condition, all parllel process, all sequence process, mixed process

  " Get Parellal WorkFlow Details ( If Any )
  SELECT DISTINCT lvl agent view_name
    FROM /inowits/wf_lvl INTO CORRESPONDING FIELDS OF TABLE
    lt_role_pl
     WHERE gen_type = iv_gen_type
    AND  gen_field = iv_gen_field
    AND app_id = iv_app_id
    AND agent NE ''
    AND lvl NE 'L0'
    AND active = 'X' .

  " Sy-Subrc check not Req ( Because we should check for all above scenarios )
  " Get Sequence WorkFlow Details ( If Any )

  SELECT DISTINCT r~lvl r~agent view_name
    FROM ( /inowits/wf_role AS r
    INNER JOIN /inowits/wf_lvl AS v
    ON v~lvl = r~lvl AND r~app_id = v~app_id
    AND r~gen_type = v~gen_type AND r~gen_field = v~gen_field )
    INTO CORRESPONDING FIELDS OF TABLE
    lt_role
      WHERE r~gen_type = iv_gen_type
      AND  r~gen_field = iv_gen_field
      AND r~app_id = iv_app_id
      AND v~agent = ''
      AND r~active = 'X'.

  " Sy-Subrc check not Req
  APPEND LINES OF lt_role_pl TO lt_role. "Merge Seq and Par Details

  SELECT SINGLE *
    FROM /inowits/m_vwsel
    INTO CORRESPONDING FIELDS OF ls_vwsel
    WHERE transid = iv_trans_id.

  "Filter Agent according to selected view
  LOOP AT lt_role INTO ls_role.

    READ TABLE lt_agents_fil TRANSPORTING NO
    FIELDS WITH KEY agent = ls_role-agent lvl = ls_role-lvl.
    IF sy-subrc EQ 4.
      ASSIGN COMPONENT ls_role-view_name OF STRUCTURE ls_vwsel TO <fs_vwsel>.
      IF <fs_vwsel> IS ASSIGNED.
        IF <fs_vwsel> EQ 'X'.
          APPEND ls_role TO lt_agents_fil.
        ENDIF.
      ENDIF.
    ENDIF.
  ENDLOOP.

  "Change the tables Accordingly
  LOOP AT ct_agent INTO ls_agent_all.
    READ TABLE lt_agents_fil INTO ls_agents_fil
    WITH KEY agent = ls_agent_all-agent
    lvl = ls_agent_all-lvl.
    IF sy-subrc EQ 4.
      DELETE ct_agent WHERE agent = ls_agent_all-agent AND
    lvl = ls_agent_all-lvl.
      IF sy-subrc EQ 0.
        READ TABLE ct_def ASSIGNING <fs_def> WITH KEY lvl = ls_agent_all-lvl.
        IF <fs_def> IS ASSIGNED.
          IF <fs_def>-type EQ '02' AND <fs_def>-min_appr GT 1.
            SUBTRACT 1 FROM <fs_def>-min_appr.
          ENDIF.
        ENDIF.
      ENDIF.
    ENDIF.
  ENDLOOP.

ENDMETHOD.


METHOD forward.

*H**************************************************************************************
*H CLASS NAME       : /inowits/CL_WF                                                   *
*H METHOD NAME      : Forward                                                           *
*H DESCRIPTION      : fORWARD the Workflow                                               *
*H AUTHOR           : Alladi Veerababu                                                     *
*H CREATE DATE      : DEC 07,2016                                                      *
*H TRANSACTION CODE : SE24                                                             *
*H Package          : /INOWITS/MDM_V                                                     *
*H Company          : Exalca Technologies                                             *
*H**************************************************************************************
*& CHANGE HISTORY   :                                                                  *
*& CHANGE LOG    DATE          CHANGED BY     CHANGE REQUEST            DESCRIPTION    *
*&                                                                                     *
*&                                                                                     *
*&**************************************************************************************


  DATA ls_message     TYPE              swr_messag.
  DATA lv_task        TYPE              swr_struct-task.

  DATA ls_container   TYPE              swr_cont.
  DATA lt_container   TYPE TABLE OF     swr_cont.

  DATA lv_app_id      TYPE              /inowits/wf_app_id.
  DATA lv_role_id     TYPE              /inowits/wf_role_name.

  DATA ls_agent       TYPE LINE OF      /inowits/m_agent_tt.
  DATA lv_empty       TYPE              string.
  DATA lv_agent       TYPE              /inowits/wf_agent.
  DATA lv_subagent    TYPE              /inowits/wf_agent.
  DATA lv_subrole     TYPE              /inowits/wf_role_name.

  DATA ls_mail_id     TYPE LINE OF      /inowits/m_mail_id_tt.
  DATA lv_user_id     TYPE              bapibname-bapibname.
  DATA lv_mail_id     TYPE              string.
  DATA ls_forwd       TYPE              /inowits/wf_frwd.
  DATA ls_main        TYPE              /inowits/wf_main.

  DATA ls_curr_appr   TYPE              /inowits/cur_apr.

  CONSTANTS c_01      TYPE              string VALUE '01'.

  IF iv_app_id+0(1) EQ 'V'.
    MOVE 'WS90000365' TO lv_task.
  ELSEIF iv_app_id+0(1) EQ 'C'.
    MOVE 'WS90000366' TO lv_task.
  ELSEIF iv_app_id+0(1) EQ 'M'.
    MOVE 'WS90000367' TO lv_task.
  ENDIF.



  MOVE '01'         TO lv_subrole.


  ls_container-value =  text-000.
  ls_container-element = text-012.               "LV_INIT

  APPEND ls_container TO lt_container.
  CLEAR ls_container.

  ls_container-element = text-043.          "SUBAGENT

  CONCATENATE text-014 iv_agent       "US

  INTO  ls_container-value.

  APPEND ls_container TO lt_container.
  CLEAR ls_container.

  ls_curr_appr-agent = iv_agent.

*   Role
  ls_container-element = text-015.           "ROLE
  ls_container-value   = '01'.       "Current agent

  APPEND ls_container TO lt_container.
  CLEAR ls_container.

*    Subrole
  ls_container-element = text-044.           "SubROLE
  ls_container-value   = '01'.       "Initial Role

  APPEND ls_container TO lt_container.
  CLEAR ls_container.

*   Current level
  ls_container-element = text-016.              "LEVEL
  ls_container-value   = iv_lvl.

  APPEND ls_container TO lt_container.
  CLEAR ls_container.

*  Transaction id
  ls_container-element = text-017.              "TRANS_ID
  ls_container-value   = iv_trans_id.

  APPEND ls_container TO lt_container.
  CLEAR ls_container.

  ls_curr_appr-transid = iv_trans_id.

*  Generic Type
  ls_container-element = text-020.              "GEN_TYPE
  ls_container-value   = iv_gen_type.

  APPEND ls_container TO lt_container.
  CLEAR ls_container.

*  Generic Type
  ls_container-element = text-021.              "GEN_FIELD
  ls_container-value   = iv_gen_field.

  APPEND ls_container TO lt_container.
  CLEAR ls_container.

*  Generic Type
  ls_container-element = text-022.              "GEN_FIELD2
  ls_container-value   = iv_gen_field2.

  APPEND ls_container TO lt_container.
  CLEAR ls_container.

*  App id
  ls_container-element = text-018.              "APP_ID
  ls_container-value   = iv_app_id.


  APPEND ls_container TO lt_container.
  CLEAR ls_container.

  ls_curr_appr-app_id = iv_app_id.  .

*   Work item text
  ls_container-element = 'WORKITEM_TEXT_FOWD'.               "WORKITEM_TEXT_INIT
  ls_container-value   =  iv_workitem_text.

  APPEND ls_container TO lt_container.
  CLEAR ls_container.

*Mail id
  CALL METHOD /inowits/cl_wf=>get_mail_id
    EXPORTING
      iv_user_id = sy-uname
    IMPORTING
      ev_mail_id = ev_initiator_mail_id.

*Get mail id's
*        lv_user_id = ls_agent.

  CALL METHOD /inowits/cl_wf=>get_mail_id
    EXPORTING
      iv_user_id = iv_agent
    IMPORTING
      ev_mail_id = lv_mail_id.

  ls_mail_id = lv_mail_id  .

  APPEND ls_mail_id TO et_mail_id.
  CLEAR ls_mail_id.

  ls_curr_appr-agent_mail_id = lv_mail_id.


  CALL FUNCTION 'SAP_WAPI_START_WORKFLOW'        " FM to start Workflow
    EXPORTING
      task            = lv_task
    IMPORTING
      workitem_id     = ev_workitem_id
    TABLES
      input_container = lt_container
      message_lines   = et_message.

  ls_curr_appr-wi_id = ev_workitem_id.
  ls_curr_appr-req_date = sy-datum.

  CLEAR ls_message.

  READ TABLE et_message
  INTO ls_message
  WITH KEY msg_type = text-001.                 "E- Error Detail

  IF sy-subrc NE 0.
    ls_forwd-transid    = iv_trans_id.
    ls_forwd-app_id     = iv_app_id.  "'AR'.
    ls_forwd-lvl        = iv_lvl.
    ls_forwd-role       = iv_role.
    ls_forwd-agent      = iv_agent.
    ls_forwd-status     = 'F'.
    ls_forwd-start_date = sy-datum.
    ls_forwd-subrole    = lv_subrole.

    ls_main-transid    = iv_trans_id.
    ls_main-app_id     = iv_app_id.     "'AR'.
    ls_main-lvl        = iv_lvl.
    ls_main-role       = iv_role.
    ls_main-status     = 'F'.
    ls_main-start_date = sy-datum.
    ls_main-agent = sy-uname.


*      MODIFY /inowits/wf_forwd FROM ls_forwd.
*
*      MODIFY /inowits/wf_main FROM ls_main.
**      UPDATE /inowits/wf_main
**      SET lvl       = ls_main-lvl
**         role       = ls_main-role
**         status     = 'F'
**         start_date = sy-datum
**         WHERE transid = iv_trans_id.
*
*      DATA ls_req_h TYPE /inowits/req_h.
*
*      SELECT SINGLE *
*        FROM /inowits/req_h
*        INTO ls_req_h
*        WHERE transid EQ iv_trans_id.
*
*      MOVE 'X' TO ls_req_h-forward.
*
*      MODIFY /inowits/req_h FROM ls_req_h.
*
*      MODIFY /inowits/curr_appr FROM ls_curr_appr.  " Current Approver

  ENDIF.

ENDMETHOD.


  METHOD forward_agent.

***********Added by veera for forward agent on 07.11.2017

    DATA lv_top_id                TYPE              swr_struct-workitemid.

    DATA lt_container             TYPE TABLE OF     swr_cont.
    DATA lt_con_new               TYPE TABLE OF     swr_cont.
    DATA ls_container             TYPE              swr_cont.

    DATA lv_gen_type              TYPE /inowits/wf_gen_type.
    DATA lv_gen_field             TYPE /inowits/wf_gen_field.
    DATA lv_gen_field2            TYPE /inowits/wf_gen_field2.
    DATA lv_app_id                TYPE /inowits/wf_app_id.
    DATA lv_role_fm               TYPE              /inowits/role_id.

    DATA lv_trans_id              TYPE              /inowits/transid.
    DATA lv_appcation_id          TYPE              /inowits/m_trans-app_id.
    DATA lv_level                 TYPE              /inowits/wf_level.

    CLEAR lv_top_id.

    SELECT SINGLE top_wi_id " Top Workitem ID
      FROM swwwihead
      INTO lv_top_id
      WHERE wi_id =  lv_wi_id.

    CALL FUNCTION 'SAP_WAPI_READ_CONTAINER' " Read Container Value
      EXPORTING
        workitem_id      = lv_top_id
      TABLES
        simple_container = lt_container
        message_lines    = lt_lines.


    READ TABLE lt_lines INTO DATA(ls_lines) WITH KEY msg_type = 'E'.

    IF sy-subrc NE 0.

      READ TABLE lt_container INTO ls_container WITH KEY element = text-015.                       "ROLE.
      IF sy-subrc EQ 0.

        MOVE  ls_container-value TO lv_role_fm.

      ENDIF.
      READ TABLE lt_container INTO ls_container WITH KEY element = text-018.                      "APP_ID.
      IF sy-subrc EQ 0.

        MOVE  ls_container-value TO lv_app_id.

      ENDIF.

      MOVE lv_lvl TO lv_level.


      CALL FUNCTION '/INOWITS/M_TRANSID_UPDATE' " FM to Update Transaction Id
        EXPORTING
          iv_trans_id = lv_trans_id
          iv_app_id   = lv_appcation_id
          iv_role_id  = lv_role_fm
          iv_level    = lv_level
          iv_status   = text-046.                    "F - Forward

      IF lv_lvl IS NOT INITIAL.

        ls_container-element = text-016.               "Level.
        MOVE lv_lvl TO ls_container-value.
        APPEND ls_container TO lt_con_new.
        CLEAR ls_container.

      ENDIF.

***      ENDIF.

      ls_container-element = text-013.               "AGENT.

      CONCATENATE text-014 lv_new_agent             "US
      INTO  ls_container-value.

      APPEND ls_container TO lt_con_new.
      CLEAR ls_container.

      CALL FUNCTION 'SAP_WAPI_WRITE_CONTAINER'
        EXPORTING
          workitem_id                  = lv_top_id
          overwrite_tables_simple_cont = text-000         "X
        TABLES
          simple_container             = lt_con_new
          message_lines                = lt_lines.

      READ TABLE lt_lines INTO ls_lines WITH KEY msg_type = 'E'.

      IF sy-subrc NE 0.

        CLEAR lt_lines.

        CALL FUNCTION 'SAP_WAPI_FORWARD_WORKITEM'
          EXPORTING
            workitem_id             = lv_wi_id
            user_id                 = lv_new_agent
            current_user            = lv_old_agent
            check_inbox_restriction = ' '
          TABLES
            message_lines           = lt_lines.

        READ TABLE lt_lines INTO ls_lines WITH KEY msg_type = 'E'.
        IF sy-subrc NE 0.

          WAIT UP TO 2 SECONDS.

          CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
            EXPORTING
              wait = text-000.                             "X.

        ENDIF.

      ENDIF.

    ENDIF.

  ENDMETHOD.


METHOD get_final.

*H**************************************************************************************
*H CLASS NAME       : /INOWITS/CL_WF                                                   *
*H METHOD NAME      : GET_FINAL                                                        *
*H DESCRIPTION      : Check whether Approval is final                                  *
*H AUTHOR           : Sathishkumar A                                                   *
*H CREATE DATE      : Dec 26,2012                                                      *
*H TRANSACTION CODE : SE24                                                             *
*H Package          : /INOWITS/MDM                                                     *
*H Company          : Inowits Technologies                                             *
*H**************************************************************************************
*& CHANGE HISTORY   :                                                                  *
*& CHANGE LOG    DATE          CHANGED BY     CHANGE REQUEST            DESCRIPTION    *
*&                                                                                     *
*&                                                                                     *
*&**************************************************************************************

  TYPES : BEGIN OF ty_level_flow,
            lvl  TYPE /inowits/wf_def-lvl,
  END OF ty_level_flow.

  DATA ls_level_flow            TYPE              ty_level_flow.
  DATA lt_level_flow            TYPE TABLE OF     ty_level_flow.

  DATA lt_swwwihead             TYPE TABLE OF     swwwihead.
  DATA ls_swwwihead             TYPE              swwwihead.

  DATA ls_message               TYPE              swr_messag.
  DATA lt_message               TYPE TABLE OF     swr_messag.

  DATA lt_container             TYPE TABLE OF     swr_cont.
  DATA lt_con_new               TYPE TABLE OF     swr_cont.
  DATA ls_container             TYPE              swr_cont.

  DATA ls_level_def             TYPE              /inowits/wf_def.
  DATA lt_level_def             TYPE TABLE OF     /inowits/wf_def.

  DATA ls_role                  TYPE              /inowits/wf_role.
  DATA lt_role                  TYPE TABLE OF     /inowits/wf_role.

  DATA lv_wi_cd                 TYPE              swwwihead-wi_cd.
  DATA lv_wi_ct                 TYPE              swwwihead-wi_ct.
  DATA lv_no_of_completed       TYPE              i.
  DATA lv_tot_no_of_level       TYPE              i.

  DATA lv_top_id                TYPE              swr_struct-workitemid.
  DATA lv_wf_type               TYPE              /inowits/wf_type.
  DATA lv_role                  TYPE              /inowits/wf_role_name.

  DATA lv_level                 TYPE              /inowits/wf_level.

  DATA lv_workitem_text_appr    TYPE              string.
  DATA lv_workitem_text         TYPE              string.
  DATA lv_last_lvl_type         TYPE              /inowits/wf_def-type_lvl.

  DATA ls_mail_id               TYPE LINE OF      /inowits/m_mail_id_tt.
  DATA lv_user_id               TYPE              bapibname-bapibname.
  DATA lv_mail_id               TYPE              string.

  DATA lv_no_of_seq_appr.
  DATA lv_flag_next_level.

  CONSTANTS c_01                TYPE              string VALUE '01'.

  SELECT SINGLE top_wi_id " Top Work Id
    FROM swwwihead
    INTO lv_top_id
    WHERE wi_id =  iv_workitem_id.

  CALL FUNCTION 'SAP_WAPI_READ_CONTAINER' " FM to Read Container Value
    EXPORTING
      workitem_id      = lv_top_id
    TABLES
      simple_container = lt_container
      message_lines    = et_message.

*   last level
  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = text-016.                       "LEVEL.

  MOVE  ls_container-value TO lv_level.

*   Workflow type
  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = text-019.                      "WF_TYPE.

  MOVE  ls_container-value TO lv_wf_type.

*   Last role no
  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = text-015.                       "ROLE.

  MOVE  ls_container-value TO lv_role.

*   Work item text
  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = text-025.                        "WORKITEM_TEXT_APPR.

  MOVE  ls_container-value TO lv_workitem_text_appr.

*  Level Definition
  LOOP AT lt_container
    INTO ls_container
   WHERE element = text-027.                            "LEVEL_DEFINITION.

    MOVE ls_container-value TO ls_level_def.

    APPEND ls_level_def TO lt_level_def.
    CLEAR ls_level_def.

  ENDLOOP.

*  Approver details -Role
  LOOP AT lt_container
    INTO ls_container
   WHERE element = text-028.                             "ROLE_DETAILS.

    MOVE ls_container-value TO ls_role.

    APPEND ls_role TO lt_role.
    CLEAR ls_role.

  ENDLOOP.

*  Level flow details
  LOOP AT lt_container
    INTO ls_container
   WHERE element = text-026.                             "LEVEL_FLOW.

    MOVE ls_container-value TO ls_level_flow-lvl.

    APPEND ls_level_flow TO lt_level_flow.
    CLEAR ls_level_flow.

  ENDLOOP.


  CLEAR ls_level_def.

  READ TABLE lt_level_def  "Get last level definition details
  INTO ls_level_def
  WITH KEY lvl = lv_level.

  lv_last_lvl_type = ls_level_def-type_lvl.

*  Get work item text
  IF ls_level_def-type_lvl EQ text-007.                  "A.
    MOVE lv_workitem_text_appr TO lv_workitem_text.
  ELSE.
    ev_is_final = space.
    EXIT.
  ENDIF.

  IF lv_wf_type EQ c_01.                                 "01-Sequential

    LOOP AT lt_role
      INTO ls_role
     WHERE lvl EQ lv_level
      AND role LE lv_role  "Finding no of approver in Sequential case
      AND is_appr = text-000.                      "X.

      ADD 1 TO lv_no_of_seq_appr.

    ENDLOOP.

    IF ls_level_def-max_role EQ lv_no_of_seq_appr..

      MOVE text-000 TO lv_flag_next_level.             "X-Do next level process

    ENDIF.

  ELSE.  "02-parallel

    SELECT SINGLE wi_cd wi_ct
      FROM swwwihead
      INTO (lv_wi_cd, lv_wi_ct)
    WHERE wi_id = iv_workitem_id. " Work Item Created date and time

    SELECT *
      FROM swwwihead
      INTO TABLE lt_swwwihead
      WHERE top_wi_id = lv_top_id
      AND wi_text  = lv_workitem_text
      AND wi_cd = lv_wi_cd
      AND wi_ct = lv_wi_ct
      AND wi_type = text-032.                         "W-Dialog Work Item; Represents a Single-Step Task

    LOOP AT lt_swwwihead
      INTO ls_swwwihead
     WHERE wi_stat = text-033.                       "COMPLETED.

      ADD 1 TO lv_no_of_completed.

    ENDLOOP.

    ADD 1 TO lv_no_of_completed.

    IF lv_no_of_completed EQ ls_level_def-min_appr."    if equal means this is the final approver in this level
*                                                       Then complete the further Workitems and do next level process
      MOVE text-000 TO lv_flag_next_level.              "X

    ENDIF.

  ENDIF.

  MOVE space TO ev_is_final .

  IF lv_flag_next_level EQ text-000.                    "X-process the next level

* Check whether current level is final level or not
    DESCRIBE TABLE lt_level_flow LINES lv_tot_no_of_level.

    READ TABLE lt_level_flow
    INTO ls_level_flow
    WITH KEY lvl = lv_level.

    IF sy-subrc EQ 0.

      IF sy-tabix EQ lv_tot_no_of_level.  "if final level means Pass final indicator

        ev_is_final = text-000.                       "X.

*Get mail list for agents and exteran mail id's
        CLEAR  ls_mail_id.

        LOOP AT lt_role INTO ls_role.

          IF ls_role-agent IS NOT INITIAL.            "This is External person or approver with user id

            lv_user_id = ls_role-agent.

            CALL METHOD /inowits/cl_wf=>get_mail_id
              EXPORTING
                iv_user_id = lv_user_id
              IMPORTING
                ev_mail_id = lv_mail_id.

            ls_mail_id = lv_mail_id  .

          ELSEIF ls_role-mail_id IS NOT INITIAL.       "This is External person with mail id
            MOVE ls_role-mail_id  TO ls_mail_id.
          ENDIF.

          IF ls_mail_id IS NOT INITIAL.

            APPEND ls_mail_id TO et_mail_id.
            CLEAR ls_mail_id.

          ENDIF.

        ENDLOOP.

      ENDIF.

    ENDIF.

  ENDIF.

ENDMETHOD.


METHOD get_mail_id.

*H**************************************************************************************
*H CLASS NAME       : /INOWITS/CL_WF                                                   *
*H METHOD NAME      : GET_MAIL_ID                                                      *
*H DESCRIPTION      : Get the mail id based on userid                                  *
*H AUTHOR           : Sathishkumar A                                                   *
*H CREATE DATE      : Dec 26,2012                                                      *
*H TRANSACTION CODE : SE24                                                             *
*H Package          : /INOWITS/MDM                                                     *
*H Company          : Inowits Technologies                                             *
*H**************************************************************************************
*& CHANGE HISTORY   :                                                                  *
*& CHANGE LOG    DATE          CHANGED BY     CHANGE REQUEST            DESCRIPTION    *
*&      1)     8.1.2016        Koushik         --                  Added Line no 57    *
*&                                                                                     *
*&**************************************************************************************

*  DATA lt_return          TYPE TABLE OF   bapiret2.
*
*  DATA ls_smtp            TYPE            bapiadsmtp.
*  DATA lt_smtp            TYPE TABLE OF   bapiadsmtp.

  DATA ls_usr21 TYPE usr21.

  CHECK iv_user_id IS NOT INITIAL.

  CLEAR ev_mail_id.

*** Commented by Reny because of authorization issue with t-code su01

*  CALL FUNCTION 'BAPI_USER_GET_DETAIL'
*    EXPORTING
*      username = iv_user_id
*    TABLES
*      return   = lt_return
*      addsmtp  = lt_smtp.
*
*  CLEAR ls_smtp.
*
*  READ TABLE lt_smtp
*    INTO ls_smtp
*    WITH KEY  std_no = text-000.  "'X'.

  SELECT SINGLE *
    FROM usr21
    INTO  ls_usr21
    WHERE bname EQ iv_user_id.

  IF sy-subrc EQ 0 AND ls_usr21 IS NOT INITIAL.

    SELECT SINGLE smtp_addr
      FROM  adr6
      INTO  ev_mail_id
      WHERE persnumber EQ ls_usr21-persnumber AND
      addrnumber EQ ls_usr21-addrnumber AND
      flgdefault EQ 'X'.  "to send mails for selected one added on 8.1.2016 by Koushik

  ENDIF.
ENDMETHOD.


  METHOD get_sla.

    DATA lv_gen_type      TYPE           /inowits/wf_gen_type.
    DATA lv_top_id        TYPE           swr_struct-workitemid.
    DATA lt_container     TYPE TABLE OF  swr_cont.
    DATA ls_container     TYPE           swr_cont.

    DATA lv_rem_time      TYPE           sy-uzeit.
    DATA lv_esc_time      TYPE           sy-uzeit.

    DATA lt_msg           TYPE /inowits/wf_msg_tt.
    DATA ls_msg           TYPE swr_messag.

    SELECT SINGLE * FROM /inowits/m_trans
                    INTO @DATA(ls_trans)
                    WHERE transid EQ @iv_transid.
    IF sy-subrc EQ 0.

      MOVE ls_trans-top_wi_id TO lv_top_id.

      CALL FUNCTION 'SAP_WAPI_READ_CONTAINER'
        EXPORTING
          workitem_id      = lv_top_id
        TABLES
          simple_container = lt_container
          message_lines    = lt_msg.

      READ TABLE lt_container INTO ls_container
      WITH KEY element = TEXT-020.
      IF sy-subrc EQ 0.
        MOVE  ls_container-value TO lv_gen_type.
      ENDIF.


      SELECT SINGLE * FROM /inowits/mdm_sla
                      INTO @DATA(ls_sla)
                      WHERE app_typ EQ @ls_trans-app_id.
      IF sy-subrc EQ 0.

        MOVE ls_sla-reminder TO lv_rem_time.
        MOVE ls_sla-escalation TO lv_esc_time.

        CALL FUNCTION 'C14B_ADD_TIME'
          EXPORTING
            i_starttime = sy-uzeit
            i_startdate = sy-datum
            i_addtime   = lv_esc_time
          IMPORTING
            e_endtime   = ev_time
            e_enddate   = ev_date.

      ENDIF.
    ENDIF.

    UPDATE /inowits/m_trans SET user_id = 'IT_EXALCA'
                            WHERE transid EQ '2'.

  ENDMETHOD.


  METHOD if_swf_ifs_workitem_exit~event_raised.

  ENDMETHOD.


 METHOD mat_complete.

*H**************************************************************************************
*H CLASS NAME       : /INOWITS/CL_WF                                                   *
*H METHOD NAME      : COMPLETE                                                         *
*H DESCRIPTION      : Completed the Workflow                                           *
*H AUTHOR           : Sathishkumar A                                                   *
*H CREATE DATE      : Dec 26,2012                                                      *
*H TRANSACTION CODE : SE24                                                             *
*H Package          : /INOWITS/MDM                                                     *
*H Company          : Inowits Technologies                                             *
*H**************************************************************************************
*& CHANGE HISTORY   :                                                                  *
*& CHANGE LOG    DATE          CHANGED BY     CHANGE REQUEST            DESCRIPTION    *
*&                                                                                     *
*&                                                                                     *
*&**************************************************************************************

   TYPES : BEGIN OF ty_level_flow,
             lvl TYPE /inowits/wf_def-lvl,
           END OF ty_level_flow.

   DATA ls_level_flow            TYPE              ty_level_flow.
   DATA lt_level_flow            TYPE TABLE OF     ty_level_flow.

   DATA ls_message               TYPE              swr_messag.
   DATA lt_message               TYPE TABLE OF     swr_messag.

   DATA lt_swwwihead             TYPE TABLE OF     swwwihead.
   DATA ls_swwwihead             TYPE              swwwihead.

   DATA lt_container             TYPE TABLE OF     swr_cont.
   DATA lt_con_new               TYPE TABLE OF     swr_cont.
   DATA lt_new_con               TYPE TABLE OF     swr_cont.
   DATA ls_container             TYPE              swr_cont.

   DATA lv_loop_con              TYPE              char20.
   DATA lv_checker               TYPE              char20.

   DATA ls_level_def             TYPE              /inowits/wf_def.
   DATA lt_level_def             TYPE TABLE OF     /inowits/wf_def.

   DATA ls_role                  TYPE              /inowits/wf_role.
   DATA lt_role                  TYPE TABLE OF     /inowits/wf_role.
   DATA lt_role1                 TYPE TABLE OF     /inowits/wf_role.

   DATA ls_wf_temp_cuont         TYPE              /inowits/wf_coun.
   DATA lv_wi_cd                 TYPE              swwwihead-wi_cd.
   DATA lv_wi_ct                 TYPE              swwwihead-wi_ct.
   DATA lv_trans_id              TYPE              /inowits/transid.
**  DATA lv_no_of_completed       TYPE              i.
**  DATA lv_tot_no_of_level       TYPE              i.

   DATA lv_no_of_completed       TYPE              int1.
   DATA lv_tot_no_of_level       TYPE              int1.

   DATA lv_top_id                TYPE              swr_struct-workitemid.
   DATA lv_task                  TYPE              swwwihead-wi_rh_task.
   DATA lv_wf_type               TYPE              /inowits/wf_type.
   DATA lv_role                  TYPE              /inowits/wf_role_name.

   DATA lv_app_id                TYPE              /inowits/wf_app_id.
   DATA lv_gen_type              TYPE              /inowits/wf_gen_type.
   DATA lv_department            TYPE              /inowits/level_text.
   DATA lv_final_dept            TYPE              /inowits/level_text.
   DATA lv_level                 TYPE              /inowits/wf_level.
   DATA lv_new_level             TYPE              /inowits/wf_level.
   DATA lv_pre_level             TYPE              /inowits/wf_level.
   DATA lv_gen_filed             TYPE              /inowits/wf_gen_field.
   DATA lv_gen_filed2            TYPE              /inowits/wf_gen_field2.
   DATA lv_total                 TYPE              char1.
   DATA lv_review                TYPE              char1.

   DATA lv_workitem_text_appr    TYPE              string.
   DATA lv_workitem_text_init    TYPE              string.
   DATA lv_workitem_text_review  TYPE              string.
   DATA lv_workitem_text         TYPE              string.

   DATA lv_last_lvl_type         TYPE              /inowits/wf_def-type_lvl.
   DATA lv_appcation_id          TYPE              /inowits/m_trans-app_id.
   DATA lv_currt_role            TYPE              /inowits/role_id.
   DATA lv_text                  TYPE              string.
   DATA lv_initiated_role        TYPE              /inowits/wf_role_name.
   DATA ls_agent                 TYPE LINE OF      /inowits/m_agent_tt.
   DATA lv_initiator_id          TYPE              swwwihead-wi_aagent.
   DATA ls_mail_id               TYPE LINE OF      /inowits/m_mail_id_tt.
   DATA lv_user_id               TYPE              bapibname-bapibname.
   DATA lv_mail_id               TYPE              string.

   DATA lv_no_of_seq_appr.
   DATA lv_flag_next_level.
   DATA lv_flag_complete_all .

   CONSTANTS c_01                TYPE              string VALUE '01'.
   CONSTANTS c_02                TYPE              string VALUE '02'.
   CONSTANTS c_03                TYPE              string VALUE '03'.
   CONSTANTS c_e                TYPE              c      VALUE 'E'.

   CLEAR lv_top_id.

   SELECT SINGLE top_wi_id
                 wi_rh_task
     FROM swwwihead
     INTO ( lv_top_id , lv_task )
     WHERE wi_id =  iv_workitem_id.

   IF sy-subrc EQ 0.

     IF lv_task EQ 'TS90000112'.
       MOVE 'AC' TO lv_department.
     ELSEIF lv_task EQ 'TS90000113'.
       MOVE 'SC' TO lv_department.
     ELSEIF lv_task EQ 'TS90000114'.
       MOVE 'LG' TO lv_department.
     ELSEIF lv_task EQ 'TS90000115'.
       MOVE 'SL' TO lv_department.
     ELSEIF lv_task EQ 'TS90000116'.
       MOVE 'QA' TO lv_department.
     ELSEIF lv_task EQ 'TS90000117'.
       MOVE 'PR' TO lv_department.
     ENDIF.

     CLEAR lv_initiator_id.

     SELECT SINGLE wi_aagent
       FROM swwwihead
       INTO lv_initiator_id
       WHERE top_wi_id = lv_top_id.

*Mail id
     CALL METHOD /inowits/cl_wf=>get_mail_id
       EXPORTING
         iv_user_id = lv_initiator_id
       IMPORTING
         ev_mail_id = ev_initiator_mail_id.

   ENDIF.

   CALL FUNCTION 'SAP_WAPI_READ_CONTAINER' " Read Container Value
     EXPORTING
       workitem_id      = lv_top_id
     TABLES
       simple_container = lt_container
       message_lines    = et_message.

   CLEAR ls_container.

   READ TABLE lt_container INTO ls_container
   WITH KEY element = TEXT-017.                       "TRANS_ID.

   MOVE  ls_container-value TO lv_trans_id.

*   last level
   CLEAR ls_container.

   READ TABLE lt_container INTO ls_container
   WITH KEY element = TEXT-016.                       "LEVEL.

   MOVE  ls_container-value TO lv_level.

*   Application id
   CLEAR ls_container.

   READ TABLE lt_container INTO ls_container
   WITH KEY element = TEXT-018.                      "APP_ID.

   MOVE  ls_container-value TO lv_app_id.

   CLEAR ls_container.

   READ TABLE lt_container INTO ls_container
   WITH KEY element = 'LV_TOTAL'.                      "LV_TOTAL.

   MOVE  ls_container-value TO lv_total.

*   Workflow type   CLEAR ls_container.

   READ TABLE lt_container INTO ls_container
   WITH KEY element = TEXT-019.                      "WF_TYPE.

   MOVE  ls_container-value TO lv_wf_type.

*  Generic Type
   CLEAR ls_container.

   READ TABLE lt_container INTO ls_container
   WITH KEY element = TEXT-020.                       "GEN_TYPE.

   MOVE  ls_container-value TO lv_gen_type.

*   Generic filed1
   CLEAR ls_container.

   READ TABLE lt_container INTO ls_container
   WITH KEY element = TEXT-021.                       "GEN_FIELD.

   MOVE  ls_container-value TO lv_gen_filed.

*   Generic filed2
   CLEAR ls_container.

   READ TABLE lt_container INTO ls_container
   WITH KEY element = TEXT-022.                       "GEN_FIELD2.

   MOVE  ls_container-value TO lv_gen_filed2.

*   Last role no
   CLEAR ls_container.

   READ TABLE lt_container INTO ls_container
   WITH KEY element = TEXT-015.                       "ROLE.

   MOVE  ls_container-value TO lv_role.
   MOVE  ls_container-value TO lv_currt_role.

*   Work item text
   CLEAR ls_container.

   READ TABLE lt_container INTO ls_container
   WITH KEY element = TEXT-023.                        "WORKITEM_TEXT_INIT.

   MOVE  ls_container-value TO lv_workitem_text_init.

   CLEAR ls_container.

   READ TABLE lt_container INTO ls_container
   WITH KEY element = TEXT-024.                        "WORKITEM_TEXT_REVIEW.

   MOVE  ls_container-value TO lv_workitem_text_review.

   CLEAR ls_container.

   READ TABLE lt_container INTO ls_container
   WITH KEY element = TEXT-025.                        "WORKITEM_TEXT_APPR.

   MOVE  ls_container-value TO lv_workitem_text_appr.

*  Level Definition
   LOOP AT lt_container
     INTO ls_container
   WHERE element = TEXT-027.                            "LEVEL_DEFINITION.

     MOVE ls_container-value TO ls_level_def.

     APPEND ls_level_def TO lt_level_def.
     CLEAR ls_level_def.

   ENDLOOP.

*  Approver details -Role
   LOOP AT lt_container
     INTO ls_container
   WHERE element = TEXT-028.                             "ROLE_DETAILS.

     MOVE ls_container-value TO ls_role.

     APPEND ls_role TO lt_role.
     CLEAR ls_role.

   ENDLOOP.

   IF lt_role IS NOT INITIAL.

     TYPES : BEGIN OF ty_dep_lvl,
               type       TYPE char1,
               lvl        TYPE /inowits/wf_level,
               role       TYPE /inowits/wf_role_name,
               level_text TYPE /inowits/level_text,
             END OF ty_dep_lvl.

     DATA lt_dep_lvl  TYPE TABLE OF ty_dep_lvl.
     DATA lt_checker TYPE TABLE OF ty_dep_lvl.
     DATA lt_makers  TYPE TABLE OF ty_dep_lvl.
     DATA ls_dep_lvl TYPE ty_dep_lvl.
     DATA lv_completed TYPE char1.


     LOOP AT lt_container
       INTO ls_container
     WHERE element = TEXT-026.                             "LEVEL_FLOW.

       MOVE ls_container-value TO ls_level_flow-lvl.

       APPEND ls_level_flow TO lt_level_flow.
       CLEAR ls_level_flow.

     ENDLOOP.

     MOVE lv_level TO lv_new_level.

     CLEAR ls_container.

     IF lv_department IS NOT INITIAL.
       LOOP AT lt_role INTO ls_role WHERE lvl = lv_level
                                      AND level_text+0(2) = lv_department.
         CLEAR ls_container.

         IF ls_role-level_text EQ 'QAC'.
           ls_container-element = 'QA_AGENT'.
         ELSEIF ls_role-level_text EQ 'PRC'.
           ls_container-element = 'PUR_AGENT'.
         ELSEIF ls_role-level_text EQ 'LGC'.
           ls_container-element = 'LGL_AGENT'.
         ELSEIF ls_role-level_text EQ 'COC'.
           ls_container-element = 'COS_AGENT'.
         ELSEIF ls_role-level_text EQ 'ACC'.
           ls_container-element = 'ACT_AGENT'.
         ELSEIF ls_role-level_text EQ 'SLC'.
           ls_container-element = 'SL_AGENT'.
         ELSEIF ls_role-level_text EQ 'SCC'.
           ls_container-element = 'SCM_AGENT'.
         ENDIF.

         IF ls_container-element IS NOT INITIAL.
           CONCATENATE TEXT-014 ls_role-agent        "US
           INTO  ls_container-value.

           APPEND ls_container TO lt_con_new.
           CLEAR ls_container.

         ENDIF.

         CLEAR ls_container.

         IF ls_role-level_text EQ 'QAC' OR ls_role-level_text EQ 'QAM'.
           ls_container-element = 'QA_LOOP_CON'.
         ELSEIF ls_role-level_text EQ 'PRC' OR ls_role-level_text EQ 'PRM'.
           ls_container-element = 'PUR_LOOP_CON'.
         ELSEIF ls_role-level_text EQ 'LGC' OR ls_role-level_text EQ 'LGM'.
           ls_container-element = 'LGL_LOOP_CON'.
         ELSEIF ls_role-level_text EQ 'COC' OR ls_role-level_text EQ 'COM'.
           ls_container-element = 'COS_LOOP_CON'.
         ELSEIF ls_role-level_text EQ 'ACC' OR ls_role-level_text EQ 'ACM'.
           ls_container-element = 'ACC_LOOP_CON'.
         ELSEIF ls_role-level_text EQ 'SLC' OR ls_role-level_text EQ 'SLM'.
           ls_container-element = 'SLS_LOOP_CON'.
         ELSEIF ls_role-level_text EQ 'SCC' OR ls_role-level_text EQ 'SCM'.
           ls_container-element = 'SCM_LOOP_CON'.
         ENDIF.

         IF ls_container-element IS NOT INITIAL.
           MOVE ls_container-element TO lv_loop_con.
         ENDIF.

         CLEAR ls_container.

         IF ls_role-level_text EQ 'QAC'.
           ls_container-element = 'QA_CHECKER'.
         ELSEIF ls_role-level_text EQ 'PRC'.
           ls_container-element = 'PUR_CHECKER'.
         ELSEIF ls_role-level_text EQ 'LGC'.
           ls_container-element = 'LGL_CHECKER'.
         ELSEIF ls_role-level_text EQ 'COC'.
           ls_container-element = 'COS_CHECKER'.
         ELSEIF ls_role-level_text EQ 'ACC'.
           ls_container-element = 'ACC_CHECKER'.
         ELSEIF ls_role-level_text EQ 'SLC'.
           ls_container-element = 'SLS_CHECKER'.
         ELSEIF ls_role-level_text EQ 'SCC'.
           ls_container-element = 'SCM_CHECKER'.
         ENDIF.


         IF ls_container-element IS NOT INITIAL.
           MOVE ls_container-element TO lv_checker.
           MOVE 'X' TO  ls_container-value.
           APPEND ls_container TO lt_con_new.
         ELSE.

           CONCATENATE lv_department 'C' INTO lv_final_dept.
           READ TABLE lt_role INTO ls_role WITH KEY lvl = lv_level
                                                          level_text = lv_final_dept.
           IF sy-subrc NE 0.

             MOVE lv_loop_con TO ls_container-element.
             MOVE 'E' TO  ls_container-value.
             APPEND ls_container TO lt_con_new.
             CLEAR ls_container.

             READ TABLE lt_container INTO ls_container
             WITH KEY element = 'LV_COMPLETED'.
             IF sy-subrc EQ 0.

               MOVE ls_container-value TO lv_completed.
               lv_completed = lv_completed + 1.

               IF lv_completed NE lv_total.
                 MOVE 'LV_COMPLETED' TO ls_container-element.
                 MOVE lv_completed TO ls_container-value.

                 APPEND ls_container TO lt_con_new.
                 CLEAR ls_container.
               ENDIF.

             ENDIF.


           ENDIF.
         ENDIF.

         READ TABLE lt_container INTO ls_container
         WITH KEY element = lv_checker.
         IF sy-subrc EQ 0.
           IF ls_container-value EQ 'X'.

             MOVE lv_loop_con TO ls_container-element.
             MOVE 'E' TO  ls_container-value.
             APPEND ls_container TO lt_con_new.
             CLEAR ls_container.

             READ TABLE lt_container INTO ls_container
             WITH KEY element = 'LV_COMPLETED'.
             IF sy-subrc EQ 0.

               MOVE ls_container-value TO lv_completed.
               lv_completed = lv_completed + 1.

               IF lv_completed NE lv_total.
                 MOVE 'LV_COMPLETED' TO ls_container-element.
                 MOVE lv_completed TO ls_container-value.

                 APPEND ls_container TO lt_con_new.
                 CLEAR ls_container.
               ENDIF.

             ENDIF.

           ELSE.
             MOVE lv_loop_con TO ls_container-element.
             MOVE 'C' TO  ls_container-value.
             APPEND ls_container TO lt_con_new.
             CLEAR ls_container.
           ENDIF.
         ENDIF.
       ENDLOOP.

     ENDIF.
   ENDIF.

   IF lv_department IS  NOT INITIAL.

     IF lv_total EQ lv_completed.

       MOVE 'LV_FORK_CLOSE' TO ls_container-element.
       MOVE 'X' TO ls_container-value.

       APPEND ls_container TO lt_con_new.
       CLEAR ls_container.

       MOVE 'LV_COMPLETED' TO ls_container-element.
       CLEAR ls_container-value.

       APPEND ls_container TO lt_con_new.
       CLEAR ls_container.
     ELSE.

       MOVE 'LV_FORK_CLOSE' TO ls_container-element.
       MOVE ' ' TO ls_container-value.

       APPEND ls_container TO lt_con_new.
       CLEAR ls_container.

     ENDIF.
   ELSE.

   ENDIF.

   "----------------
   "Add by Manjunath.
   READ TABLE lt_container INTO ls_container
  WITH KEY element = 'ACT_'.

   "----------------
*  Level flow details
   lv_appcation_id = lv_app_id.

   CALL FUNCTION '/INOWITS/M_TRANSID_UPDATE'            "Update Tranaction Details
     EXPORTING
       iv_trans_id = lv_trans_id
       iv_app_id   = lv_appcation_id
       iv_role_id  = lv_currt_role
*      iv_type_lvl =
       iv_level    = lv_level
       iv_status   = TEXT-030.                          "C-completed

   IF lv_level EQ TEXT-029.                             "L0 is Workflow Initiated

     MOVE TEXT-000 TO lv_flag_next_level.               "X-Do next level process
     lv_last_lvl_type = TEXT-011.                       "I.

   ELSE.

     CLEAR ls_level_def.

     READ TABLE lt_level_def                            "Get last level definition details
     INTO ls_level_def
     WITH KEY lvl = lv_level.

     lv_last_lvl_type = ls_level_def-type_lvl.

     IF lv_wf_type EQ c_01.                             "01-Sequential

       LOOP AT lt_role INTO ls_role
         WHERE lvl EQ lv_level
           AND role LE lv_role                          "Finding no of approver in Sequential case
           AND is_appr = TEXT-000.                      "X.

         ADD 1 TO lv_no_of_seq_appr.

       ENDLOOP.

       IF ls_level_def-max_role EQ lv_no_of_seq_appr.

         MOVE TEXT-000 TO lv_flag_next_level.          "X-Do next level process

       ELSE.

         UPDATE /inowits/m_trans
         SET status = c_02                              "02-Inprogress
         WHERE transid = lv_trans_id.

*   Getting next role( approver id )
         SORT lt_role ASCENDING BY lvl role.

         LOOP AT lt_role
           INTO ls_role
           WHERE role GT lv_role
             AND lvl EQ lv_level
             AND is_appr = TEXT-000.                     "X.

           lv_role = ls_role-role.
           EXIT.

         ENDLOOP.

*  Assigning Next role
         ls_container-value   = lv_role.
         ls_container-element = TEXT-015.                "ROLE.

         APPEND ls_container TO lt_con_new.
         CLEAR ls_container.

*  Next approver
         CLEAR ls_role.

         READ TABLE lt_role
         INTO ls_role
         WITH KEY role = lv_role
                   lvl = lv_level.

         IF sy-subrc EQ 0.

           CONCATENATE TEXT-014 ls_role-agent            "US
           INTO  ls_container-value.

           ls_container-element = TEXT-013.              "AGENT.

           APPEND ls_container TO lt_con_new.
           CLEAR ls_container.

         ENDIF.

*   Loop Condition value
         ls_container-value   =  TEXT-030.               "C-Continue
         ls_container-element = TEXT-031.                "LOOP_CON.

         APPEND ls_container TO lt_con_new.
         CLEAR ls_container.

       ENDIF.

     ELSE.  "02-parallel

*  Get work item text
       IF ls_level_def-type_lvl EQ TEXT-011.             "I- Initiator
         MOVE lv_workitem_text_init TO lv_workitem_text.
       ELSEIF ls_level_def-type_lvl EQ TEXT-006.         "R- Reviewer
         MOVE lv_workitem_text_review TO lv_workitem_text.
       ELSEIF ls_level_def-type_lvl EQ TEXT-007.         "A-Approver
         MOVE lv_workitem_text_appr TO lv_workitem_text.
       ENDIF.

       "  ..............checking 2 out of 3 approving conditions for wach level..........................
***
***      SELECT SINGLE wi_cd wi_ct  "Getting current level(I/R/A) task list
***        FROM swwwihead
***        INTO (lv_wi_cd, lv_wi_ct)
***      WHERE wi_id = iv_workitem_id.
***
***      SELECT *
***        FROM swwwihead
***        INTO TABLE lt_swwwihead
***        WHERE top_wi_id = lv_top_id
***        AND wi_text  = lv_workitem_text
***        AND wi_cd = lv_wi_cd
***        AND wi_ct = lv_wi_ct
***        AND wi_type = text-032.                         "W-Dialog Work Item; Represents a Single-Step Task

***      LOOP AT lt_swwwihead
***        INTO ls_swwwihead
***        WHERE wi_stat = text-033.                       "COMPLETED.
***
***        ADD 1 TO lv_no_of_completed.
***
***      ENDLOOP.
***
***      ADD 1 TO lv_no_of_completed.


       "'' Edited by sebin  15/07/2014

       CLEAR ls_wf_temp_cuont.

       SELECT SINGLE * "completed
         FROM /inowits/wf_coun
         INTO ls_wf_temp_cuont  "lv_no_of_completed
        WHERE transid    EQ lv_trans_id   AND
              app_id     EQ lv_app_id     AND
              gen_type   EQ lv_gen_type   AND
              gen_field  EQ lv_gen_filed  AND
              gen_field2 EQ lv_gen_filed2 AND
              lvl        EQ lv_level.

       IF sy-subrc NE 0.                              " If no records exists, adding record to the table (First time)

       ENDIF.

       ADD 1 TO ls_wf_temp_cuont-completed.             " counting the currently processing agent too

       MOVE ls_wf_temp_cuont-completed TO lv_no_of_completed.

       "................code ends here....................................................................

       IF lv_no_of_completed EQ ls_level_def-min_appr."    if equal means this is the final approver in this level
*                                                       Then complete the further Workitems and do next level process
         MOVE TEXT-000 TO lv_flag_next_level.             "X
         MOVE TEXT-000 TO lv_flag_complete_all.

       ELSE.

         UPDATE /inowits/m_trans
         SET status = c_02                               "02-Inprogress
         WHERE transid = lv_trans_id.

       ENDIF.

     ENDIF.

     MOVE lv_level        TO ls_wf_temp_cuont-lvl.

   ENDIF.

   IF lv_flag_next_level EQ TEXT-000.                    "If X-process the next level

* Check whether current level is final level or not
     DESCRIBE TABLE lt_level_flow LINES lv_tot_no_of_level.

     READ TABLE lt_level_flow
     INTO ls_level_flow
     WITH KEY lvl = lv_level.

     IF sy-subrc EQ 0.
       "Normal process
     ELSE.
       CLEAR sy-tabix. "Workflow initiated agent submitted agein
     ENDIF.

     IF sy-tabix NE lv_tot_no_of_level.  "if final level(Approver) means just complete the workitem

* Get next level detials
       ADD 1 TO sy-tabix.

       READ TABLE lt_level_flow
       INTO ls_level_flow
       INDEX sy-tabix.

       MOVE ls_level_flow-lvl TO lv_level.

       CLEAR lt_role1.
       APPEND LINES OF lt_role TO lt_role1.
       DELETE lt_role1 WHERE lvl NE lv_level.
       SORT lt_role1 ASCENDING BY dept.
       DELETE ADJACENT DUPLICATES FROM lt_role1 COMPARING level_text.
       DESCRIBE TABLE lt_role1 LINES DATA(lv_role_count).
       IF lv_role_count EQ 1.
         lv_review = 'S'.
       ELSE.
         lv_review = 'M'.
       ENDIF.

       CLEAR ls_level_def.

       READ TABLE lt_level_def
       INTO ls_level_def
       WITH KEY lvl = lv_level.

       IF sy-subrc EQ 0.

         IF ls_level_def-type_lvl NE lv_last_lvl_type.

           ls_container-value =  TEXT-001.                   "E-EXIT
           ev_is_next_lvl = TEXT-000."'X'.

         ELSE.
           ls_container-value =  TEXT-030.                   "C-Continue
         ENDIF.

         ls_container-element = TEXT-031.                    "LOOP_CON.

         APPEND ls_container TO lt_con_new.
         CLEAR ls_container.



         IF ls_level_def-type EQ c_01.                       "01-Sequential

           SORT lt_role ASCENDING BY lvl role.

           CLEAR ls_role.

           READ TABLE lt_role
           INTO ls_role
           WITH KEY lvl = lv_level
                is_appr = TEXT-000.                           "X.

           IF sy-subrc EQ 0.

             IF lv_review EQ 'S'.
               ls_container-element = TEXT-013.                 "AGENT.

               CONCATENATE TEXT-014 ls_role-agent               "US
               INTO  ls_container-value.

               APPEND ls_container TO lt_con_new.
               CLEAR ls_container.

               ls_container-element = TEXT-015.                "ROLE.
               ls_container-value   = ls_role-role.            "Current agent

               APPEND ls_container TO lt_con_new.
               CLEAR ls_container.

             ENDIF.

           ENDIF.

         ELSE.  "Parallel

           IF lv_review EQ 'S'.
             LOOP AT lt_role INTO ls_role
                             WHERE lvl = lv_level
                             AND is_appr = TEXT-000.          "X.

               ls_container-element = TEXT-013.               "AGENT.

               CONCATENATE TEXT-014 ls_role-agent             "US
               INTO  ls_container-value.

               APPEND ls_container TO lt_con_new.
               CLEAR ls_container.

             ENDLOOP.
           ENDIF.
         ENDIF.

       ENDIF.

*   Workflow type
       ls_container-value   =  ls_level_def-type.
       ls_container-element = TEXT-019.                  "WF_TYPE.   "( Sequential or Parallel )

       APPEND ls_container TO lt_con_new.
       CLEAR ls_container.

*   Current level

       ls_container-element = TEXT-016.                  "LEVEL.
       ls_container-value   =  lv_level.

       APPEND ls_container TO lt_con_new.
       CLEAR ls_container.

     ELSE. "final approval

       UPDATE /inowits/m_trans
        SET status    = c_03                             "03-Completed
        WHERE transid = lv_trans_id.

       ls_container-value   =  TEXT-001.                 "E.
       ls_container-element = TEXT-031.                  "LOOP_CON.

       APPEND ls_container TO lt_con_new.
       CLEAR ls_container.

     ENDIF.

   ENDIF.

* Work flow initiated details
   ls_container-value   =  lv_initiated_role.
   ls_container-element = TEXT-034.                      "LV_INITIATED_ROLE.

   APPEND ls_container TO lt_con_new.
   CLEAR ls_container.

   ls_container-value   =  space.
   ls_container-element = TEXT-035.                       "LV_APPR_SKIP.

   APPEND ls_container TO lt_con_new.
   CLEAR ls_container.

* Condition for Return to Reviewer
   ls_container-value   =  space.
   ls_container-element = TEXT-036.                        "LV_GOTO_REVIEWER.

   APPEND ls_container TO lt_con_new.
   CLEAR ls_container.

   ls_container-value   =  space.
   ls_container-element = TEXT-037.                        "LV_GOTO_INIT.

   APPEND ls_container TO lt_con_new.
   CLEAR ls_container.

*   Work item text
   ls_container-element = TEXT-023.                         "WORKITEM_TEXT_INIT.
   ls_container-value   =  iv_workitem_text.

   APPEND ls_container TO lt_con_new.
   CLEAR ls_container.

   ls_container-element = TEXT-024.                        "WORKITEM_TEXT_REVIEW.
   ls_container-value   =  iv_workitem_text.

   APPEND ls_container TO lt_con_new.
   CLEAR ls_container.

   ls_container-element = TEXT-025.                        "WORKITEM_TEXT_APPR.
   ls_container-value   =  iv_workitem_text.

   APPEND ls_container TO lt_con_new.
   CLEAR ls_container.

   "Testing Please delete this comment section
   ls_container-element = 'Remind_Mailid'.               "WORKITEM_TEXT_APPR
   ls_container-value   =  'Reminding@gmail.com'.

   APPEND ls_container TO lt_container.
   CLEAR ls_container.
   "Delete up to here


* Next level Approval agent details
   LOOP AT lt_con_new INTO ls_container
                        WHERE element = TEXT-013.          "AGENT.

     CLEAR ls_agent.

     SPLIT ls_container-value AT TEXT-014                  "US
     INTO lv_text ls_agent.

     APPEND ls_agent TO et_agent.

*Get mail id's
     lv_user_id = ls_agent.

     CALL METHOD /inowits/cl_wf=>get_mail_id
       EXPORTING
         iv_user_id = lv_user_id
       IMPORTING
         ev_mail_id = lv_mail_id.

     ls_mail_id = lv_mail_id  .

     APPEND ls_mail_id TO et_mail_id.
     CLEAR ls_mail_id.

   ENDLOOP.


*Get External person mail id's
   LOOP AT  lt_role INTO ls_role
                    WHERE lvl = lv_level
                    AND is_appr NE TEXT-000.

     IF ls_role-agent IS NOT INITIAL. "This is External person or approver with user id

       lv_user_id = ls_role-agent.

       CALL METHOD /inowits/cl_wf=>get_mail_id
         EXPORTING
           iv_user_id = lv_user_id
         IMPORTING
           ev_mail_id = lv_mail_id.

       ls_mail_id = lv_mail_id  .

     ELSEIF ls_role-mail_id IS NOT INITIAL. "This is External person with mail id
       MOVE ls_role-mail_id  TO ls_mail_id.
     ENDIF.

     IF ls_mail_id IS NOT INITIAL.

       APPEND ls_mail_id TO et_mail_id.
       CLEAR ls_mail_id.

     ENDIF.

   ENDLOOP.

*  DELETE lt_level_flow
*    WHERE lvl GT lv_level.
*
*  SORT lt_level_flow DESCENDING BY lvl.
*
*  CLEAR ls_level_flow.
*
*  READ TABLE lt_level_flow
*    INTO ls_level_flow
*    INDEX 1.
*
*  MOVE ls_level_flow-lvl TO lv_level.
*
**  Get previous External person mail id's
*  LOOP AT  lt_role INTO ls_role
*                   WHERE lvl = lv_level
*                   AND is_appr NE text-000.              "X.
*
*    IF ls_role-agent IS NOT INITIAL. "This is External person or approver with user id
*
*      lv_user_id = ls_role-agent.
*
*      CALL METHOD /inowits/cl_wf=>get_mail_id
*        EXPORTING
*          iv_user_id = lv_user_id
*        IMPORTING
*          ev_mail_id = lv_mail_id.
*
*      ls_mail_id = lv_mail_id  .
*
*    ELSEIF ls_role-mail_id IS NOT INITIAL. "This is External person with mail id
*      MOVE ls_role-mail_id  TO ls_mail_id.
*    ENDIF.
*
*    IF ls_mail_id IS NOT INITIAL.
*
*      APPEND ls_mail_id TO et_mail_id.
*      CLEAR ls_mail_id.
*
*    ENDIF.
*
*  ENDLOOP.

   IF lv_completed IS INITIAL.
     MOVE '0' TO lv_completed.
   ENDIF.
   IF lv_total IS INITIAL.
     MOVE '0' TO lv_total.
   ENDIF.

   IF lv_total EQ lv_completed.

     ls_container-element = 'LV_QUALITY'.
     CLEAR ls_container-value.

     APPEND ls_container TO lt_new_con.
     CLEAR ls_container.

     ls_container-element = 'LV_LEGAL'.
     CLEAR ls_container-value.

     APPEND ls_container TO lt_new_con.
     CLEAR ls_container.

     ls_container-element = 'LV_PURCHASE'.
     CLEAR ls_container-value.

     APPEND ls_container TO lt_new_con.
     CLEAR ls_container.

     ls_container-element = 'LV_COSTING'.
     CLEAR ls_container-value.

     APPEND ls_container TO lt_new_con.
     CLEAR ls_container.

     ls_container-element = 'LV_ACCOUNTING'.
     CLEAR ls_container-value.

     APPEND ls_container TO lt_new_con.
     CLEAR ls_container.

     ls_container-element = 'LV_SALES'.
     CLEAR ls_container-value.

     APPEND ls_container TO lt_new_con.
     CLEAR ls_container.

     ls_container-element = 'LV_SCM'.
     CLEAR ls_container-value.

     APPEND ls_container TO lt_new_con.
     CLEAR ls_container.


     SORT lt_new_con.
     DELETE ADJACENT DUPLICATES FROM lt_new_con COMPARING element value.
     DELETE lt_con_new WHERE element IS INITIAL.

     CALL FUNCTION 'SAP_WAPI_WRITE_CONTAINER'
       EXPORTING
         workitem_id                  = lv_top_id
         overwrite_tables_simple_cont = TEXT-000         "X
       TABLES
         simple_container             = lt_new_con
         message_lines                = et_message.

     WAIT UP TO 2 SECONDS.

     CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
       EXPORTING
         wait = TEXT-000.                             "X.

     CLEAR lv_role_count.
     APPEND LINES OF lt_role TO lt_role1.
     DELETE lt_role1 WHERE lvl NE lv_level.
     SORT lt_role1 ASCENDING BY dept.
     DELETE ADJACENT DUPLICATES FROM lt_role1 COMPARING level_text.
     DESCRIBE TABLE lt_role1 LINES lv_role_count.
     IF lv_role_count EQ 1.
       MOVE 'S' TO lv_review.

       CLEAR ls_container.
       MOVE 'SINGLE_REVIEW' TO ls_container-element.
       MOVE 'X' TO  ls_container-value.

       APPEND ls_container TO lt_con_new.
       CLEAR ls_container.

       CLEAR ls_container.
       MOVE 'MULTI_REVIEW' TO ls_container-element.
       MOVE ' ' TO  ls_container-value.

       APPEND ls_container TO lt_con_new.
       CLEAR ls_container.

     ELSE.
       MOVE 'M' TO lv_review.
       CLEAR ls_container.
       MOVE 'MULTI_REVIEW' TO ls_container-element.
       MOVE 'X' TO  ls_container-value.

       APPEND ls_container TO lt_con_new.
       CLEAR ls_container.

       CLEAR ls_container.
       MOVE 'SINGLE_REVIEW' TO ls_container-element.
       MOVE ' ' TO  ls_container-value.

       APPEND ls_container TO lt_con_new.
       CLEAR ls_container.

     ENDIF.
     IF lv_review EQ 'M'.

       LOOP AT lt_role INTO ls_role WHERE lvl =  lv_level.

         IF ls_role-level_text+2(1) EQ 'M'.   " Maker
           MOVE 'M' TO ls_dep_lvl-type.
         ELSEIF ls_role-level_text+2(1) EQ 'C'.   " Checker
           MOVE 'C' TO ls_dep_lvl-type.
**        ELSE.
**
**          ls_container-element = 'OTHER_DEPT'.
**          MOVE 'X' TO  ls_container-value.
**
**          APPEND ls_container TO lt_container.
**          CLEAR ls_container.

         ENDIF.

         MOVE ls_role-level_text TO ls_dep_lvl-level_text.
         MOVE ls_role-lvl TO ls_dep_lvl-lvl.
         MOVE ls_role-role TO ls_dep_lvl-role.
         IF ls_role-level_text EQ 'QAM'.
           ls_container-element = 'QA_AGENT'.
         ELSEIF ls_role-level_text EQ 'PRM'.
           ls_container-element = 'PUR_AGENT'.
         ELSEIF ls_role-level_text EQ 'LGM'.
           ls_container-element = 'LGL_AGENT'.
         ELSEIF ls_role-level_text EQ 'COM'.
           ls_container-element = 'COS_AGENT'.
         ELSEIF ls_role-level_text EQ 'ACM'.
           ls_container-element = 'ACT_AGENT'.
         ELSEIF ls_role-level_text EQ 'SLM'.
           ls_container-element = 'SL_AGENT'.
         ELSEIF ls_role-level_text EQ 'SCM'.
           ls_container-element = 'SCM_AGENT'.
         ENDIF.

         IF ls_container-element IS NOT INITIAL.
           CONCATENATE TEXT-014 ls_role-agent        "US
           INTO  ls_container-value.

           APPEND ls_container TO lt_con_new.
           CLEAR ls_container.
         ENDIF.

         IF ls_role-level_text EQ 'QAM'.
           ls_container-element = 'LV_QUALITY'.
         ELSEIF ls_role-level_text EQ 'PRM'.
           ls_container-element = 'LV_PURCHASE'.
         ELSEIF ls_role-level_text EQ 'LGM'.
           ls_container-element = 'LV_LEGAL'.
         ELSEIF ls_role-level_text EQ 'COM'.
           ls_container-element = 'LV_COSTING'.
         ELSEIF ls_role-level_text EQ 'ACM'.
           ls_container-element = 'LV_ACCOUNTING'.
         ELSEIF ls_role-level_text EQ 'SLM'.
           ls_container-element = 'LV_SALES'.
         ELSEIF ls_role-level_text EQ 'SCM'.
           ls_container-element = 'LV_SCM'.
         ENDIF.
         IF ls_container-element IS NOT INITIAL.

           MOVE 'X' TO  ls_container-value.

           APPEND ls_container TO lt_con_new.
           CLEAR ls_container.

         ENDIF.

         APPEND ls_dep_lvl TO lt_dep_lvl.
         CLEAR ls_dep_lvl.

       ENDLOOP.

       APPEND LINES OF lt_dep_lvl TO lt_makers.
       DELETE ADJACENT DUPLICATES FROM lt_makers COMPARING level_text.
       DELETE lt_makers WHERE type NE 'M'.

       DESCRIBE TABLE lt_makers LINES DATA(lv_lines).
       MOVE lv_lines TO lv_total.
       CONDENSE lv_total.

       MOVE 'LV_TOTAL' TO ls_container-element.
       MOVE lv_total TO ls_container-value.

       APPEND ls_container TO lt_con_new.
       CLEAR ls_container.

     ENDIF.

   ENDIF.
   SORT lt_con_new.
   DELETE ADJACENT DUPLICATES FROM lt_con_new COMPARING element value.
   DELETE lt_con_new WHERE element IS INITIAL.

   "------------
   "Add by Manjunath.

   LOOP AT lt_con_new INTO ls_container
                     WHERE element = 'ACT_AGENT'.          "AGENT.
     CLEAR ls_agent.
     SPLIT ls_container-value AT TEXT-014                  "US
     INTO lv_text ls_agent.
     APPEND ls_agent TO et_agent.
*Get mail id's
     lv_user_id = ls_agent.
     CALL METHOD /inowits/cl_wf=>get_mail_id
       EXPORTING
         iv_user_id = lv_user_id
       IMPORTING
         ev_mail_id = lv_mail_id.
     ls_mail_id = lv_mail_id  .
     APPEND ls_mail_id TO et_mail_id.
     CLEAR ls_mail_id.

   ENDLOOP.

   LOOP AT lt_con_new INTO ls_container
                     WHERE element = 'SL_AGENT'.          "AGENT.
     CLEAR ls_agent.
     SPLIT ls_container-value AT TEXT-014                  "US
     INTO lv_text ls_agent.
     APPEND ls_agent TO et_agent.
*Get mail id's
     lv_user_id = ls_agent.
     CALL METHOD /inowits/cl_wf=>get_mail_id
       EXPORTING
         iv_user_id = lv_user_id
       IMPORTING
         ev_mail_id = lv_mail_id.
     ls_mail_id = lv_mail_id  .
     APPEND ls_mail_id TO et_mail_id.
     CLEAR ls_mail_id.

   ENDLOOP.

   LOOP AT lt_con_new INTO ls_container
                     WHERE element = 'ACC_AGENT'.          "AGENT.
     CLEAR ls_agent.
     SPLIT ls_container-value AT TEXT-014                  "US
     INTO lv_text ls_agent.
     APPEND ls_agent TO et_agent.
*Get mail id's
     lv_user_id = ls_agent.
     CALL METHOD /inowits/cl_wf=>get_mail_id
       EXPORTING
         iv_user_id = lv_user_id
       IMPORTING
         ev_mail_id = lv_mail_id.
     ls_mail_id = lv_mail_id  .
     APPEND ls_mail_id TO et_mail_id.
     CLEAR ls_mail_id.

   ENDLOOP.

   LOOP AT lt_con_new INTO ls_container
                     WHERE element = 'SLS_AGENT'.          "AGENT.
     CLEAR ls_agent.
     SPLIT ls_container-value AT TEXT-014                  "US
     INTO lv_text ls_agent.
     APPEND ls_agent TO et_agent.
*Get mail id's
     lv_user_id = ls_agent.
     CALL METHOD /inowits/cl_wf=>get_mail_id
       EXPORTING
         iv_user_id = lv_user_id
       IMPORTING
         ev_mail_id = lv_mail_id.
     ls_mail_id = lv_mail_id  .
     APPEND ls_mail_id TO et_mail_id.
     CLEAR ls_mail_id.

   ENDLOOP.

   LOOP AT lt_con_new INTO ls_container
                     WHERE element = 'SCM_AGENT'.          "AGENT.
     CLEAR ls_agent.
     SPLIT ls_container-value AT TEXT-014                  "US
     INTO lv_text ls_agent.
     APPEND ls_agent TO et_agent.
*Get mail id's
     lv_user_id = ls_agent.
     CALL METHOD /inowits/cl_wf=>get_mail_id
       EXPORTING
         iv_user_id = lv_user_id
       IMPORTING
         ev_mail_id = lv_mail_id.
     ls_mail_id = lv_mail_id  .
     APPEND ls_mail_id TO et_mail_id.
     CLEAR ls_mail_id.

   ENDLOOP.

   LOOP AT lt_con_new INTO ls_container
                     WHERE element = 'LGL_AGENT'.          "AGENT.
     CLEAR ls_agent.
     SPLIT ls_container-value AT TEXT-014                  "US
     INTO lv_text ls_agent.
     APPEND ls_agent TO et_agent.
*Get mail id's
     lv_user_id = ls_agent.
     CALL METHOD /inowits/cl_wf=>get_mail_id
       EXPORTING
         iv_user_id = lv_user_id
       IMPORTING
         ev_mail_id = lv_mail_id.
     ls_mail_id = lv_mail_id  .
     APPEND ls_mail_id TO et_mail_id.
     CLEAR ls_mail_id.

   ENDLOOP.

   LOOP AT lt_con_new INTO ls_container
                     WHERE element = 'QA_AGENT'.          "AGENT.
     CLEAR ls_agent.
     SPLIT ls_container-value AT TEXT-014                  "US
     INTO lv_text ls_agent.
     APPEND ls_agent TO et_agent.
*Get mail id's
     lv_user_id = ls_agent.
     CALL METHOD /inowits/cl_wf=>get_mail_id
       EXPORTING
         iv_user_id = lv_user_id
       IMPORTING
         ev_mail_id = lv_mail_id.
     ls_mail_id = lv_mail_id  .
     APPEND ls_mail_id TO et_mail_id.
     CLEAR ls_mail_id.

   ENDLOOP.

   LOOP AT lt_con_new INTO ls_container
                     WHERE element = 'PUR_AGENT'.          "AGENT.
     CLEAR ls_agent.
     SPLIT ls_container-value AT TEXT-014                  "US
     INTO lv_text ls_agent.
     APPEND ls_agent TO et_agent.
*Get mail id's
     lv_user_id = ls_agent.
     CALL METHOD /inowits/cl_wf=>get_mail_id
       EXPORTING
         iv_user_id = lv_user_id
       IMPORTING
         ev_mail_id = lv_mail_id.
     ls_mail_id = lv_mail_id  .
     APPEND ls_mail_id TO et_mail_id.
     CLEAR ls_mail_id.

   ENDLOOP.
   "------------

   CALL FUNCTION 'SAP_WAPI_WRITE_CONTAINER'
     EXPORTING
       workitem_id                  = lv_top_id
       overwrite_tables_simple_cont = TEXT-000         "X
     TABLES
       simple_container             = lt_con_new
       message_lines                = et_message.

   READ TABLE et_message
   INTO ls_message
   WITH KEY msg_type = TEXT-001.                       "E- Error Check

   IF sy-subrc NE 0.

     WAIT UP TO 2 SECONDS.

     CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
       EXPORTING
         wait = TEXT-000.                             "X.

     CALL FUNCTION 'SAP_WAPI_WORKITEM_COMPLETE'
       EXPORTING
         workitem_id   = iv_workitem_id
       TABLES
         message_lines = et_message.

     " Added by sebin 15/07/2014..............................

     IF et_message IS NOT INITIAL.

       READ TABLE et_message
       TRANSPORTING NO FIELDS
       WITH KEY msg_type = c_e.

       IF sy-subrc NE 0.

         IF lv_wf_type EQ c_01.                             "01-Sequential

           ADD 1 TO ls_wf_temp_cuont-completed.             " counting the currently processing agent too

         ENDIF.

         MOVE lv_trans_id     TO ls_wf_temp_cuont-transid.
         MOVE lv_app_id       TO ls_wf_temp_cuont-app_id.
         MOVE lv_gen_type     TO ls_wf_temp_cuont-gen_type.
         MOVE lv_gen_filed    TO ls_wf_temp_cuont-gen_field.
         MOVE lv_gen_filed2   TO ls_wf_temp_cuont-gen_field2.

         MODIFY /inowits/wf_coun FROM ls_wf_temp_cuont.            " Updating completed agents counts

       ENDIF.

     ENDIF.

     "" code ends here 15/07/2014..............................


     READ TABLE et_message
     INTO ls_message
     WITH KEY msg_type = TEXT-001.                 "E-Error Check

     IF sy-subrc NE 0.

       SELECT *
         FROM swwwihead
         INTO TABLE lt_swwwihead
         WHERE top_wi_id EQ lv_top_id
           AND wi_id     NE iv_workitem_id
           AND wi_rh_task EQ lv_task
           AND wi_type   EQ text-032                         "W-Dialog Work Item; Represents a Single-Step Task
           AND ( wi_stat EQ text-038                         " READY
            OR   wi_stat EQ text-040                         " STARTED - In process
            OR   wi_stat EQ text-041 ).                      " WAITING

       IF sy-subrc EQ 0.
         SELECT * FROM swwuserwi
                    INTO TABLE @DATA(lt_user)
                    FOR ALL ENTRIES IN @lt_swwwihead
                    WHERE wi_id = @lt_swwwihead-wi_id.

         DATA lv_agent TYPE syuname.

         LOOP AT lt_swwwihead INTO ls_swwwihead.

           READ TABLE lt_user INTO DATA(ls_user) WITH KEY wi_id = ls_swwwihead-wi_id.
           IF sy-subrc EQ 0.
             lv_agent = ls_user-user_id.
           ENDIF.

           IF lv_agent IS INITIAL.

             lv_agent = sy-uname.

           ENDIF.
           CLEAR lt_message.

           CALL FUNCTION 'SAP_WAPI_WORKITEM_COMPLETE'
             EXPORTING
               workitem_id   = ls_swwwihead-wi_id
               actual_agent  = lv_agent
             TABLES
               message_lines = lt_message.

           CLEAR lv_agent.

         ENDLOOP.

         WAIT UP TO 2 SECONDS.

         CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
           EXPORTING
             wait = TEXT-000.                             "X.

       ENDIF.

     ENDIF.

   ENDIF.

 ENDMETHOD.


METHOD mat_start.


*H**************************************************************************************
*H CLASS NAME       : /INOWITS/CL_WF                                                   *
*H METHOD NAME      : START                                                            *
*H DESCRIPTION      : Start the Workflow                                               *
*H AUTHOR           : Sathishkumar A                                                   *
*H CREATE DATE      : Dec 26,2012                                                      *
*H TRANSACTION CODE : SE24                                                             *
*H Package          : /INOWITS/MDM                                                     *
*H Company          : Inowits Technologies                                             *
*H**************************************************************************************
*& CHANGE HISTORY   :                                                                  *
*& CHANGE LOG    DATE          CHANGED BY     CHANGE REQUEST            DESCRIPTION    *
*&                                                                                     *
*&                                                                                     *
*&**************************************************************************************

  DATA ls_message     TYPE              swr_messag.
  DATA lv_task        TYPE              swr_struct-task.

  DATA ls_container   TYPE              swr_cont.
  DATA lt_container   TYPE TABLE OF     swr_cont.

  DATA ls_level_def   TYPE              /inowits/wf_def.
  DATA lt_level_def   TYPE TABLE OF     /inowits/wf_def.

  DATA lv_reviewer_skip  TYPE boolean.
  DATA lv_total          TYPE char10.

  DATA ls_role        TYPE              /inowits/wf_role.
  DATA lt_role        TYPE TABLE OF     /inowits/wf_role.
  DATA lt_role1       TYPE TABLE OF     /inowits/wf_role.
  DATA lv_error_flag.
  DATA lv_curr_level  TYPE              /inowits/wf_level.

  DATA lv_app_id      TYPE              /inowits/m_trans-app_id.
  DATA lv_role_id     TYPE              /inowits/role_id.

  DATA ls_agent       TYPE LINE OF      /inowits/m_agent_tt.
  DATA lv_empty       TYPE              string.
  DATA lv_review      TYPE              char1.

  DATA ls_mail_id     TYPE LINE OF      /inowits/m_mail_id_tt.
  DATA lv_user_id     TYPE              bapibname-bapibname.
  DATA lv_mail_id     TYPE              string.

  DATA lt_pur_agent       TYPE          /inowits/m_agent_tt.
  DATA lt_sls_agent       TYPE          /inowits/m_agent_tt.
  DATA lt_qa_agent        TYPE          /inowits/m_agent_tt.
  DATA lt_acc_agent       TYPE          /inowits/m_agent_tt.
  DATA lt_lgl_agent       TYPE          /inowits/m_agent_tt.
  DATA lt_scm_agent       TYPE          /inowits/m_agent_tt.

  DATA ls_pur_agent       TYPE LINE OF      /inowits/m_agent_tt.
  DATA ls_sls_agent       TYPE LINE OF      /inowits/m_agent_tt.
  DATA ls_qa_agent        TYPE LINE OF      /inowits/m_agent_tt.
  DATA ls_acc_agent       TYPE LINE OF      /inowits/m_agent_tt.
  DATA ls_lgl_agent       TYPE LINE OF      /inowits/m_agent_tt.
  DATA ls_scm_agent       TYPE LINE OF      /inowits/m_agent_tt.


  "Added by Vikram on 3/July/15.
  DATA lt_agent_filter        TYPE TABLE OF     /inowits/wf_role.
  DATA ls_agent_filter        TYPE     /inowits/wf_role.
  "End.

  CONSTANTS c_01      TYPE              string VALUE '01'.

  IF  iv_app_id IS INITIAL.                            "Check for Application Id is initial or not

    MOVE TEXT-001 TO ls_message-msg_type.              "E
    MOVE TEXT-003 TO ls_message-line.                  "Application ID is required

    APPEND ls_message TO et_message.
    CLEAR ls_message.

  ELSE.

*  Translate values to upper case.
    TRANSLATE iv_app_id     TO UPPER CASE.
    TRANSLATE iv_gen_type   TO UPPER CASE.
    TRANSLATE iv_gen_field  TO UPPER CASE.
    TRANSLATE iv_gen_field2 TO UPPER CASE.
    TRANSLATE iv_gen_field3 TO UPPER CASE. "Added By Abinash (10.02.2025)
    TRANSLATE iv_gen_field4 TO UPPER CASE. "Added By Abinash (26.06.2026)

    CLEAR lv_task.

    SELECT SINGLE value
      FROM /inowits/wf_key                            "Key vlaue table
      INTO lv_task
     WHERE app_id    = iv_app_id                      "Application ID
       AND key_name  = text-004                       "WF_ID-Workflow id
       AND active    = text-000.                      "X- Is active

    IF lv_task IS INITIAL.                            "Check for Task is initial

      MOVE TEXT-001 TO ls_message-msg_type.           "E
      MOVE TEXT-002 TO ls_message-line.               "Workflow ID does not exist

      APPEND ls_message TO et_message.
      CLEAR ls_message.

      MOVE TEXT-000 TO lv_error_flag.                 "X-Indicator for Error Flag

    ELSE.

      CONDENSE lv_task NO-GAPS.

    ENDIF.

    SELECT *                                          "All the fields are required
      FROM /inowits/wf_def                            "Level Definition Table
      INTO TABLE lt_level_def
     WHERE app_id      = iv_app_id                    " Application Id
       AND gen_type    = iv_gen_type                  " General Type
       AND gen_field   = iv_gen_field                 " Generic Field1
       AND gen_field2  = iv_gen_field2                " Generic Field2
*       AND gen_field3  = iv_gen_field3                " Generic Field2  "Added By Abinash (10.02.2025)
       AND active      = text-000.                    "X- Is active
*****************************STARTED BY ABINASH (12.02.205)************************************************
    IF lt_level_def IS NOT INITIAL.
      DATA lv_count      TYPE i.
      lv_count = 0.
      LOOP AT lt_level_def INTO DATA(wa_level_def) WHERE gen_field3 = iv_gen_field3.
        lv_count = 1.
        EXIT.
      ENDLOOP.

      IF lv_count > 0.
        DELETE lt_level_def WHERE gen_field3 = ''.
        DELETE lt_level_def WHERE gen_field3 <> iv_gen_field3.
      ELSE.
        DELETE lt_level_def WHERE gen_field3 <> ''.
      ENDIF.
    ENDIF.
*******************************ENDED BY ABINASH (12.02.205)**********************************************
*****************************STARTED BY ABINASH (26.06.2026)************************************************
    IF lt_level_def IS NOT INITIAL AND iv_gen_type = 'PKGN'.
      DATA lv_bcount      TYPE i.
      lv_bcount = 0.
      LOOP AT lt_level_def INTO wa_level_def WHERE gen_field4 = iv_gen_field4.
        lv_bcount = 1.
        EXIT.
      ENDLOOP.

      IF lv_bcount > 0.
        DELETE lt_level_def WHERE gen_field4 = ''.
        DELETE lt_level_def WHERE gen_field4 <> iv_gen_field4.
      ELSE.
        DELETE lt_level_def WHERE gen_field4 <> ''.
      ENDIF.
    ENDIF.
*******************************ENDED BY ABINASH (26.06.2026)**********************************************
*    IF sy-subrc EQ 0.                  "COMETED By Abinash (10.02.2025)
    IF lt_level_def IS NOT INITIAL.     "Added By Abinash (10.02.2025)

      READ TABLE lt_level_def
      TRANSPORTING NO FIELDS
      WITH KEY type_lvl = TEXT-006.                   "R-Reviewer Details

      IF  sy-subrc NE 0 .
        lv_reviewer_skip = 'X'."added by vishali for reviewer skip
      ELSE.
        lv_reviewer_skip = ''.
      ENDIF.

      READ TABLE lt_level_def
      TRANSPORTING NO FIELDS
      WITH KEY type_lvl = TEXT-007.                   "A-Approver Details

      IF  sy-subrc NE 0 .

        MOVE TEXT-001 TO ls_message-msg_type.         "E
        MOVE TEXT-008 TO ls_message-line.             "Please maintain Approver role

        APPEND ls_message TO et_message.
        CLEAR ls_message.

        MOVE TEXT-000 TO lv_error_flag.                "X- Indicator for Error Flag

      ENDIF.

    ELSE.

      MOVE TEXT-001 TO ls_message-msg_type.            "E
      MOVE TEXT-009 TO ls_message-line.                "Please maintain Level definition details

      APPEND ls_message TO et_message.
      CLEAR ls_message.

      MOVE TEXT-000 TO lv_error_flag.                  "X- Indicator for Error Flag

    ENDIF.

    SELECT *                                          "All the fields are required
    FROM /inowits/wf_role                             "Level Role  Assignment
    INTO TABLE lt_role
    WHERE app_id    = iv_app_id
    AND gen_type    = iv_gen_type
    AND gen_field   = iv_gen_field
    AND gen_field2  = iv_gen_field2
*    AND gen_field3  = iv_gen_field3  "Added By Abinash (10.02.2025)
    AND active      = text-000  "X
    AND end_date    GE sy-datum.
**********************************STARTED BY ABINASH (12.02.205)*******************************************
    IF lt_role IS NOT INITIAL.
      lv_count = 0.
      LOOP AT lt_role INTO DATA(wa_role) WHERE gen_field3 = iv_gen_field3.
        lv_count = 1.
        EXIT.
      ENDLOOP.

      IF lv_count > 0.
        DELETE lt_role WHERE gen_field3 = ''.
        DELETE lt_role WHERE gen_field3 <> iv_gen_field3.
      ELSE.
        DELETE lt_role WHERE gen_field3 <> ''.
      ENDIF.
    ENDIF.
**********************************ENDED BY ABINASH (12.02.205)*******************************************
*****************************STARTED BY ABINASH (26.06.2026)************************************************
    IF lt_role IS NOT INITIAL AND iv_gen_type = 'PKGN'.
      lv_bcount = 0.
      LOOP AT lt_role INTO wa_role WHERE gen_field4 = iv_gen_field4.
        lv_bcount = 1.
        EXIT.
      ENDLOOP.

      IF lv_bcount > 0.
        DELETE lt_role WHERE gen_field4 = ''.
        DELETE lt_role WHERE gen_field4 <> iv_gen_field4.
      ELSE.
        DELETE lt_role WHERE gen_field4 <> ''.
      ENDIF.
    ENDIF.
*******************************ENDED BY ABINASH (26.06.2026)**********************************************
*    IF sy-subrc NE 0.       "COMETED By Abinash (10.02.2025)
    IF lt_role IS INITIAL.   "Added By Abinash (10.02.2025)

      MOVE TEXT-001 TO ls_message-msg_type.          "E
      MOVE TEXT-010 TO ls_message-line.              "Please maintain Role Assignment details

      APPEND ls_message TO et_message.
      CLEAR ls_message.

      MOVE TEXT-000 TO lv_error_flag.                "X- Indicator for Error Flag
    ELSE.

      TYPES : BEGIN OF ty_dep_lvl,
                type       TYPE char1,
                lvl        TYPE /inowits/wf_level,
                role       TYPE /inowits/wf_role_name,
                level_text TYPE /inowits/level_text,
              END OF ty_dep_lvl.

      DATA lt_dep_lvl  TYPE TABLE OF ty_dep_lvl.
      DATA lt_makers TYPE TABLE OF ty_dep_lvl.
      DATA ls_dep_lvl TYPE ty_dep_lvl.

      READ TABLE lt_role
      INTO ls_role
      WITH KEY lvl = ls_level_def-lvl
              is_appr = TEXT-000.

      IF lv_reviewer_skip EQ 'X'. " Changed By Jerald
        READ TABLE lt_level_def
                        INTO ls_level_def
                        WITH KEY type_lvl = 'A'.                "A-Approver
      ELSE.
        READ TABLE lt_level_def
             INTO ls_level_def
             WITH KEY type_lvl = TEXT-006.                "R-Reviewer
      ENDIF.

      APPEND LINES OF lt_role TO lt_role1.
      DELETE lt_role1 WHERE lvl NE ls_level_def-lvl.
      SORT lt_role1 ASCENDING BY dept.
      DELETE ADJACENT DUPLICATES FROM lt_role1 COMPARING level_text.
      DESCRIBE TABLE lt_role1 LINES DATA(lv_role_count).
      IF lv_role_count EQ 1.
        MOVE 'S' TO lv_review.

        CLEAR ls_container.
        MOVE 'SINGLE_REVIEW' TO ls_container-element.
        MOVE 'X' TO  ls_container-value.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

      ELSE.
        MOVE 'M' TO lv_review.
        CLEAR ls_container.
        MOVE 'MULTI_REVIEW' TO ls_container-element.
        MOVE 'X' TO  ls_container-value.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

      ENDIF.
      IF lv_review EQ 'M'.

        LOOP AT lt_role INTO ls_role WHERE lvl =  ls_level_def-lvl.

          IF ls_role-level_text+2(1) EQ 'M'.   " Maker
            MOVE 'M' TO ls_dep_lvl-type.
          ELSEIF ls_role-level_text+2(1) EQ 'C'.   " Checker
            MOVE 'C' TO ls_dep_lvl-type.
          ENDIF.

          MOVE ls_role-level_text TO ls_dep_lvl-level_text.
          MOVE ls_role-lvl TO ls_dep_lvl-lvl.
          MOVE ls_role-role TO ls_dep_lvl-role.
          IF ls_role-level_text EQ 'QAM'.
            ls_container-element = 'QA_AGENT'.
          ELSEIF ls_role-level_text EQ 'PRM'.
            ls_container-element = 'PUR_AGENT'.
          ELSEIF ls_role-level_text EQ 'LGM'.
            ls_container-element = 'LGL_AGENT'.
          ELSEIF ls_role-level_text EQ 'COM'.
            ls_container-element = 'COS_AGENT'.
          ELSEIF ls_role-level_text EQ 'ACM'.
            ls_container-element = 'ACT_AGENT'.
          ELSEIF ls_role-level_text EQ 'SLM'.
            ls_container-element = 'SL_AGENT'.
          ELSEIF ls_role-level_text EQ 'SCM'.
            ls_container-element = 'SCM_AGENT'.
          ENDIF.

          IF ls_container-element IS NOT INITIAL.
            CONCATENATE TEXT-014 ls_role-agent        "US
            INTO  ls_container-value.

            APPEND ls_container TO lt_container.
            CLEAR ls_container.
          ENDIF.

          IF ls_role-level_text EQ 'QAM'.
            ls_container-element = 'LV_QUALITY'.
          ELSEIF ls_role-level_text EQ 'PRM'.
            ls_container-element = 'LV_PURCHASE'.
          ELSEIF ls_role-level_text EQ 'LGM'.
            ls_container-element = 'LV_LEGAL'.
          ELSEIF ls_role-level_text EQ 'COM'.
            ls_container-element = 'LV_COSTING'.
          ELSEIF ls_role-level_text EQ 'ACM'.
            ls_container-element = 'LV_ACCOUNTING'.
          ELSEIF ls_role-level_text EQ 'SLM'.
            ls_container-element = 'LV_SALES'.
          ELSEIF ls_role-level_text EQ 'SCM'.
            ls_container-element = 'LV_SCM'.
          ENDIF.
          IF ls_container-element IS NOT INITIAL.

            MOVE 'X' TO  ls_container-value.

            APPEND ls_container TO lt_container.
            CLEAR ls_container.

          ENDIF.

          APPEND ls_dep_lvl TO lt_dep_lvl.
          CLEAR ls_dep_lvl.

        ENDLOOP.
        APPEND LINES OF lt_dep_lvl TO lt_makers.
        DELETE ADJACENT DUPLICATES FROM lt_makers COMPARING level_text.

        DESCRIBE TABLE lt_makers LINES DATA(lv_lines).
        MOVE lv_lines TO lv_total.
        CONDENSE lv_total.

      ENDIF.

    ENDIF.

    IF lv_error_flag NE TEXT-000                     "X
    AND iv_simulate  NE TEXT-000.                    "X- Check for Error flag and simulation indicator

*Mail id
      CALL METHOD /inowits/cl_wf=>get_mail_id
        EXPORTING
          iv_user_id = sy-uname
        IMPORTING
          ev_mail_id = ev_initiator_mail_id.

      SORT lt_level_def ASCENDING BY type_lvl lvl.
      SORT lt_role      ASCENDING BY lvl role.

      CLEAR ls_level_def.

      READ TABLE lt_level_def
      INTO ls_level_def
      WITH KEY type_lvl = TEXT-011.                  "I-Initiatior

      IF sy-subrc EQ 0.
        ls_container-value =  TEXT-000.              "X- Initiator process is required
      ELSE.

        ev_is_next_lvl = TEXT-000.                   "X

        ls_container-value =  space.                 " Initiator process is not required

        ev_is_next_lvl = TEXT-000.                   "X

        ls_container-value =  space.                 " Initiator process is not required

        IF lv_reviewer_skip EQ 'X'. " Changed By Jerald
          READ TABLE lt_level_def
                          INTO ls_level_def
                          WITH KEY type_lvl = 'A'.                "A-Approver
        ELSE.
          READ TABLE lt_level_def
               INTO ls_level_def
               WITH KEY type_lvl = TEXT-006.                "R-Reviewer
        ENDIF.

      ENDIF.

      ls_container-element = TEXT-012.               "LV_INIT

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

      IF ls_level_def-type EQ c_01.                  " '01' for Sequential Process and '02' for Parallel Process

        CLEAR ls_role.

        READ TABLE lt_role
        INTO ls_role
        WITH KEY lvl = ls_level_def-lvl
                is_appr = TEXT-000.                 "X

        IF sy-subrc EQ 0.

          ls_container-element = TEXT-013.          "AGENT

          CONCATENATE TEXT-014 ls_role-agent        "US
          INTO  ls_container-value.

          APPEND ls_container TO lt_container.
          CLEAR ls_container.

          ls_container-element = TEXT-015.           "ROLE
          ls_container-value   = ls_role-role.       "Current agent

          APPEND ls_container TO lt_container.
          CLEAR ls_container.


        ENDIF.

      ELSE."Parallel Process

        LOOP AT lt_role
          INTO ls_role
         WHERE lvl = ls_level_def-lvl
          AND is_appr = TEXT-000.                   "X

          ls_container-element = TEXT-013.          "AGENT

          CONCATENATE TEXT-014 ls_role-agent        "US
          INTO  ls_container-value.

          APPEND ls_container TO lt_container.
          CLEAR ls_container.

        ENDLOOP.

      ENDIF.

*   Current level
      lv_curr_level = ls_level_def-lvl.

      ls_container-element = TEXT-016.              "LEVEL
      ls_container-value   = ls_level_def-lvl.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*  Transaction id
      ls_container-element = TEXT-017.              "TRANS_ID
      ls_container-value   = iv_trans_id.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*   Application id
      ls_container-element = TEXT-018.              "APP_ID
      ls_container-value   = iv_app_id.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*   Workflow type
      ls_container-value   =  ls_level_def-type.
      ls_container-element = TEXT-019.              "WF_TYPE( Sequential or Parallel )

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*  Generic Type
      ls_container-element = TEXT-020.              "GEN_TYPE
      ls_container-value   = ls_level_def-gen_type.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*   Generic filed1
      ls_container-element = TEXT-021.               "GEN_FIELD
      ls_container-value  = ls_level_def-gen_field.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*   Generic Field2
      ls_container-element = TEXT-022.               "GEN_FIELD2
      ls_container-value   = ls_level_def-gen_field2.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.


      ls_container-element = 'LV_TOTAL'.
      ls_container-value  = lv_total.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.


      ls_container-element = 'LV_COMPLETED'.
      ls_container-value  =  ' '.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*   Work item text
      ls_container-element = TEXT-023.               "WORKITEM_TEXT_INIT
      ls_container-value   =  iv_workitem_text.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

      ls_container-element = 'LV_REVIEWER_SKIP'.              "Reviewer Skip
      ls_container-value   = lv_reviewer_skip.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

      ls_container-element = TEXT-024.               "WORKITEM_TEXT_REVIEW
      ls_container-value   =  iv_workitem_text.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

      ls_container-element = TEXT-025.               "WORKITEM_TEXT_APPR
      ls_container-value   =  iv_workitem_text.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

      SORT lt_level_def ASCENDING BY type_lvl lvl.

*   workflow Flow order
      LOOP AT lt_level_def
        INTO ls_level_def
       WHERE type_lvl EQ TEXT-011.                    " I-Initiator Details

        ls_container-element = TEXT-026.              "LEVEL_FLOW
        ls_container-value   =  ls_level_def-lvl.     "Initiator level

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

      ENDLOOP.

      LOOP AT lt_level_def
        INTO ls_level_def
        WHERE type_lvl EQ TEXT-006.                   "R- Reviewer Details

        ls_container-element = TEXT-026.              "LEVEL_FLOW
        ls_container-value   =  ls_level_def-lvl.     "Reviewer level

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

      ENDLOOP.

      LOOP AT lt_level_def
        INTO ls_level_def
        WHERE type_lvl EQ TEXT-007.                    "A- Approver Details

        ls_container-element = TEXT-026.               "LEVEL_FLOW
        ls_container-value   =  ls_level_def-lvl.      "Approver level

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

      ENDLOOP.

*  Level Definition
      LOOP AT lt_level_def INTO ls_level_def.

        ls_container-element = TEXT-027.              "LEVEL_DEFINITION
        ls_container-value   = ls_level_def.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

      ENDLOOP.

*  Approver details
      LOOP AT lt_role
        INTO   ls_role.

        ls_container-element = TEXT-028.              "ROLE_DETAILS
        ls_container-value   = ls_role.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

      ENDLOOP.

*Approval agent details
      LOOP AT lt_container
        INTO ls_container
       WHERE element = TEXT-013.                     "AGENT

        CLEAR ls_agent.

        SPLIT ls_container-value AT TEXT-014         "US
        INTO lv_empty ls_agent.

        APPEND ls_agent TO et_agent.

*Get mail id's
        lv_user_id = ls_agent.

        CALL METHOD /inowits/cl_wf=>get_mail_id
          EXPORTING
            iv_user_id = lv_user_id
          IMPORTING
            ev_mail_id = lv_mail_id.

        ls_mail_id = lv_mail_id  .

        APPEND ls_mail_id TO et_mail_id.
        CLEAR ls_mail_id.

      ENDLOOP.

*Get External person mail id's
      LOOP AT  lt_role INTO ls_role
                       WHERE lvl = lv_curr_level
                       AND is_appr NE TEXT-000.      "X

        IF ls_role-agent IS NOT INITIAL.             "This is External person or approver with user id

          lv_user_id = ls_role-agent.

          CALL METHOD /inowits/cl_wf=>get_mail_id
            EXPORTING
              iv_user_id = lv_user_id
            IMPORTING
              ev_mail_id = lv_mail_id.

          ls_mail_id = lv_mail_id  .

        ELSEIF ls_role-mail_id IS NOT INITIAL.       "This is External person with mail id
          MOVE ls_role-mail_id  TO ls_mail_id.
        ENDIF.

        IF ls_mail_id IS NOT INITIAL.

          APPEND ls_mail_id TO et_mail_id.
          CLEAR ls_mail_id.

        ENDIF.

      ENDLOOP.

      CALL FUNCTION 'SAP_WAPI_START_WORKFLOW'        " FM to start Workflow
        EXPORTING
          task            = lv_task
        IMPORTING
          workitem_id     = ev_workitem_id
        TABLES
          input_container = lt_container
          message_lines   = et_message.

      CLEAR ls_message.

      READ TABLE et_message
      INTO ls_message
      WITH KEY msg_type = TEXT-001.                 "E- Error Detail

      IF sy-subrc NE 0.

        lv_app_id = iv_app_id.
        lv_role_id = sy-uname.

        CALL FUNCTION '/INOWITS/M_TRANSID_UPDATE' " FM to update the L0 details
          EXPORTING
            iv_trans_id  = iv_trans_id
            iv_app_id    = lv_app_id
            iv_role_id   = lv_role_id
            iv_level     = TEXT-029                "L0-ALWAYS L0 ONLY
            iv_top_wi_id = ev_workitem_id
            iv_status    = TEXT-011.               "I-Initiated person

      ENDIF.

    ENDIF.

  ENDIF.

ENDMETHOD.


METHOD read.

*H**************************************************************************************
*H CLASS NAME       : /INOWITS/CL_WF                                                   *
*H METHOD NAME      : READ                                                             *
*H DESCRIPTION      : Read the Workflow details                                        *
*H AUTHOR           : Sathishkumar A                                                   *
*H CREATE DATE      : Dec 26,2012                                                      *
*H TRANSACTION CODE : SE24                                                             *
*H Package          : /INOWITS/MDM                                                     *
*H Company          : Inowits Technologies                                             *
*H**************************************************************************************
*& CHANGE HISTORY   :                                                                  *
*& CHANGE LOG    DATE          CHANGED BY     CHANGE REQUEST            DESCRIPTION    *
*&                                                                                     *
*&                                                                                     *
*&**************************************************************************************

  DATA lv_top_id TYPE sww_wiid.

  SELECT SINGLE top_wi_id                 " Top workitem Id
  FROM swwwihead
  INTO lv_top_id
  WHERE wi_id =  iv_workitem_id.          " Workitem Item Id

  CALL FUNCTION 'SAP_WAPI_READ_CONTAINER' " FM to Read Container Value
    EXPORTING
      workitem_id      = lv_top_id
    TABLES
      simple_container = et_container
      message_lines    = et_message.

ENDMETHOD.


METHOD reject.

*H**************************************************************************************
*H CLASS NAME       : /INOWITS/CL_WF                                                   *
*H METHOD NAME      : REJECT                                                           *
*H DESCRIPTION      : Reject the request                                               *
*H AUTHOR           : Sathishkumar A                                                   *
*H CREATE DATE      : Dec 26,2012                                                      *
*H TRANSACTION CODE : SE24                                                             *
*H Package          : /INOWITS/MDM                                                     *
*H Company          : Inowits Technologies                                             *
*H**************************************************************************************
*& CHANGE HISTORY   :                                                                  *
*& CHANGE LOG    DATE          CHANGED BY     CHANGE REQUEST            DESCRIPTION    *
*&                                                                                     *
*&                                                                                     *
*&**************************************************************************************

  DATA lt_container       TYPE TABLE OF     swr_cont.
  DATA lt_con_new         TYPE TABLE OF     swr_cont.
  DATA ls_container       TYPE              swr_cont.

  DATA lt_swwwihead       TYPE TABLE OF     swwwihead.
  DATA ls_swwwihead       TYPE              swwwihead.

  DATA lv_app_id          TYPE              /inowits/wf_app_id.

  DATA lv_level           TYPE              /inowits/wf_level.
  DATA lv_lvl             TYPE              /inowits/wf_level.
  DATA lv_level_mail_id   TYPE              /inowits/wf_level.

  DATA lv_top_id          TYPE              swr_struct-workitemid.
  DATA lv_trans_id        TYPE              /inowits/transid.
  DATA lv_appcation_id    TYPE              /inowits/m_trans-app_id.
  DATA lv_role            TYPE              /inowits/role_id.
  DATA lv_initiator_id    TYPE              swwwihead-wi_aagent.

  DATA ls_level_def       TYPE              /inowits/wf_def.
  DATA lt_level_def       TYPE TABLE OF     /inowits/wf_def.

  DATA ls_role            TYPE              /inowits/wf_role.
  DATA lt_role            TYPE TABLE OF     /inowits/wf_role.

  DATA ls_mail_id         TYPE LINE OF      /inowits/m_mail_id_tt.
  DATA lv_user_id         TYPE              bapibname-bapibname.
  DATA lv_mail_id         TYPE              string.

  CONSTANTS c_05          TYPE              string VALUE '05'.

  CLEAR lv_top_id.

  SELECT SINGLE top_wi_id
      FROM swwwihead
      INTO lv_top_id
      WHERE wi_id =  iv_workitem_id.

  IF sy-subrc EQ 0.

    CLEAR lv_initiator_id.

    SELECT SINGLE wi_aagent
      FROM swwwihead
      INTO lv_initiator_id
      WHERE top_wi_id = lv_top_id.

*Mail id
    CALL METHOD /inowits/cl_wf=>get_mail_id
      EXPORTING
        iv_user_id = lv_initiator_id
      IMPORTING
        ev_mail_id = ev_initiator_mail_id.

    CALL FUNCTION 'SAP_WAPI_READ_CONTAINER' " Read Container Value
      EXPORTING
        workitem_id      = lv_top_id
      TABLES
        simple_container = lt_container
        message_lines    = et_message.

*   last level
    CLEAR ls_container.

    READ TABLE lt_container INTO ls_container
    WITH KEY element = TEXT-016.                       "LEVEL.

    MOVE  ls_container-value TO lv_level.

* Transation id
    CLEAR ls_container.

    READ TABLE lt_container INTO ls_container
    WITH KEY element =  TEXT-017.                       "TRANS_ID.

    MOVE  ls_container-value TO lv_trans_id.

*   Application id
    CLEAR ls_container.

    READ TABLE lt_container INTO ls_container
    WITH KEY element = TEXT-018.                      "APP_ID.

    MOVE  ls_container-value TO lv_app_id.

*   Last role no
    CLEAR ls_container.

    READ TABLE lt_container INTO ls_container
    WITH KEY element = TEXT-015.                       "ROLE.

    MOVE  ls_container-value TO lv_role.

    MOVE lv_level TO lv_level_mail_id.
    SHIFT lv_level_mail_id. "Remove 'L' in a value

*  Level Definition
    LOOP AT lt_container
      INTO ls_container
    WHERE element = TEXT-027.                            "LEVEL_DEFINITION.

      MOVE ls_container-value TO ls_level_def.

      MOVE ls_level_def-lvl TO lv_lvl.
      SHIFT lv_lvl. "Remove 'L' in a value

      IF lv_lvl LE lv_level_mail_id.

        APPEND ls_level_def TO lt_level_def.
        CLEAR ls_level_def.

      ENDIF.

    ENDLOOP.

*  Approver details -Role
    LOOP AT lt_container
      INTO ls_container
    WHERE element = TEXT-028.                             "ROLE_DETAILS.

      MOVE ls_container-value TO ls_role.

      READ TABLE lt_level_def
      TRANSPORTING NO FIELDS
      WITH KEY lvl = ls_role-lvl.

      IF sy-subrc EQ 0.

        APPEND ls_role TO lt_role.
        CLEAR ls_role.

      ENDIF.

    ENDLOOP.

*Get mail list for previous level agents
    CLEAR  ls_mail_id.

    LOOP AT lt_role INTO ls_role.

      IF ls_role-agent IS NOT INITIAL. "This is External person or approver with user id

        lv_user_id = ls_role-agent.

        CALL METHOD /inowits/cl_wf=>get_mail_id
          EXPORTING
            iv_user_id = lv_user_id
          IMPORTING
            ev_mail_id = lv_mail_id.

        ls_mail_id = lv_mail_id  .

      ELSEIF ls_role-mail_id IS NOT INITIAL. "This is External person with mail id
        MOVE ls_role-mail_id  TO ls_mail_id.
      ENDIF.

      IF ls_mail_id IS NOT INITIAL.

        APPEND ls_mail_id TO et_mail_id.
        CLEAR ls_mail_id.

      ENDIF.

    ENDLOOP.

    UPDATE /inowits/m_trans
    SET status = c_05"05-Reject
    WHERE transid = lv_trans_id.

    lv_appcation_id = lv_app_id.

    CALL FUNCTION '/INOWITS/M_TRANSID_UPDATE'        " FM to Update Tranaction ID
      EXPORTING
        iv_trans_id = lv_trans_id
        iv_app_id   = lv_appcation_id
        iv_role_id  = lv_role
        iv_level    = lv_level
        iv_status   = TEXT-006. "R-Reject

    ls_container-element = TEXT-035.                  "LV_APPR_SKIP  "Skip the approver process
    ls_container-value   = TEXT-000.                  "X.

    APPEND ls_container TO lt_con_new.
    CLEAR ls_container.

    ls_container-value   = TEXT-001.                  "E-Exit
    ls_container-element = TEXT-031.                  "LOOP_CON.

    APPEND ls_container TO lt_con_new.
    CLEAR ls_container.

* Condition for Return to Reviewer
    ls_container-value   =  space.
    ls_container-element = TEXT-036.                   "LV_GOTO_REVIEWER.

    APPEND ls_container TO lt_con_new.
    CLEAR ls_container.

    ls_container-value   =  space.
    ls_container-element = TEXT-037.                  "LV_GOTO_INIT.

    APPEND ls_container TO lt_con_new.
    CLEAR ls_container.

    CALL FUNCTION 'SAP_WAPI_WRITE_CONTAINER'
      EXPORTING
        workitem_id                  = lv_top_id
        overwrite_tables_simple_cont = TEXT-000      "X
      TABLES
        simple_container             = lt_con_new
        message_lines                = et_message.

    SELECT *  "Complete Remaining Open items
      FROM swwwihead
      INTO TABLE lt_swwwihead
      WHERE top_wi_id = lv_top_id
      AND wi_stat = text-038                         "READY
      AND wi_type = text-032.                        "W-Dialog Work Item; Represents a Single-Step Task

    LOOP AT lt_swwwihead
      INTO ls_swwwihead.

***      CALL FUNCTION 'SAP_WAPI_WORKITEM_COMPLETE'
***        EXPORTING
***          workitem_id = ls_swwwihead-wi_id.

      CALL FUNCTION 'SAP_WAPI_ADM_WORKFLOW_CANCEL'
        EXPORTING
          workitem_id = ls_swwwihead-wi_id.

      CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
        EXPORTING
          wait = 'X'.

    ENDLOOP.

  ENDIF.

ENDMETHOD.


  METHOD re_initiate.

*H**************************************************************************************
*H CLASS NAME       : /INOWITS/CL_WF                                                   *
*H METHOD NAME      : START                                                            *
*H DESCRIPTION      : Start the Workflow                                               *
*H AUTHOR           : Sathishkumar A                                                   *
*H CREATE DATE      : Dec 26,2012                                                      *
*H TRANSACTION CODE : SE24                                                             *
*H Package          : /INOWITS/MDM                                                     *
*H Company          : Inowits Technologies                                             *
*H**************************************************************************************
*& CHANGE HISTORY   :                                                                  *
*& CHANGE LOG    DATE          CHANGED BY     CHANGE REQUEST            DESCRIPTION    *
*&                                                                                     *
*&                                                                                     *
*&**************************************************************************************

    DATA ls_message     TYPE              swr_messag.
    DATA lv_task        TYPE              swr_struct-task.

    DATA ls_container   TYPE              swr_cont.
    DATA lt_container   TYPE TABLE OF     swr_cont.

    DATA ls_level_def   TYPE              /inowits/wf_def.
    DATA lt_level_def   TYPE TABLE OF     /inowits/wf_def.

    DATA ls_role        TYPE              /inowits/wf_role.
    DATA lt_role        TYPE TABLE OF     /inowits/wf_role.
    DATA lv_error_flag.
    DATA lv_curr_level  TYPE              /inowits/wf_level.
    DATA lv_reviewer_skip TYPE            char1.

    DATA lv_app_id      TYPE              /inowits/m_trans-app_id.
    DATA lv_role_id     TYPE              /inowits/role_id.

    DATA ls_agent       TYPE LINE OF      /inowits/m_agent_tt.
    DATA lv_empty       TYPE              string.

    DATA ls_mail_id     TYPE LINE OF      /inowits/m_mail_id_tt.
    DATA lv_user_id     TYPE              bapibname-bapibname.
    DATA lv_mail_id     TYPE              string.

    DATA lv_count       TYPE              int4 VALUE IS INITIAL.

    CONSTANTS c_01      TYPE              string VALUE '01'.

    IF  iv_app_id IS INITIAL.                            "Check for Application Id is initial or not

      MOVE TEXT-001 TO ls_message-msg_type.              "E
      MOVE TEXT-003 TO ls_message-line.                  "Application ID is required

      APPEND ls_message TO et_message.
      CLEAR ls_message.

    ELSE.

*  Translate values to upper case.
      TRANSLATE iv_app_id     TO UPPER CASE.
      TRANSLATE iv_gen_type   TO UPPER CASE.
      TRANSLATE iv_gen_field  TO UPPER CASE.
      TRANSLATE iv_gen_field2 TO UPPER CASE.

      CLEAR lv_task.

      SELECT SINGLE value
        FROM /inowits/wf_key                            "Key vlaue table
        INTO lv_task
       WHERE app_id    = iv_app_id                      "Application ID
         AND key_name  = text-004                       "WF_ID-Workflow id
         AND active    = text-000.                      "X- Is active

      IF lv_task IS INITIAL.                            "Check for Task is initial

        MOVE TEXT-001 TO ls_message-msg_type.           "E
        MOVE TEXT-002 TO ls_message-line.               "Workflow ID does not exist

        APPEND ls_message TO et_message.
        CLEAR ls_message.

        MOVE TEXT-000 TO lv_error_flag.                 "X-Indicator for Error Flag

      ELSE.

        CONDENSE lv_task NO-GAPS.

      ENDIF.


      SELECT *                                          "All the fields are required
        FROM /inowits/wf_def                            "Level Definition Table
        INTO TABLE lt_level_def
       WHERE app_id      = iv_app_id                    " Application Id
         AND gen_type    = iv_gen_type                  " General Type
         AND gen_field   = iv_gen_field                 " Generic Field1
         AND gen_field2  = iv_gen_field2                " Generic Field2
         AND gen_field3  = iv_gen_field3                " Generic Field3
         AND gen_field4  = iv_gen_field4                " Generic Field4
         AND active      = text-000.                    "X- Is active

      IF sy-subrc EQ 0.

**        IF iv_app_id EQ 'PC' OR
**           iv_app_id EQ 'PX' OR
**           iv_app_id EQ 'PM' OR
**           iv_app_id EQ 'PXX'.
**          IF iv_pir_wf NE 'EI'.
**            DELETE lt_level_def WHERE pir_type EQ 'EI'.
**          ENDIF.
**          IF iv_pir_wf NE 'ED'.
**            DELETE lt_level_def WHERE pir_type EQ 'ED'.
**          ENDIF.
**          IF iv_pir_wf NE 'NI'.
**            DELETE lt_level_def WHERE pir_type EQ 'NI'.
**          ENDIF.
**          IF iv_pir_wf NE 'ND'.
**            DELETE lt_level_def WHERE pir_type EQ 'ND'.
**          ENDIF.
**        ENDIF.

        IF iv_app_id EQ 'VC' OR
           iv_app_id EQ 'VX' OR
           iv_app_id EQ 'VE'.
          DELETE lt_level_def WHERE type_lvl EQ TEXT-006.
        ENDIF.


        READ TABLE lt_level_def
        TRANSPORTING NO FIELDS
        WITH KEY type_lvl = TEXT-006.                   "R-Reviewer Details

        IF  sy-subrc NE 0 .
          lv_reviewer_skip = 'X'."added by vishali for reviewer skip
        ELSE.
          lv_reviewer_skip = ''.

*        MOVE text-001 TO ls_message-msg_type.         "E
*        MOVE text-005 TO ls_message-line.             "Please maintain Reviewer role
*
*        APPEND ls_message TO et_message.
*        CLEAR ls_message.
*
*        MOVE text-000 TO lv_error_flag.               "X- Indicator for Error Flag

        ENDIF.

        READ TABLE lt_level_def
        TRANSPORTING NO FIELDS
        WITH KEY type_lvl = TEXT-007.                   "A-Approver Details

        IF  sy-subrc NE 0 .

          MOVE TEXT-001 TO ls_message-msg_type.         "E
          MOVE TEXT-008 TO ls_message-line.             "Please maintain Approver role

          APPEND ls_message TO et_message.
          CLEAR ls_message.

          MOVE TEXT-000 TO lv_error_flag.                "X- Indicator for Error Flag

        ENDIF.

      ELSE.

        MOVE TEXT-001 TO ls_message-msg_type.            "E
        MOVE TEXT-009 TO ls_message-line.                "Workflow not maintained for this combination

        APPEND ls_message TO et_message.
        CLEAR ls_message.

        MOVE TEXT-000 TO lv_error_flag.                  "X- Indicator for Error Flag

      ENDIF.

      IF iv_app_id EQ 'VC' OR iv_app_id EQ 'VX' OR iv_app_id EQ 'VE'.                                " Vendor Workflow Based on Department
        IF iv_legal EQ 'X'.
          lv_count = lv_count + 1 .
        ENDIF.
        IF iv_account EQ 'X'.
          lv_count = lv_count + 1 .
        ENDIF.
        IF iv_department EQ 'X'.
          lv_count = lv_count + 1 .
        ENDIF.

        READ TABLE lt_level_def INTO ls_level_def WITH KEY type_lvl = 'R'.
        IF sy-subrc EQ 0. "Add by Manjunath
          DATA(lv_index) = sy-tabix .
          IF lv_count EQ '1'.
            MOVE '01' TO ls_level_def-max_role.
            MOVE '01' TO ls_level_def-min_appr.
          ELSEIF lv_count EQ '2'.
            MOVE '02' TO ls_level_def-max_role.
            MOVE '02' TO ls_level_def-min_appr.
          ELSEIF lv_count EQ '3'.
            MOVE '03' TO ls_level_def-max_role.
            MOVE '03' TO ls_level_def-min_appr.
          ENDIF.
          MODIFY lt_level_def FROM ls_level_def INDEX lv_index TRANSPORTING max_role min_appr.
        ENDIF.
      ENDIF.

      IF iv_app_id EQ 'MX'.

        SELECT *
               FROM /inowits/m_selv
               INTO TABLE @DATA(lt_view1)
               WHERE transid EQ @iv_trans_id.
        IF sy-subrc EQ 0 AND lt_view1 IS NOT INITIAL.


          LOOP AT lt_level_def INTO ls_level_def WHERE type_lvl = 'R'.

            SELECT DISTINCT agent
               FROM /inowits/wf_role
               INTO TABLE @DATA(lt_role1)
               WHERE app_id      = @iv_app_id                    " Application Id
               AND gen_type    = @iv_gen_type                  " General Type
               AND gen_field   = @iv_gen_field                 " Generic Field1
               AND gen_field2  = @iv_gen_field2                " Generic Field2
               AND gen_field3  = @iv_gen_field3                " Generic Field3
               AND gen_field4  = @iv_gen_field4                " Generic Field4
               AND active      = @text-000
               AND is_appr     = @text-000
               AND lvl         = @ls_level_def-lvl
               AND agent       NE ' '.

            SELECT DISTINCT agent
               FROM /inowits/wf_lvl
               INTO TABLE @DATA(lt_level1)
               FOR ALL ENTRIES IN @lt_view1
               WHERE view_name EQ @lt_view1-view_name
               AND  app_id      = @iv_app_id                    " Application Id
               AND gen_type    = @iv_gen_type                  " General Type
               AND gen_field   = @iv_gen_field                 " Generic Field1
               AND gen_field2  = @iv_gen_field2                " Generic Field2
               AND gen_field3  = @iv_gen_field3                " Generic Field3
               AND gen_field4  = @iv_gen_field4                " Generic Field4
               AND active      = @text-000
               AND lvl         = @ls_level_def-lvl
               AND agent NE ' '.

            LOOP AT lt_level1 INTO DATA(ls_level1).
              READ TABLE lt_role1 INTO DATA(ls_role1) WITH KEY agent = ls_level1-agent.
              IF sy-subrc NE 0.
                DELETE lt_level1 WHERE agent EQ ls_level1-agent.
              ENDIF.
            ENDLOOP.

            DESCRIBE TABLE lt_level1 LINES lv_count.

            DATA(lv_index1) = sy-tabix .
            IF lv_count EQ '1'.
              MOVE '01' TO ls_level_def-max_role.
              MOVE '01' TO ls_level_def-min_appr.
            ELSEIF lv_count EQ '2'.
              MOVE '02' TO ls_level_def-max_role.
              MOVE '02' TO ls_level_def-min_appr.
            ELSEIF lv_count EQ '3'.
              MOVE '03' TO ls_level_def-max_role.
              MOVE '03' TO ls_level_def-min_appr.
            ELSEIF lv_count EQ '4'.
              MOVE '04' TO ls_level_def-max_role.
              MOVE '04' TO ls_level_def-min_appr.
            ELSEIF lv_count EQ '5'.
              MOVE '05' TO ls_level_def-max_role.
              MOVE '05' TO ls_level_def-min_appr.
            ELSEIF lv_count EQ '6'.
              MOVE '06' TO ls_level_def-max_role.
              MOVE '06' TO ls_level_def-min_appr.
            ELSEIF lv_count EQ '7'.
              MOVE '07' TO ls_level_def-max_role.
              MOVE '07' TO ls_level_def-min_appr.
            ELSEIF lv_count EQ '8'.
              MOVE '08' TO ls_level_def-max_role.
              MOVE '08' TO ls_level_def-min_appr.
            ELSEIF lv_count EQ '9'.
              MOVE '09' TO ls_level_def-max_role.
              MOVE '09' TO ls_level_def-min_appr.
            ENDIF.
            MODIFY lt_level_def FROM ls_level_def INDEX lv_index1 TRANSPORTING max_role min_appr.
            CLEAR ls_level_def.
            CLEAR lv_count.
            CLEAR lt_level1.
          ENDLOOP.
        ENDIF.
      ENDIF.

      SELECT *                                          "All the fields are required
      FROM /inowits/wf_role                             "Level Role  Assignment
      INTO TABLE lt_role
      WHERE app_id    = iv_app_id
      AND gen_type    = iv_gen_type
      AND gen_field   = iv_gen_field
      AND gen_field2  = iv_gen_field2
      AND gen_field3  = iv_gen_field3
      AND gen_field4  = iv_gen_field4
      AND active      = text-000  "X
      AND end_date    GE sy-datum.

      IF sy-subrc NE 0.

        MOVE TEXT-001 TO ls_message-msg_type.          "E
        MOVE TEXT-010 TO ls_message-line.              "Please maintain Role Assignment details

        APPEND ls_message TO et_message.
        CLEAR ls_message.

        MOVE TEXT-000 TO lv_error_flag.                "X- Indicator for Error Flag

      ENDIF.

      IF lv_count NE 0.
        IF  iv_app_id EQ 'VC' OR iv_app_id EQ 'VX' OR iv_app_id EQ 'VE'.                          " Vendor Workflow Based on Department
          IF iv_legal NE 'X'.
            DELETE lt_role WHERE dept EQ '0010'.
          ENDIF.
          IF iv_account NE 'X'.
            DELETE lt_role WHERE dept EQ '0009'.
          ENDIF.
          IF iv_department NE 'X'.
            DELETE lt_role WHERE dept EQ  iv_gen_field2.
          ENDIF.
        ENDIF.
      ENDIF.



      IF lv_error_flag NE TEXT-000                     "X
      AND iv_simulate  NE TEXT-000.                    "X- Check for Error flag and simulation indicator

*Mail id
        CALL METHOD /inowits/cl_wf=>get_mail_id
          EXPORTING
            iv_user_id = sy-uname
          IMPORTING
            ev_mail_id = ev_initiator_mail_id.

        SORT lt_level_def ASCENDING BY type_lvl lvl.
        SORT lt_role      ASCENDING BY lvl role.

        CLEAR ls_level_def.

        READ TABLE lt_level_def
        INTO ls_level_def
        WITH KEY type_lvl = TEXT-011.                  "I-Initiatior

        IF sy-subrc EQ 0.
          ls_container-value =  TEXT-000.              "X- Initiator process is required
        ELSE.

          ev_is_next_lvl = TEXT-000.                   "X

          ls_container-value =  space.                 " Initiator process is not required

          IF lv_reviewer_skip EQ 'X'. " Changed By Jerald
            READ TABLE lt_level_def
                            INTO ls_level_def
                            WITH KEY type_lvl = 'A'.                "A-Approver
          ELSE.
            READ TABLE lt_level_def
                 INTO ls_level_def
                 WITH KEY type_lvl = TEXT-006.                "R-Reviewer
          ENDIF.
        ENDIF.

        ls_container-element = TEXT-012.               "LV_INIT

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

        IF ls_level_def-type EQ c_01.                  " '01' for Sequential Process and '02' for Parallel Process

          CLEAR ls_role.

          READ TABLE lt_role
          INTO ls_role
          WITH KEY lvl = ls_level_def-lvl
                  is_appr = TEXT-000.                 "X

          IF sy-subrc EQ 0.

            ls_container-element = TEXT-013.          "AGENT

            CONCATENATE TEXT-014 ls_role-agent        "US
            INTO  ls_container-value.

            APPEND ls_container TO lt_container.
            CLEAR ls_container.

            ls_container-element = TEXT-015.           "ROLE
            ls_container-value   = ls_role-role.       "Current agent

            APPEND ls_container TO lt_container.
            CLEAR ls_container.


          ENDIF.

        ELSE."Parallel Process

          "added by vathsala
          DATA lt_level TYPE TABLE OF /inowits/wf_lvl.
          DATA ls_level TYPE   /inowits/wf_lvl.
          DATA lt_view TYPE TABLE OF  /inowits/m_selv.
          DATA ls_view TYPE           /inowits/m_selv.

          IF iv_app_id EQ 'MX'.
            SELECT *
                   FROM /inowits/m_selv
                   INTO TABLE lt_view
                   WHERE transid EQ iv_trans_id.
            IF sy-subrc EQ 0 AND lt_view IS NOT INITIAL.

              SELECT *
                 FROM /inowits/wf_lvl
                 INTO TABLE lt_level
                 FOR ALL ENTRIES IN lt_view
                 WHERE view_name EQ lt_view-view_name
                 AND  app_id      = iv_app_id                    " Application Id
                 AND gen_type    = iv_gen_type                  " General Type
                 AND gen_field   = iv_gen_field                 " Generic Field1
                 AND gen_field2  = iv_gen_field2                " Generic Field2
                 AND gen_field3  = iv_gen_field3                " Generic Field3
                 AND gen_field4  = iv_gen_field4                " Generic Field4
                 AND active      = text-000.   .

              LOOP AT lt_role INTO ls_role.

                READ TABLE lt_level INTO ls_level WITH KEY agent = ls_role-agent.
                IF sy-subrc NE 0.

                  DELETE lt_role WHERE agent = ls_role-agent.

                ENDIF.
              ENDLOOP.


            ENDIF.

          ENDIF.
          "

          LOOP AT lt_role
            INTO ls_role
           WHERE lvl = ls_level_def-lvl
            AND is_appr = TEXT-000.                   "X

            ls_container-element = TEXT-013.          "AGENT

            CONCATENATE TEXT-014 ls_role-agent        "US
            INTO  ls_container-value.

            APPEND ls_container TO lt_container.
            CLEAR ls_container.

          ENDLOOP.

        ENDIF.

*   Current level
        lv_curr_level = ls_level_def-lvl.

        ls_container-element = TEXT-016.              "LEVEL
        ls_container-value   = ls_level_def-lvl.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

*  Transaction id
        ls_container-element = TEXT-017.              "TRANS_ID
        ls_container-value   = iv_trans_id.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

*   Application id
        ls_container-element = TEXT-018.              "APP_ID
        ls_container-value   = iv_app_id.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

*   Workflow type
        ls_container-value   =  ls_level_def-type.
        ls_container-element = TEXT-019.              "WF_TYPE( Sequential or Parallel )

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

*  Generic Type
        ls_container-element = TEXT-020.              "GEN_TYPE
        ls_container-value   = ls_level_def-gen_type.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

*   Generic filed1
        ls_container-element = TEXT-021.               "GEN_FIELD
        ls_container-value  = ls_level_def-gen_field.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

*   Generic Field2
        ls_container-element = TEXT-022.               "GEN_FIELD2
        ls_container-value   = ls_level_def-gen_field2.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

        "Added by koushik on 21.3.2017 for genfield3
*   Generic Field3
        ls_container-element = TEXT-045.               "GEN_FIELD3
        ls_container-value   = ls_level_def-gen_field3.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.
        "Ends
*   Work item text
        ls_container-element = TEXT-023.               "WORKITEM_TEXT_INIT
        ls_container-value   =  iv_workitem_text.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

        ls_container-element = TEXT-024.               "WORKITEM_TEXT_REVIEW
        ls_container-value   =  iv_workitem_text.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

        ls_container-element = TEXT-025.               "WORKITEM_TEXT_APPR
        ls_container-value   =  iv_workitem_text.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

        IF iv_extend_type IS NOT INITIAL.

          ls_container-element = 'EXTEND_TYPE'.               "EXTEND_TYPE
          ls_container-value   =  iv_extend_type.

          APPEND ls_container TO lt_container.
          CLEAR ls_container.

        ENDIF.


        "Testing Please delete this comment section
        ls_container-element = 'Remind_Mailid'.               "WORKITEM_TEXT_APPR
        ls_container-value   =  'Reminding@gmail.com'.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

*   reviewer skip
*     ls_container-element = 'lv_reviewer_skip'.              "Reviewer Skip
        ls_container-element = 'LV_REVIEWER_SKIP'.              "Reviewer Skip
        ls_container-value   = lv_reviewer_skip.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

        "Delete up to here
        SORT lt_level_def ASCENDING BY type_lvl lvl.

*   workflow Flow order
        LOOP AT lt_level_def
          INTO ls_level_def
         WHERE type_lvl EQ TEXT-011.                    " I-Initiator Details

          ls_container-element = TEXT-026.              "LEVEL_FLOW
          ls_container-value   =  ls_level_def-lvl.     "Initiator level

          APPEND ls_container TO lt_container.
          CLEAR ls_container.

        ENDLOOP.

        LOOP AT lt_level_def
          INTO ls_level_def
          WHERE type_lvl EQ TEXT-006.                   "R- Reviewer Details

          ls_container-element = TEXT-026.              "LEVEL_FLOW
          ls_container-value   =  ls_level_def-lvl.     "Reviewer level

          APPEND ls_container TO lt_container.
          CLEAR ls_container.

        ENDLOOP.

        LOOP AT lt_level_def
          INTO ls_level_def
          WHERE type_lvl EQ TEXT-007.                    "A- Approver Details

          ls_container-element = TEXT-026.               "LEVEL_FLOW
          ls_container-value   =  ls_level_def-lvl.      "Approver level

          APPEND ls_container TO lt_container.
          CLEAR ls_container.

        ENDLOOP.

*  Level Definition
        LOOP AT lt_level_def INTO ls_level_def.

          ls_container-element = TEXT-027.              "LEVEL_DEFINITION
          ls_container-value   = ls_level_def.

          APPEND ls_container TO lt_container.
          CLEAR ls_container.

        ENDLOOP.

*  Approver details
        LOOP AT lt_role
          INTO   ls_role.

          ls_container-element = TEXT-028.              "ROLE_DETAILS
          ls_container-value   = ls_role.

          APPEND ls_container TO lt_container.
          CLEAR ls_container.

        ENDLOOP.

*Approval agent details
        LOOP AT lt_container
          INTO ls_container
         WHERE element = TEXT-013.                     "AGENT

          CLEAR ls_agent.

          SPLIT ls_container-value AT TEXT-014         "US
          INTO lv_empty ls_agent.

          APPEND ls_agent TO et_agent.

*Get mail id's
          lv_user_id = ls_agent.

          CALL METHOD /inowits/cl_wf=>get_mail_id
            EXPORTING
              iv_user_id = lv_user_id
            IMPORTING
              ev_mail_id = lv_mail_id.

          ls_mail_id = lv_mail_id  .

          APPEND ls_mail_id TO et_mail_id.
          CLEAR ls_mail_id.

        ENDLOOP.

*Get External person mail id's
        LOOP AT  lt_role INTO ls_role
                         WHERE lvl = lv_curr_level
                         AND is_appr NE TEXT-000.      "X

          IF ls_role-agent IS NOT INITIAL.             "This is External person or approver with user id

            lv_user_id = ls_role-agent.

            CALL METHOD /inowits/cl_wf=>get_mail_id
              EXPORTING
                iv_user_id = lv_user_id
              IMPORTING
                ev_mail_id = lv_mail_id.

            ls_mail_id = lv_mail_id  .

          ELSEIF ls_role-mail_id IS NOT INITIAL.       "This is External person with mail id
            MOVE ls_role-mail_id  TO ls_mail_id.
          ENDIF.

          IF ls_mail_id IS NOT INITIAL.

            APPEND ls_mail_id TO et_mail_id.
            CLEAR ls_mail_id.

          ENDIF.

        ENDLOOP.

        CALL FUNCTION 'SAP_WAPI_START_WORKFLOW'        " FM to start Workflow
          EXPORTING
            task            = lv_task
          IMPORTING
            workitem_id     = ev_workitem_id
          TABLES
            input_container = lt_container
            message_lines   = et_message.

        CLEAR ls_message.

        READ TABLE et_message
        INTO ls_message
        WITH KEY msg_type = TEXT-001.                 "E- Error Detail

        IF sy-subrc NE 0.

          lv_app_id = iv_app_id.
          lv_role_id = sy-uname.

          CALL FUNCTION '/INOWITS/M_TRANSID_UPDATE' " FM to update the L0 details
            EXPORTING
              iv_trans_id   = iv_trans_id
              iv_reinitiate = 'X'
              iv_app_id     = lv_app_id
              iv_role_id    = lv_role_id
              iv_level      = TEXT-029                "L0-ALWAYS L0 ONLY
              iv_top_wi_id  = ev_workitem_id
*             iv_type_lvl   =
              iv_status     = TEXT-011.               "I-Initiated person

        ENDIF.

      ENDIF.

    ENDIF.
  ENDMETHOD.


  METHOD re_submit.

*H**************************************************************************************
*H CLASS NAME       : /INOWITS/CL_WF                                                   *
*H METHOD NAME      : COMPLETE                                                         *
*H DESCRIPTION      : Completed the Workflow                                           *
*H AUTHOR           : Sathishkumar A                                                   *
*H CREATE DATE      : Dec 26,2012                                                      *
*H TRANSACTION CODE : SE24                                                             *
*H Package          : /INOWITS/MDM                                                     *
*H Company          : Inowits Technologies                                             *
*H**************************************************************************************
*& CHANGE HISTORY   :                                                                  *
*& CHANGE LOG    DATE          CHANGED BY     CHANGE REQUEST            DESCRIPTION    *
*&                                                                                     *
*&                                                                                     *
*&**************************************************************************************

    TYPES : BEGIN OF ty_level_flow,
              lvl TYPE /inowits/wf_def-lvl,
            END OF ty_level_flow.

    DATA ls_level_flow            TYPE              ty_level_flow.
    DATA lt_level_flow            TYPE TABLE OF     ty_level_flow.

    DATA ls_message               TYPE              swr_messag.
    DATA lt_message               TYPE TABLE OF     swr_messag.

    DATA lt_swwwihead             TYPE TABLE OF     swwwihead.
    DATA ls_swwwihead             TYPE              swwwihead.

    DATA lt_container             TYPE TABLE OF     swr_cont.
    DATA lt_con_new               TYPE TABLE OF     swr_cont.
    DATA ls_container             TYPE              swr_cont.

    DATA ls_level_def             TYPE              /inowits/wf_def.
    DATA lt_level_def             TYPE TABLE OF     /inowits/wf_def.

    DATA ls_role1                  TYPE              /inowits/wf_role.
    DATA ls_role                  TYPE              /inowits/wf_role.
    DATA lt_role                  TYPE TABLE OF     /inowits/wf_role.
    DATA lt_role1                  TYPE TABLE OF     /inowits/wf_role.

    DATA ls_wf_temp_cuont         TYPE              /inowits/wf_coun.
    DATA lv_wi_cd                 TYPE              swwwihead-wi_cd.
    DATA lv_wi_ct                 TYPE              swwwihead-wi_ct.
    DATA lv_trans_id              TYPE              /inowits/transid.
**  DATA lv_no_of_completed       TYPE              i.
**  DATA lv_tot_no_of_level       TYPE              i.

    DATA lv_no_of_completed       TYPE              int1.
    DATA lv_tot_no_of_level       TYPE              int1.

    DATA lv_top_id                TYPE              swr_struct-workitemid.
    DATA lv_wf_type               TYPE              /inowits/wf_type.
    DATA lv_role                  TYPE              /inowits/wf_role_name.

    DATA lv_app_id                TYPE              /inowits/wf_app_id.
    DATA lv_gen_type              TYPE              /inowits/wf_gen_type.
    DATA lv_level                 TYPE              /inowits/wf_level.
    DATA lv_pre_level             TYPE              /inowits/wf_level.
    DATA lv_gen_filed             TYPE              /inowits/wf_gen_field.
    DATA lv_gen_filed2            TYPE              /inowits/wf_gen_field2.

    DATA lv_workitem_text_appr    TYPE              string.
    DATA lv_workitem_text_init    TYPE              string.
    DATA lv_workitem_text_review  TYPE              string.
    DATA lv_workitem_text         TYPE              string.

    DATA lv_last_lvl_type         TYPE              /inowits/wf_def-type_lvl.
    DATA lv_appcation_id          TYPE              /inowits/m_trans-app_id.
    DATA lv_currt_role            TYPE              /inowits/role_id.
    DATA lv_text                  TYPE              string.
    DATA lv_initiated_role        TYPE              /inowits/wf_role_name.
    DATA ls_agent                 TYPE LINE OF      /inowits/m_agent_tt.
    DATA lv_initiator_id          TYPE              swwwihead-wi_aagent.
    DATA ls_mail_id               TYPE LINE OF      /inowits/m_mail_id_tt.
    DATA lv_user_id               TYPE              bapibname-bapibname.
    DATA lv_mail_id               TYPE              string.

    DATA lv_no_of_seq_appr.
    DATA lv_flag_next_level.
    DATA lv_flag_complete_all .

    MOVE iv_uname TO sy-uname.

    CONSTANTS c_01                TYPE              string VALUE '01'.
    CONSTANTS c_02                TYPE              string VALUE '02'.
    CONSTANTS c_03                TYPE              string VALUE '03'.
    CONSTANTS c_e                TYPE              c      VALUE 'E'.

    CLEAR lv_top_id.

    SELECT SINGLE top_wi_id " Top Workitem ID
      FROM swwwihead
      INTO lv_top_id
      WHERE wi_id =  iv_workitem_id.

    IF sy-subrc EQ 0.

      CLEAR lv_initiator_id.

      SELECT SINGLE wi_aagent
        FROM swwwihead
        INTO lv_initiator_id
        WHERE top_wi_id = lv_top_id.

*Mail id
      CALL METHOD /inowits/cl_wf=>get_mail_id
        EXPORTING
          iv_user_id = lv_initiator_id
        IMPORTING
          ev_mail_id = ev_initiator_mail_id.

    ENDIF.

    CALL FUNCTION 'SAP_WAPI_READ_CONTAINER' " Read Container Value
      EXPORTING
        workitem_id      = lv_top_id
      TABLES
        simple_container = lt_container
        message_lines    = et_message.

* transation id
    CLEAR ls_container.

    READ TABLE lt_container INTO ls_container
    WITH KEY element = TEXT-017.                       "TRANS_ID.

    MOVE  ls_container-value TO lv_trans_id.


*   last level
    CLEAR ls_container.

    READ TABLE lt_container INTO ls_container
    WITH KEY element = TEXT-016.                       "LEVEL.

    MOVE  ls_container-value TO lv_level.

*   Application id
    CLEAR ls_container.

    READ TABLE lt_container INTO ls_container
    WITH KEY element = TEXT-018.                      "APP_ID.

    MOVE  ls_container-value TO lv_app_id.

*   Workflow type
    CLEAR ls_container.

    READ TABLE lt_container INTO ls_container
    WITH KEY element = TEXT-019.                      "WF_TYPE.

    MOVE  ls_container-value TO lv_wf_type.

*  Generic Type
    CLEAR ls_container.

    READ TABLE lt_container INTO ls_container
    WITH KEY element = TEXT-020.                       "GEN_TYPE.

    MOVE  ls_container-value TO lv_gen_type.

*   Generic filed1
    CLEAR ls_container.

    READ TABLE lt_container INTO ls_container
    WITH KEY element = TEXT-021.                       "GEN_FIELD.

    MOVE  ls_container-value TO lv_gen_filed.

*   Generic filed2
    CLEAR ls_container.

    READ TABLE lt_container INTO ls_container
    WITH KEY element = TEXT-022.                       "GEN_FIELD2.

    MOVE  ls_container-value TO lv_gen_filed2.

*   Last role no
    CLEAR ls_container.

    READ TABLE lt_container INTO ls_container
    WITH KEY element = TEXT-015.                       "ROLE.

    MOVE  ls_container-value TO lv_role.
    MOVE  ls_container-value TO lv_currt_role.

*   Work item text
    CLEAR ls_container.

    READ TABLE lt_container INTO ls_container
    WITH KEY element = TEXT-023.                        "WORKITEM_TEXT_INIT.

    MOVE  ls_container-value TO lv_workitem_text_init.

    CLEAR ls_container.

    READ TABLE lt_container INTO ls_container
    WITH KEY element = TEXT-024.                        "WORKITEM_TEXT_REVIEW.

    MOVE  ls_container-value TO lv_workitem_text_review.

    CLEAR ls_container.

    READ TABLE lt_container INTO ls_container
    WITH KEY element = TEXT-025.                        "WORKITEM_TEXT_APPR.

    MOVE  ls_container-value TO lv_workitem_text_appr.

*  Level Definition
    LOOP AT lt_container
      INTO ls_container
    WHERE element = TEXT-027.                            "LEVEL_DEFINITION.

      MOVE ls_container-value TO ls_level_def.

      APPEND ls_level_def TO lt_level_def.
      CLEAR ls_level_def.

    ENDLOOP.

*  Approver details -Role
    LOOP AT lt_container
      INTO ls_container
    WHERE element = TEXT-028.                             "ROLE_DETAILS.

      MOVE ls_container-value TO ls_role.

      APPEND ls_role TO lt_role.
      CLEAR ls_role.

    ENDLOOP.

*  Level flow details
    LOOP AT lt_container
      INTO ls_container
    WHERE element = TEXT-026.                             "LEVEL_FLOW.

      MOVE ls_container-value TO ls_level_flow-lvl.

      APPEND ls_level_flow TO lt_level_flow.
      CLEAR ls_level_flow.

    ENDLOOP.

    lv_appcation_id = lv_app_id.

    CALL FUNCTION '/INOWITS/M_TRANSID_UPDATE'            "Update Tranaction Details
      EXPORTING
        iv_trans_id   = lv_trans_id
        iv_app_id     = lv_appcation_id
        iv_role_id    = lv_currt_role
        iv_reinitiate = 'X'
        iv_level      = lv_level
        iv_status     = TEXT-030.                          "C-completed

    IF lv_level EQ TEXT-029.                             "L0 is Workflow Initiated

      MOVE TEXT-000 TO lv_flag_next_level.               "X-Do next level process
      lv_last_lvl_type = TEXT-011.                       "I.

    ELSE.

      CLEAR ls_level_def.

      READ TABLE lt_level_def                            "Get last level definition details
      INTO ls_level_def
      WITH KEY lvl = lv_level.

      lv_last_lvl_type = ls_level_def-type_lvl.

      IF lv_wf_type EQ c_01.                             "01-Sequential

        LOOP AT lt_role INTO ls_role
          WHERE lvl EQ lv_level
            AND role LE lv_role                          "Finding no of approver in Sequential case
            AND is_appr = TEXT-000.                      "X.

          ADD 1 TO lv_no_of_seq_appr.

        ENDLOOP.

        IF ls_level_def-max_role EQ lv_no_of_seq_appr.

          MOVE TEXT-000 TO lv_flag_next_level.          "X-Do next level process

        ELSE.

          UPDATE /inowits/m_trans
          SET status = c_02                              "02-Inprogress
          WHERE transid = lv_trans_id.

*   Getting next role( approver id )
          SORT lt_role ASCENDING BY lvl role.

          LOOP AT lt_role
            INTO ls_role
            WHERE role GT lv_role
              AND lvl EQ lv_level
              AND is_appr = TEXT-000.                     "X.

            lv_role = ls_role-role.
            EXIT.

          ENDLOOP.

*  Assigning Next role
          ls_container-value   = lv_role.
          ls_container-element = TEXT-015.                "ROLE.

          APPEND ls_container TO lt_con_new.
          CLEAR ls_container.

*  Next approver
          CLEAR ls_role.

          READ TABLE lt_role
          INTO ls_role
          WITH KEY role = lv_role
                    lvl = lv_level.

          IF sy-subrc EQ 0.

            CONCATENATE TEXT-014 ls_role-agent            "US
            INTO  ls_container-value.

            ls_container-element = TEXT-013.              "AGENT.

            APPEND ls_container TO lt_con_new.
            CLEAR ls_container.

          ENDIF.

*   Loop Condition value
          ls_container-value   =  TEXT-030.               "C-Continue
          ls_container-element = TEXT-031.                "LOOP_CON.

          APPEND ls_container TO lt_con_new.
          CLEAR ls_container.

        ENDIF.

      ELSE.  "02-parallel

*  Get work item text
        IF ls_level_def-type_lvl EQ TEXT-011.             "I- Initiator
          MOVE lv_workitem_text_init TO lv_workitem_text.
        ELSEIF ls_level_def-type_lvl EQ TEXT-006.         "R- Reviewer
          MOVE lv_workitem_text_review TO lv_workitem_text.
        ELSEIF ls_level_def-type_lvl EQ TEXT-007.         "A-Approver
          MOVE lv_workitem_text_appr TO lv_workitem_text.
        ENDIF.

        "  ..............checking 2 out of 3 approving conditions for wach level..........................
***
***      SELECT SINGLE wi_cd wi_ct  "Getting current level(I/R/A) task list
***        FROM swwwihead
***        INTO (lv_wi_cd, lv_wi_ct)
***      WHERE wi_id = iv_workitem_id.
***
***      SELECT *
***        FROM swwwihead
***        INTO TABLE lt_swwwihead
***        WHERE top_wi_id = lv_top_id
***        AND wi_text  = lv_workitem_text
***        AND wi_cd = lv_wi_cd
***        AND wi_ct = lv_wi_ct
***        AND wi_type = text-032.                         "W-Dialog Work Item; Represents a Single-Step Task

***      LOOP AT lt_swwwihead
***        INTO ls_swwwihead
***        WHERE wi_stat = text-033.                       "COMPLETED.
***
***        ADD 1 TO lv_no_of_completed.
***
***      ENDLOOP.
***
***      ADD 1 TO lv_no_of_completed.


        "'' Edited by sebin  15/07/2014

        CLEAR ls_wf_temp_cuont.

        SELECT SINGLE * "completed
          FROM /inowits/wf_coun
          INTO ls_wf_temp_cuont  "lv_no_of_completed
         WHERE transid    EQ lv_trans_id   AND
               app_id     EQ lv_app_id     AND
               gen_type   EQ lv_gen_type   AND
               gen_field  EQ lv_gen_filed  AND
               gen_field2 EQ lv_gen_filed2 AND
               lvl        EQ lv_level.

        IF sy-subrc NE 0.                              " If no records exists, adding record to the table (First time)

        ENDIF.

        ADD 1 TO ls_wf_temp_cuont-completed.             " counting the currently processing agent too

        MOVE ls_wf_temp_cuont-completed TO lv_no_of_completed.

        "................code ends here....................................................................

        IF lv_no_of_completed EQ ls_level_def-min_appr."    if equal means this is the final approver in this level
*                                                       Then complete the further Workitems and do next level process
          MOVE TEXT-000 TO lv_flag_next_level.             "X
          MOVE TEXT-000 TO lv_flag_complete_all.

        ELSE.

          UPDATE /inowits/m_trans
          SET status = c_02                               "02-Inprogress
          WHERE transid = lv_trans_id.

        ENDIF.

      ENDIF.

      MOVE lv_level        TO ls_wf_temp_cuont-lvl.

    ENDIF.

    IF lv_flag_next_level EQ TEXT-000.                    "If X-process the next level

* Check whether current level is final level or not
      DESCRIBE TABLE lt_level_flow LINES lv_tot_no_of_level.

      READ TABLE lt_level_flow
      INTO ls_level_flow
      WITH KEY lvl = lv_level.

      IF sy-subrc EQ 0.
        "Normal process
      ELSE.
        CLEAR sy-tabix. "Workflow initiated agent submitted agein
      ENDIF.

      IF sy-tabix NE lv_tot_no_of_level.  "if final level(Approver) means just complete the workitem

* Get next level detials
        ADD 1 TO sy-tabix.

        READ TABLE lt_level_flow
        INTO ls_level_flow
        INDEX sy-tabix.

        MOVE ls_level_flow-lvl TO lv_level.

        CLEAR ls_level_def.

        READ TABLE lt_level_def
        INTO ls_level_def
        WITH KEY lvl = lv_level.

        IF sy-subrc EQ 0.

          IF ls_level_def-type_lvl NE lv_last_lvl_type.

            ls_container-value =  TEXT-001.                   "E-EXIT
            ev_is_next_lvl = TEXT-000."'X'.

          ELSE.
            ls_container-value =  TEXT-030.                   "C-Continue
          ENDIF.

          ls_container-element = TEXT-031.                    "LOOP_CON.

          APPEND ls_container TO lt_con_new.
          CLEAR ls_container.

          IF ls_level_def-type EQ c_01.                       "01-Sequential

            SORT lt_role ASCENDING BY lvl role.

            CLEAR ls_role.

            READ TABLE lt_role
            INTO ls_role
            WITH KEY lvl = lv_level
                 is_appr = TEXT-000.                           "X.

            IF sy-subrc EQ 0.

              ls_container-element = TEXT-013.                 "AGENT.

              CONCATENATE TEXT-014 ls_role-agent               "US
              INTO  ls_container-value.

              APPEND ls_container TO lt_con_new.
              CLEAR ls_container.

              ls_container-element = TEXT-015.                "ROLE.
              ls_container-value   = ls_role-role.            "Current agent

              APPEND ls_container TO lt_con_new.
              CLEAR ls_container.

            ENDIF.

          ELSE.  "Parallel

            LOOP AT lt_role INTO ls_role
                            WHERE lvl = lv_level
                            AND is_appr = TEXT-000.          "X.

              ls_container-element = TEXT-013.               "AGENT.

              CONCATENATE TEXT-014 ls_role-agent             "US
              INTO  ls_container-value.

              APPEND ls_container TO lt_con_new.
              CLEAR ls_container.

            ENDLOOP.

          ENDIF.

        ENDIF.

*   Workflow type
        ls_container-value   =  ls_level_def-type.
        ls_container-element = TEXT-019.                  "WF_TYPE.   "( Sequential or Parallel )

        APPEND ls_container TO lt_con_new.
        CLEAR ls_container.

*   Current level

        ls_container-element = TEXT-016.                  "LEVEL.
        ls_container-value   =  lv_level.

        APPEND ls_container TO lt_con_new.
        CLEAR ls_container.

      ELSE. "final approval

        UPDATE /inowits/m_trans
         SET status    = c_03                             "03-Completed
         WHERE transid = lv_trans_id.

        ls_container-value   =  TEXT-001.                 "E.
        ls_container-element = TEXT-031.                  "LOOP_CON.

        APPEND ls_container TO lt_con_new.
        CLEAR ls_container.

      ENDIF.

    ENDIF.

* Work flow initiated details
    ls_container-value   =  lv_initiated_role.
    ls_container-element = TEXT-034.                      "LV_INITIATED_ROLE.

    APPEND ls_container TO lt_con_new.
    CLEAR ls_container.

    ls_container-value   =  space.
    ls_container-element = TEXT-035.                       "LV_APPR_SKIP.

    APPEND ls_container TO lt_con_new.
    CLEAR ls_container.

* Condition for Return to Reviewer
    ls_container-value   =  space.
    ls_container-element = TEXT-036.                        "LV_GOTO_REVIEWER.

    APPEND ls_container TO lt_con_new.
    CLEAR ls_container.

    ls_container-value   =  space.
    ls_container-element = TEXT-037.                        "LV_GOTO_INIT.

    APPEND ls_container TO lt_con_new.
    CLEAR ls_container.

*   Work item text
    ls_container-element = TEXT-023.                         "WORKITEM_TEXT_INIT.
    ls_container-value   =  iv_workitem_text.

    APPEND ls_container TO lt_con_new.
    CLEAR ls_container.

    ls_container-element = TEXT-024.                        "WORKITEM_TEXT_REVIEW.
    ls_container-value   =  iv_workitem_text.

    APPEND ls_container TO lt_con_new.
    CLEAR ls_container.

    ls_container-element = TEXT-025.                        "WORKITEM_TEXT_APPR.
    ls_container-value   =  iv_workitem_text.

    APPEND ls_container TO lt_con_new.
    CLEAR ls_container.

    "Testing Please delete this comment section
    ls_container-element = 'Remind_Mailid'.               "WORKITEM_TEXT_APPR
    ls_container-value   =  'Reminding@gmail.com'.

    APPEND ls_container TO lt_container.
    CLEAR ls_container.
    "Delete up to here


* Next level Approval agent details
    LOOP AT lt_con_new INTO ls_container
                         WHERE element = TEXT-013.          "AGENT.

      CLEAR ls_agent.

      SPLIT ls_container-value AT TEXT-014                  "US
      INTO lv_text ls_agent.

      APPEND ls_agent TO et_agent.

*Get mail id's
      lv_user_id = ls_agent.

      CALL METHOD /inowits/cl_wf=>get_mail_id
        EXPORTING
          iv_user_id = lv_user_id
        IMPORTING
          ev_mail_id = lv_mail_id.

      ls_mail_id = lv_mail_id  .

      APPEND ls_mail_id TO et_mail_id.
      CLEAR ls_mail_id.

    ENDLOOP.

*Get External person mail id's
    LOOP AT  lt_role INTO ls_role
                     WHERE lvl = lv_level
                     AND is_appr NE TEXT-000.              "X.

      IF ls_role-agent IS NOT INITIAL. "This is External person or approver with user id

        lv_user_id = ls_role-agent.

        CALL METHOD /inowits/cl_wf=>get_mail_id
          EXPORTING
            iv_user_id = lv_user_id
          IMPORTING
            ev_mail_id = lv_mail_id.

        ls_mail_id = lv_mail_id  .

      ELSEIF ls_role-mail_id IS NOT INITIAL. "This is External person with mail id
        MOVE ls_role-mail_id  TO ls_mail_id.
      ENDIF.

      IF ls_mail_id IS NOT INITIAL.

        APPEND ls_mail_id TO et_mail_id.
        CLEAR ls_mail_id.

      ENDIF.

    ENDLOOP.

    CALL FUNCTION 'SAP_WAPI_WRITE_CONTAINER'
      EXPORTING
        workitem_id                  = lv_top_id
        overwrite_tables_simple_cont = TEXT-000         "X
      TABLES
        simple_container             = lt_con_new
        message_lines                = et_message.

    READ TABLE et_message
    INTO ls_message
    WITH KEY msg_type = TEXT-001.                       "E- Error Check

    IF sy-subrc NE 0.

      WAIT UP TO 2 SECONDS.

      CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
        EXPORTING
          wait = TEXT-000.                             "X.

      DATA lv_uname TYPE syuname.

      MOVE iv_uname TO lv_uname.

      CALL FUNCTION 'SAP_WAPI_WORKITEM_COMPLETE'
        EXPORTING
          workitem_id   = iv_workitem_id
          actual_agent  = lv_uname
        TABLES
          message_lines = et_message.
      READ TABLE et_message INTO DATA(ls_msg) WITH KEY msg_type = 'E'.
      IF sy-subrc EQ 0.

        CALL FUNCTION 'SAP_WAPI_WORKITEM_COMPLETE'
          EXPORTING
            workitem_id   = iv_workitem_id
          TABLES
            message_lines = et_message.

      ENDIF.

      DATA lv_level_text TYPE /inowits/level_text.

      READ TABLE lt_role INTO DATA(ls_role2) WITH KEY agent = iv_uname
                                                      lvl   = lv_level.
      IF sy-subrc EQ 0.
        MOVE ls_role2-level_text TO lv_level_text.
      ENDIF.

      IF lv_level_text IS NOT INITIAL.

        LOOP AT lt_role  INTO ls_role1 WHERE level_text EQ lv_level_text.
          APPEND ls_role1 TO lt_role1.
          CLEAR ls_role1.
        ENDLOOP.

        DELETE lt_role1 WHERE agent EQ iv_uname.

        SELECT * FROM swwwihead
                 INTO TABLE lt_swwwihead
                 WHERE top_wi_id EQ lv_top_id
                 AND wi_id     NE iv_workitem_id
                 AND wi_type   EQ text-032
                 AND ( wi_stat EQ text-038
                  OR   wi_stat EQ text-040
                  OR   wi_stat EQ text-041 ).
        IF sy-subrc EQ 0.

          SELECT * FROM swwuserwi
                     INTO TABLE @DATA(lt_user)
                     FOR ALL ENTRIES IN @lt_swwwihead
                     WHERE wi_id = @lt_swwwihead-wi_id.

          DATA lv_agent TYPE syuname.

          LOOP AT lt_swwwihead INTO ls_swwwihead.

            READ TABLE lt_user INTO DATA(ls_user) WITH KEY wi_id = ls_swwwihead-wi_id.
            IF sy-subrc EQ 0.
              lv_agent = ls_user-user_id.
            ENDIF.
            READ TABLE lt_role1 INTO ls_role1 WITH KEY agent = ls_user-user_id.
            IF sy-subrc NE 0.
              CONTINUE.
            ENDIF.

            IF lv_agent IS INITIAL.
              lv_agent = iv_uname.
            ENDIF.

            CLEAR lt_message.

            CALL FUNCTION 'SAP_WAPI_WORKITEM_COMPLETE'
              EXPORTING
                workitem_id   = ls_swwwihead-wi_id
                actual_agent  = lv_agent
              TABLES
                message_lines = lt_message.

            CLEAR lv_agent.

          ENDLOOP.
        ENDIF.

      ENDIF.


      " Added by sebin 15/07/2014..............................

      IF et_message IS NOT INITIAL.

        READ TABLE et_message
        TRANSPORTING NO FIELDS
        WITH KEY msg_type = c_e.

        IF sy-subrc NE 0.

          IF lv_wf_type EQ c_01.                             "01-Sequential

            ADD 1 TO ls_wf_temp_cuont-completed.             " counting the currently processing agent too

          ENDIF.

          MOVE lv_trans_id     TO ls_wf_temp_cuont-transid.
          MOVE lv_app_id       TO ls_wf_temp_cuont-app_id.
          MOVE lv_gen_type     TO ls_wf_temp_cuont-gen_type.
          MOVE lv_gen_filed    TO ls_wf_temp_cuont-gen_field.
          MOVE lv_gen_filed2   TO ls_wf_temp_cuont-gen_field2.

          MODIFY /inowits/wf_coun FROM ls_wf_temp_cuont.            " Updating completed agents counts

        ENDIF.

      ENDIF.

      "" code ends here 15/07/2014..............................


      IF lv_flag_complete_all EQ TEXT-000.            "X-Flag to complete other  Workitem Id

        READ TABLE et_message
        INTO ls_message
        WITH KEY msg_type = TEXT-001.                 "E-Error Check

        IF sy-subrc NE 0.

          SELECT *
            FROM swwwihead
            INTO TABLE lt_swwwihead
            WHERE top_wi_id EQ lv_top_id
              AND wi_id     NE iv_workitem_id
              AND wi_type   EQ text-032                         "W-Dialog Work Item; Represents a Single-Step Task
              AND ( wi_stat EQ text-038                         " READY
               OR   wi_stat EQ text-040                         " STARTED - In process
               OR   wi_stat EQ text-041 ).                      " WAITING

          IF sy-subrc EQ 0.
            SELECT * FROM swwuserwi
                       INTO TABLE lt_user
                       FOR ALL ENTRIES IN lt_swwwihead
                       WHERE wi_id = lt_swwwihead-wi_id.


            LOOP AT lt_swwwihead INTO ls_swwwihead.

              READ TABLE lt_user INTO ls_user WITH KEY wi_id = ls_swwwihead-wi_id.
              IF sy-subrc EQ 0.
                lv_agent = ls_user-user_id.
              ENDIF.

              IF lv_agent IS INITIAL.

                lv_agent = iv_uname.

              ENDIF.
              CLEAR lt_message.

              CALL FUNCTION 'SAP_WAPI_WORKITEM_COMPLETE'
                EXPORTING
                  workitem_id   = ls_swwwihead-wi_id
                  actual_agent  = lv_agent
                TABLES
                  message_lines = lt_message.

              CLEAR lv_agent.

            ENDLOOP.

          ENDIF.

          WAIT UP TO 2 SECONDS.

          CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
            EXPORTING
              wait = TEXT-000.                             "X.

        ENDIF.

      ENDIF.

    ENDIF.

  ENDMETHOD.


METHOD sendback.

*H**************************************************************************************
*H CLASS NAME       : /INOWITS/CL_WF                                                   *
*H METHOD NAME      : SENDBACK                                                         *
*H DESCRIPTION      : Sendback the request                                             *
*H AUTHOR           : Sathishkumar A                                                   *
*H CREATE DATE      : Dec 26,2012                                                      *
*H TRANSACTION CODE : SE24                                                             *
*H Package          : /INOWITS/MDM                                                     *
*H Company          : Inowits Technologies                                             *
*H**************************************************************************************
*& CHANGE HISTORY   :                                                                  *
*& CHANGE LOG    DATE          CHANGED BY     CHANGE REQUEST            DESCRIPTION    *
*&                                                                                     *
*&                                                                                     *
*&**************************************************************************************

  TYPES : BEGIN OF ty_level_flow,
            lvl TYPE /inowits/wf_def-lvl,
          END OF ty_level_flow.

  DATA lt_swwwihead             TYPE TABLE OF     swwwihead.
  DATA ls_swwwihead             TYPE              swwwihead.

  DATA lt_container             TYPE TABLE OF     swr_cont.
  DATA lt_con_new               TYPE TABLE OF     swr_cont.
  DATA ls_container             TYPE              swr_cont.

  DATA ls_level_def             TYPE              /inowits/wf_def.
  DATA lt_level_def             TYPE TABLE OF     /inowits/wf_def.

  DATA ls_level_flow            TYPE              ty_level_flow.
  DATA lt_level_flow            TYPE TABLE OF     ty_level_flow.

  DATA lt_msg                   TYPE TABLE OF     swr_messag.

  DATA ls_role                  TYPE              /inowits/wf_role.
  DATA lt_role                  TYPE TABLE OF     /inowits/wf_role.

  DATA ls_agent                 TYPE LINE OF      /inowits/m_agent_tt.
  DATA lv_app_id                TYPE              /inowits/wf_app_id.
  DATA lv_trans_id              TYPE              /inowits/transid.

  DATA lv_appcation_id          TYPE              /inowits/m_trans-app_id.

  DATA ls_message               TYPE              swr_messag.
  DATA lv_text                  TYPE              string.
  DATA lv_index                 TYPE              i.
  DATA lv_role                  TYPE              /inowits/wf_role_name.

  DATA lv_top_id                TYPE              swr_struct-workitemid.
  DATA lv_wf_type               TYPE              /inowits/wf_type.
  DATA lv_level                 TYPE              /inowits/wf_level.
  DATA lv_role_fm               TYPE              /inowits/role_id.
  DATA lv_initiated_agent       TYPE              sww_aagent.

  DATA ls_mail_id               TYPE LINE OF      /inowits/m_mail_id_tt.
  DATA lv_user_id               TYPE              bapibname-bapibname.
  DATA lv_mail_id               TYPE              string.

  DATA lv_last_type_level.
  DATA lv_curr_type_level.
  DATA lv_flag_prev_lvl.

  CONSTANTS c_01                TYPE              string VALUE '01'.
  CONSTANTS c_02                TYPE              string VALUE '02'.
  CONSTANTS c_04                TYPE              string VALUE '04'.

  CLEAR lv_top_id.

  SELECT SINGLE top_wi_id
     FROM swwwihead
     INTO lv_top_id
     WHERE wi_id =  iv_workitem_id.

  IF sy-subrc EQ 0.

    CLEAR lv_initiated_agent.

    SELECT SINGLE wi_aagent
      FROM swwwihead
      INTO lv_initiated_agent
      WHERE top_wi_id = lv_top_id.

*Mail id
    CALL METHOD /inowits/cl_wf=>get_mail_id
      EXPORTING
        iv_user_id = lv_initiated_agent
      IMPORTING
        ev_mail_id = ev_initiator_mail_id.

  ENDIF.

  SELECT *                                          "Complete Remaining Open items
     FROM swwwihead
     INTO TABLE lt_swwwihead
     WHERE top_wi_id = lv_top_id
     AND wi_stat = text-038                         "READY
     AND wi_type = text-032.                        "W-Dialog Work Item; Represents a Single-Step Task

  CALL FUNCTION 'SAP_WAPI_READ_CONTAINER'           " Read Container Value
    EXPORTING
      workitem_id      = lv_top_id
    TABLES
      simple_container = lt_container
      message_lines    = et_message.

*   Application id
  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = TEXT-018.                      "APP_ID.

  MOVE  ls_container-value TO lv_app_id.

* transation id
  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element =  TEXT-017.                     "TRANS_ID.

  MOVE  ls_container-value TO lv_trans_id.

*   Workflow type
  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = TEXT-019.                      "WF_TYPE

  MOVE  ls_container-value TO lv_wf_type.

*   last level
  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = TEXT-016.                       "LEVEL.

  MOVE  ls_container-value TO lv_level.

*     Last role no
  CLEAR ls_container.

  READ TABLE lt_container INTO ls_container
  WITH KEY element = TEXT-015.                       "ROLE.

  MOVE  ls_container-value TO lv_role.

*  Level Definition
  LOOP AT lt_container
    INTO ls_container
   WHERE element = TEXT-027.                            "LEVEL_DEFINITION.

    MOVE ls_container-value TO ls_level_def.

    APPEND ls_level_def TO lt_level_def.
    CLEAR ls_level_def.

  ENDLOOP.

*  Approver details -Role
  LOOP AT lt_container
    INTO ls_container
   WHERE element = TEXT-028.                             "ROLE_DETAILS.

    MOVE ls_container-value TO ls_role.

    APPEND ls_role TO lt_role.
    CLEAR ls_role.

  ENDLOOP.

*  Level flow details
  LOOP AT lt_container
    INTO ls_container
   WHERE element = TEXT-026.                             "LEVEL_FLOW.

    MOVE ls_container-value TO ls_level_flow-lvl.

    APPEND ls_level_flow TO lt_level_flow.
    CLEAR ls_level_flow.

  ENDLOOP.

  lv_appcation_id = lv_app_id.
  lv_role_fm      = lv_role.

  CALL FUNCTION '/INOWITS/M_TRANSID_UPDATE' " FM to Update Transaction Id
    EXPORTING
      iv_trans_id = lv_trans_id
      iv_app_id   = lv_appcation_id
      iv_role_id  = lv_role_fm
      iv_level    = lv_level
      iv_status   = TEXT-039.                    "S-Sendback

* Get Last type of level
  CLEAR ls_level_def.

  READ TABLE lt_level_def
  INTO ls_level_def
  WITH KEY lvl = lv_level.

  IF sy-subrc EQ 0.
    MOVE ls_level_def-type_lvl TO lv_last_type_level.
  ENDIF.

  IF lv_wf_type EQ c_02.                       "02-Parallel

    MOVE TEXT-000 TO lv_flag_prev_lvl.          "X

  ELSE.  "Sequential

    SORT lt_role DESCENDING BY lvl role .

    CLEAR ls_role.

*Get Pervious Role
    LOOP AT lt_role INTO ls_role WHERE lvl EQ lv_level
                                  AND role LT lv_role
                                  AND is_appr = TEXT-000.   "X.
      EXIT.
    ENDLOOP.

    IF sy-subrc NE 0.

      MOVE TEXT-000 TO lv_flag_prev_lvl.                  "X

    ELSE."same level and return to previous user

      ls_container-element = TEXT-015.                    "ROLE.
      ls_container-value   = ls_role-role.

      APPEND ls_container TO lt_con_new.
      CLEAR ls_container.

      ls_container-element = TEXT-013.                  "AGENT.

      CONCATENATE TEXT-014 ls_role-agent                "US
      INTO  ls_container-value.

      APPEND ls_container TO lt_con_new.
      CLEAR ls_container.

      ls_container-value   =  TEXT-030.               "C-Continue
      ls_container-element = TEXT-031.                "LOOP_CON.

      APPEND ls_container TO lt_con_new.
      CLEAR ls_container.

    ENDIF.

  ENDIF.


  IF lv_flag_prev_lvl EQ TEXT-000.                    "X-Return to previous level

*Get Previous level
    CLEAR ls_level_flow.

    READ TABLE lt_level_flow
        INTO ls_level_flow
        WITH KEY lvl = lv_level.

    IF sy-subrc EQ 0.

**      MOVE sy-tabix TO lv_index.
**      SUBTRACT 1 FROM lv_index .
**
      MOVE 0 TO lv_index.

      IF lv_index EQ 0. "Sendback to Workflow Initiated person

        IF lv_initiated_agent IS NOT INITIAL.

          ls_container-element = TEXT-013.              "AGENT.

          CONCATENATE TEXT-014 lv_initiated_agent       "US
          INTO  ls_container-value.

          APPEND ls_container TO lt_con_new.
          CLEAR ls_container.

          ls_container-element = TEXT-016.              "LEVEL.
          ls_container-value   = TEXT-029.               "L0-Initiated person

          APPEND ls_container TO lt_con_new.
          CLEAR ls_container.

          IF lv_last_type_level EQ TEXT-011.            "I-Initiator

            ls_container-value   =  TEXT-030.           "C-Continue
            ls_container-element = TEXT-031.            "LOOP_CON.

            APPEND ls_container TO lt_con_new.
            CLEAR ls_container.

          ELSE. "Reviewer ( BOM and Block related app )

            ls_container-value   =  TEXT-001.           "E-Exit
            ls_container-element = TEXT-031.            "LOOP_CON.

            APPEND ls_container TO lt_con_new.
            CLEAR ls_container.

            ls_container-value   =  TEXT-000.           "X.
            ls_container-element = TEXT-035.            "LV_APPR_SKIP.

            APPEND ls_container TO lt_con_new.
            CLEAR ls_container.

* Condition for Return to Reviewer
            ls_container-value   =  space.
            ls_container-element = TEXT-036.            "LV_GOTO_REVIEWER.

            APPEND ls_container TO lt_con_new.
            CLEAR ls_container.

            ls_container-value   =  TEXT-000.           "X.
            ls_container-element = TEXT-037.            "LV_GOTO_INIT.

            APPEND ls_container TO lt_con_new.
            CLEAR ls_container.

            ls_container-value   =  TEXT-000.           "X.
            ls_container-element = TEXT-012.            "LV_INIT.

            APPEND ls_container TO lt_con_new.
            CLEAR ls_container.

          ENDIF.

        ENDIF.

      ELSE."Sendback to previous level

        CLEAR ls_level_flow.

        READ TABLE lt_level_flow
            INTO ls_level_flow
            INDEX lv_index.

        IF sy-subrc EQ 0.

* Get pervious type of level
          CLEAR ls_level_def.

          READ TABLE lt_level_def
          INTO ls_level_def
          WITH KEY lvl = ls_level_flow-lvl.

          IF sy-subrc EQ 0.

            MOVE ls_level_def-lvl      TO lv_level.
            MOVE ls_level_def-type_lvl TO lv_curr_type_level.

            IF ls_level_def-type EQ c_01.                       "01-Sequential

              SORT lt_role DESCENDING BY lvl role.

              CLEAR ls_role.

              READ TABLE lt_role
              INTO ls_role
              WITH KEY lvl = lv_level
                   is_appr = TEXT-000."X.

              IF sy-subrc EQ 0.

                ls_container-element = TEXT-013.              "AGENT.

                CONCATENATE TEXT-014 ls_role-agent            "US
                INTO  ls_container-value.

                APPEND ls_container TO lt_con_new.
                CLEAR ls_container.

                ls_container-element = TEXT-015.                "ROLE.
                ls_container-value   = ls_role-role.          "Current agent

                APPEND ls_container TO lt_con_new.
                CLEAR ls_container.

              ENDIF.

            ELSE.  "Parallel

              LOOP AT lt_role INTO ls_role
                              WHERE lvl = lv_level
                              AND is_appr = TEXT-000."X.

                ls_container-element = TEXT-013.              "AGENT.

                CONCATENATE TEXT-014 ls_role-agent            "US
                INTO  ls_container-value.

                APPEND ls_container TO lt_con_new.
                CLEAR ls_container.

              ENDLOOP.

            ENDIF.

*   Workflow type
            ls_container-value   =  ls_level_def-type.
            ls_container-element = TEXT-019.                  "WF_TYPE.   "( Sequential or Parallel )

            APPEND ls_container TO lt_con_new.
            CLEAR ls_container.

*   Current level
            ls_container-element = TEXT-016.                  "LEVEL.
            ls_container-value   =  lv_level.

            APPEND ls_container TO lt_con_new.
            CLEAR ls_container.

            IF lv_curr_type_level EQ lv_last_type_level.

              ls_container-value   =  TEXT-030.                 "C-Continue
              ls_container-element = TEXT-031.                  "LOOP_CON.

              APPEND ls_container TO lt_con_new.
              CLEAR ls_container.

            ELSE.

              ev_is_next_lvl = TEXT-000.                        "X.

              ls_container-value   =  TEXT-001.                  "E-EXIT
              ls_container-element = TEXT-031.                  "LOOP_CON.

              APPEND ls_container TO lt_con_new.
              CLEAR ls_container.

              IF lv_curr_type_level EQ TEXT-011.                "I-Reviewer to Initiator

                ls_container-value   =  TEXT-000.               "X
                ls_container-element = TEXT-035.                "LV_APPR_SKIP.

                APPEND ls_container TO lt_con_new.
                CLEAR ls_container.

                ls_container-value   =  TEXT-000.               "X
                ls_container-element = TEXT-037.                "LV_GOTO_INIT.

                APPEND ls_container TO lt_con_new.
                CLEAR ls_container.

                ls_container-value   =  space.
                ls_container-element = TEXT-036.                "LV_GOTO_REVIEWER.

                APPEND ls_container TO lt_con_new.
                CLEAR ls_container.

              ELSEIF lv_curr_type_level EQ TEXT-006.            "R-Approver to Reviewer

*         Condition for Return to Reviewer
                ls_container-value   =  TEXT-000.                "X.
                ls_container-element = TEXT-036.                 "LV_GOTO_REVIEWER.

                APPEND ls_container TO lt_con_new.
                CLEAR ls_container.

              ENDIF.

            ENDIF.

          ENDIF.

        ENDIF.

      ENDIF.

    ENDIF.

  ENDIF.

*   Work item text
  ls_container-element = TEXT-023.                         "WORKITEM_TEXT_INIT.
  ls_container-value   =  iv_workitem_text.

  APPEND ls_container TO lt_con_new.
  CLEAR ls_container.

  ls_container-element = TEXT-024.                        "WORKITEM_TEXT_REVIEW.
  ls_container-value   =  iv_workitem_text.

  APPEND ls_container TO lt_con_new.
  CLEAR ls_container.

  ls_container-element = TEXT-025.                        "WORKITEM_TEXT_APPR.
  ls_container-value   =  iv_workitem_text.

  APPEND ls_container TO lt_con_new.
  CLEAR ls_container.

*Approval agent details
  LOOP AT lt_con_new INTO ls_container
                       WHERE element = TEXT-013.          "AGENT.

    CLEAR ls_agent.

    SPLIT ls_container-value AT TEXT-014                  "US
    INTO lv_text ls_agent.

    APPEND ls_agent TO et_agent.

*Get mail id's
    lv_user_id = ls_agent.

    CALL METHOD /inowits/cl_wf=>get_mail_id
      EXPORTING
        iv_user_id = lv_user_id
      IMPORTING
        ev_mail_id = lv_mail_id.

    ls_mail_id = lv_mail_id  .

    APPEND ls_mail_id TO et_mail_id.
    CLEAR ls_mail_id.

  ENDLOOP.

*Get External person mail id's
  LOOP AT  lt_role INTO ls_role
                   WHERE lvl = lv_level
                   AND is_appr NE TEXT-000."X.

    IF ls_role-agent IS NOT INITIAL. "This is External person or approver with user id

      lv_user_id = ls_role-agent.

      CALL METHOD /inowits/cl_wf=>get_mail_id
        EXPORTING
          iv_user_id = lv_user_id
        IMPORTING
          ev_mail_id = lv_mail_id.

      ls_mail_id = lv_mail_id  .

    ELSEIF ls_role-mail_id IS NOT INITIAL. "This is External person with mail id
      MOVE ls_role-mail_id  TO ls_mail_id.
    ENDIF.

    IF ls_mail_id IS NOT INITIAL.

      APPEND ls_mail_id TO et_mail_id.
      CLEAR ls_mail_id.

    ENDIF.

  ENDLOOP.


  DELETE lt_con_new WHERE element IS INITIAL.
  CALL FUNCTION 'SAP_WAPI_WRITE_CONTAINER'
    EXPORTING
      workitem_id                  = lv_top_id
      overwrite_tables_simple_cont = TEXT-000 "X
    TABLES
      simple_container             = lt_con_new
      message_lines                = et_message.

  READ TABLE et_message
  INTO ls_message
  WITH KEY msg_type = TEXT-001."E.

  IF sy-subrc NE 0.

    WAIT UP TO 2 SECONDS.

    CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
      EXPORTING
        wait = TEXT-000. "X.


    UPDATE /inowits/m_trans
    SET status    = c_04"04-SendBack
    WHERE transid = lv_trans_id.

    SELECT * FROM swwuserwi
               INTO TABLE @DATA(lt_user)
               FOR ALL ENTRIES IN @lt_swwwihead
               WHERE wi_id = @lt_swwwihead-wi_id.

    DATA lv_agent TYPE syuname.

    LOOP AT lt_swwwihead INTO ls_swwwihead.

      READ TABLE lt_user INTO DATA(ls_user) WITH KEY wi_id = ls_swwwihead-wi_id.
      IF sy-subrc EQ 0.
        lv_agent = ls_user-user_id.
      ENDIF.

      IF lv_agent IS INITIAL.

        lv_agent = sy-uname.

      ENDIF.
      CLEAR lt_msg.

      CALL FUNCTION 'SAP_WAPI_WORKITEM_COMPLETE'
        EXPORTING
          workitem_id   = ls_swwwihead-wi_id
          actual_agent  = lv_agent
        TABLES
          message_lines = lt_msg.

      CLEAR lv_agent.

    ENDLOOP.


**    LOOP AT lt_swwwihead INTO ls_swwwihead.
**
**      CALL FUNCTION 'SAP_WAPI_WORKITEM_COMPLETE'
**        EXPORTING
**          workitem_id = ls_swwwihead-wi_id.
**
**    ENDLOOP.

    DELETE FROM /inowits/wf_coun
          WHERE transid    EQ lv_trans_id   AND
                app_id     EQ lv_app_id.    " AND
    "                lvl        EQ lv_level.
  ENDIF.

ENDMETHOD.


  METHOD send_sla_mail.

    DATA lv_message          TYPE            string.
    DATA lv_uname            TYPE            string.
    DATA lv_transid          TYPE            /inowits/transid.
    DATA lv_subject          TYPE            string.
    DATA lv_lines            TYPE            string.
    DATA lv_msg              TYPE            string.
    DATA maildata            TYPE           sodocchgi1.
    DATA lt_mailbody         TYPE TABLE OF  solisti1.
    DATA lt_mailhead         TYPE TABLE OF  solisti1.
    DATA lt_mailrec          TYPE TABLE OF  somlrec90.
    DATA lt_mailcont         TYPE TABLE OF  solisti1.
    DATA ls_mailcont         LIKE LINE OF   lt_mailcont.
    DATA ls_mailrec          LIKE LINE OF   lt_mailrec.
    DATA ls_mailhead         LIKE LINE OF   lt_mailhead.
    DATA ls_mailbody         LIKE LINE OF   lt_mailbody.
    DATA lt_pack             TYPE TABLE OF  sopcklsti1.
    DATA ls_pack             TYPE           sopcklsti1.

    DATA lv_user_id          TYPE              bapibname-bapibname.
    DATA lv_mail_id          TYPE              string.

    SELECT SINGLE a~transid,
                  a~app_id,
                  a~status,
                  a~end_date,
                  a~user_id,
                  a~top_wi_id,
                  b~name_text FROM /inowits/m_trans AS a
                              INNER JOIN v_usr_name AS b ON a~user_id EQ b~bname
                              INTO @DATA(ls_trans)
                              WHERE transid EQ @iv_transid.
    IF sy-subrc EQ 0.

      SELECT a~wi_id,
             b~user_id FROM swwwihead AS a
                       INNER JOIN swwuserwi AS b ON a~wi_id EQ b~wi_id
                       INTO TABLE @DATA(lt_wi_id)
                       WHERE a~top_wi_id EQ @ls_trans-top_wi_id
                       AND a~wi_stat EQ 'READY'.
      IF sy-subrc EQ 0.
        SELECT bname,
               name_text FROM  v_usr_name
                         INTO TABLE @DATA(lt_uname)
                         FOR ALL ENTRIES IN @lt_wi_id
                         WHERE bname EQ @lt_wi_id-user_id.

        LOOP AT lt_uname INTO DATA(ls_uname).

          IF lv_uname IS INITIAL.
            MOVE ls_uname-name_text TO lv_uname.
          ELSE.
            CONCATENATE lv_uname
                        ls_uname-name_text
                        INTO lv_uname SEPARATED BY ','.
          ENDIF.

          MOVE ls_uname-bname TO lv_user_id.

          CALL METHOD /inowits/cl_wf=>get_mail_id
            EXPORTING
              iv_user_id = lv_user_id
            IMPORTING
              ev_mail_id = lv_mail_id.

          ls_mailrec-receiver = lv_mail_id.
          ls_mailrec-rec_type = 'U'.
          APPEND ls_mailrec TO lt_mailrec.
          CLEAR ls_mailrec.
        ENDLOOP.
      ENDIF.

      CLEAR ls_mailcont.
      ls_mailcont-line = '<!DOCTYPE html><html><head>'.
      APPEND ls_mailcont TO lt_mailcont.

      CLEAR ls_mailcont.
      ls_mailcont-line = '<body>'.
      APPEND ls_mailcont TO lt_mailcont.

      CLEAR ls_mailcont.
      ls_mailcont-line = 'Dear Sir/Madam,<br>'.
      APPEND ls_mailcont TO lt_mailcont.

      CLEAR ls_mailcont.
      ls_mailcont-line = '<br>'.
      APPEND ls_mailcont TO lt_mailcont.

      CLEAR ls_mailcont.

      MOVE iv_transid TO lv_transid.
      SHIFT lv_transid LEFT DELETING LEADING '0'.

      IF ls_trans-app_id EQ 'MC'.

        CONCATENATE 'Escalation mail - Mat. Creation, T ID:'
                    lv_transid
                    INTO lv_subject SEPARATED BY space.

        CONCATENATE 'This is an escalation mail to you of mat. creation req. '
                    'with ref. to transid'
                    lv_transid
                    'raised by' ls_trans-name_text
                    'Pending for approval with'
                    lv_uname
                    INTO lv_message SEPARATED BY space.

        CLEAR ls_mailcont.
        ls_mailcont-line = lv_message.
        APPEND ls_mailcont TO lt_mailcont.

      ELSEIF ls_trans-app_id EQ 'ME'.

        CONCATENATE 'Escalation mail - Mat. Extension, T ID:'
                    lv_transid
                    INTO lv_subject SEPARATED BY space.

        CONCATENATE 'This is an escalation mail to you of mat. extension req. '
                    'with ref. to transid'
                    lv_transid
                    'raised by' ls_trans-name_text
                    'Pending for approval with'
                    lv_uname
                    INTO lv_message SEPARATED BY space.

        CLEAR ls_mailcont.
        ls_mailcont-line = lv_message.
        APPEND ls_mailcont TO lt_mailcont.

      ELSEIF ls_trans-app_id EQ 'MX'.

        CONCATENATE 'Escalation mail - Mat. Change, T ID:'
                    lv_transid
                    INTO lv_subject SEPARATED BY space.

      ELSEIF ls_trans-app_id EQ 'MMC'.

        CONCATENATE 'Escalation mail - Mat. Mass Creation, T ID:'
                    lv_transid
                    INTO lv_subject SEPARATED BY space.

        CONCATENATE 'This is an escalation mail to you of mat. mass creation req. '
                    'with ref. to transid'
                    lv_transid
                    'raised by' ls_trans-name_text
                    'Pending for approval with'
                    lv_uname
                    INTO lv_message SEPARATED BY space.

        CLEAR ls_mailcont.
        ls_mailcont-line = lv_message.
        APPEND ls_mailcont TO lt_mailcont.

      ELSEIF ls_trans-app_id EQ 'MMX'.

        CONCATENATE 'Escalation mail - Mat. Mass Change, T ID:'
                    lv_transid
                    INTO lv_subject SEPARATED BY space.

        CONCATENATE 'This is an escalation mail to you of mat. mass change req. '
                    'with ref. to transid'
                    lv_transid
                    'raised by' ls_trans-name_text
                    'Pending for approval with'
                    lv_uname
                    INTO lv_message SEPARATED BY space.

        CLEAR ls_mailcont.
        ls_mailcont-line = lv_message.
        APPEND ls_mailcont TO lt_mailcont.

      ENDIF.


      ls_mailcont-line = '<br>'.
      APPEND ls_mailcont TO lt_mailcont.

      ls_mailcont-line = '<br>'.
      APPEND ls_mailcont TO lt_mailcont.

      ls_mailcont-line = '<br>'.
      APPEND ls_mailcont TO lt_mailcont.

      CLEAR lv_msg.
      CONCATENATE  cl_abap_char_utilities=>vertical_tab
              'Thank you,<br>'
               INTO lv_msg SEPARATED BY space.
      ls_mailcont-line = lv_msg.
      APPEND ls_mailcont TO lt_mailcont.

      ls_mailcont-line = 'SAP.<br>'.
      APPEND ls_mailcont TO lt_mailcont.

      ls_mailcont-line = '<br>'.
      APPEND ls_mailcont TO lt_mailcont.

      ls_mailcont-line = '<br>'.
      APPEND ls_mailcont TO lt_mailcont.

      ls_mailcont-line = '<br>'.
      APPEND ls_mailcont TO lt_mailcont.

      ls_mailcont-line = 'This is auto generated mail. pelase do not reply<br>'.
      APPEND ls_mailcont TO lt_mailcont.

      CLEAR maildata.
      CLEAR lv_lines.

      DESCRIBE TABLE lt_mailcont LINES lv_lines.
      CLEAR ls_mailcont.
      READ TABLE lt_mailcont INTO ls_mailcont INDEX lv_lines.
      maildata-doc_size = ( lv_lines - 1 ) * 255 + strlen( ls_mailcont ).
      CONDENSE maildata-doc_size NO-GAPS.

      DESCRIBE TABLE lt_mailcont LINES ls_pack-body_num.

************************************************************************

      DATA ls_recipents TYPE /inowits/mail.

      MOVE sy-langu   TO maildata-obj_langu.
      MOVE lv_subject TO maildata-obj_descr.

      MOVE 'HTM' TO  ls_pack-doc_type.
      MOVE space TO  ls_pack-transf_bin.
      MOVE '1'   TO  ls_pack-head_start.
      MOVE '0'   TO  ls_pack-head_num.
      MOVE '1'   TO  ls_pack-body_start.
      APPEND ls_pack TO lt_pack.

      CALL FUNCTION 'SO_NEW_DOCUMENT_ATT_SEND_API1'
        EXPORTING
          document_data              = maildata
          put_in_outbox              = 'X'
          commit_work                = 'X'
        TABLES
          packing_list               = lt_pack
*         OBJECT_HEADER              = mailhead
*         CONTENTS_BIN               =
          contents_txt               = lt_mailcont
*         CONTENTS_HEX               =
*         OBJECT_PARA                =
*         OBJECT_PARB                =
          receivers                  = lt_mailrec
        EXCEPTIONS
          too_many_receivers         = 1
          document_not_sent          = 2
          document_type_not_exist    = 3
          operation_no_authorization = 4
          parameter_error            = 5
          x_error                    = 6
          enqueue_error              = 7
          OTHERS                     = 8.
      IF sy-subrc NE 0.

      ENDIF.

    ENDIF.
  ENDMETHOD.


METHOD start.

*H**************************************************************************************
*H CLASS NAME       : /INOWITS/CL_WF                                                   *
*H METHOD NAME      : START                                                            *
*H DESCRIPTION      : Start the Workflow                                               *
*H AUTHOR           : Sathishkumar A                                                   *
*H CREATE DATE      : Dec 26,2012                                                      *
*H TRANSACTION CODE : SE24                                                             *
*H Package          : /INOWITS/MDM                                                     *
*H Company          : Inowits Technologies                                             *
*H**************************************************************************************
*& CHANGE HISTORY   :                                                                  *
*& CHANGE LOG    DATE          CHANGED BY     CHANGE REQUEST            DESCRIPTION    *
*&                                                                                     *
*&                                                                                     *
*&**************************************************************************************

************************************************************************
*----------------------------------------------------------------------*
* Description   : Include Open item process in Vendor Unblock Process  *
*                                                                      *
* CR/Solman CD  : 4100004010                                           *
* Creation date : 12-09-2022                                           *
* IT Functional : Sandip Das                                           *
* Author        : Anirban Raut                                         *
* Transport Req : EDSK989021                                           *
*----------------------------------------------------------------------*
* Change Tag    : "++IT_Fcommon:12-09-2022:CD-4100004010               *
*               : "--IT_Fcommon:12-09-2022:CD-4100004010               *
*----------------------------------------------------------------------*
************************************************************************

************************************************************************
*----------------------------------------------------------------------*
* Description   : Mail issue for Contract creation                     *
*                                                                      *
* CR/Solman CD  : 4100004216                                           *
* Creation date : 16-03-2023                                           *
* IT Functional : Subham Ghosh                                         *
* Author        : Anirban Raut                                         *
* Transport Req : EDSK991377                                           *
*----------------------------------------------------------------------*
* Change Tag    : "++IT_Fcommon:16-03-2023:CD-4100004216               *
*----------------------------------------------------------------------*
************************************************************************
************************************************************************
*----------------------------------------------------------------------*
* Description   : Checking product is already assigned with cost center*
*                 or not, if assigned then it will not flow to L1 level*
*                                                                      *
* CR/Solman CD  : 4100004298                                           *
* Creation date : 24-04-2023                                           *
* IT Functional : Subhankar Dasgupta                                   *
* Author        : Raktim Mandal                                        *
* Transport Req : EDSK991864                                           *
*----------------------------------------------------------------------*
* Change Tag    : "++IT_FCOMMON:24-04-2023:4100004298                  *
*                                                                      *
*----------------------------------------------------------------------*
************************************************************************


  "++IT_Fcommon:16-03-2023:CD-4100004216
  DATA lt_f_mail TYPE TABLE OF /inowits/f_mail.
  DATA ls_f_mail TYPE /inowits/f_mail.
  "++IT_Fcommon:16-03-2023:CD-4100004216

  DATA ls_message     TYPE              swr_messag.
  DATA lv_task        TYPE              swr_struct-task.

  DATA ls_container   TYPE              swr_cont.
  DATA lt_container   TYPE TABLE OF     swr_cont.

  DATA ls_level_def   TYPE              /inowits/wf_def.
  DATA lt_level_def   TYPE TABLE OF     /inowits/wf_def.

  DATA ls_role        TYPE              /inowits/wf_role.
  DATA lt_role        TYPE TABLE OF     /inowits/wf_role.
  DATA lv_error_flag.
  DATA lv_curr_level  TYPE              /inowits/wf_level.
  DATA lv_reviewer_skip TYPE            char1.
  DATA lv_appr_skip TYPE            char1."++IT_FCOMMON:24-04-2023:4100004298

  DATA lv_app_id      TYPE              /inowits/m_trans-app_id.
  DATA lv_role_id     TYPE              /inowits/role_id.

  DATA ls_agent       TYPE LINE OF      /inowits/m_agent_tt.
  DATA lv_empty       TYPE              string.

  DATA ls_mail_id     TYPE LINE OF      /inowits/m_mail_id_tt.
  DATA lv_user_id     TYPE              bapibname-bapibname.
  DATA lv_mail_id     TYPE              string.

  DATA lv_count       TYPE              int4 VALUE IS INITIAL.
  DATA lv_role_count  TYPE i.

  CONSTANTS c_01      TYPE              string VALUE '01'.

  DATA lv_uname TYPE sy-uname.

  IF iv_uname IS INITIAL.
    MOVE sy-uname TO lv_uname.
  ELSE.
    MOVE iv_uname TO lv_uname.
  ENDIF.

  IF  iv_app_id IS INITIAL.                            "Check for Application Id is initial or not

    MOVE TEXT-001 TO ls_message-msg_type.              "E
    MOVE TEXT-003 TO ls_message-line.                  "Application ID is required

    APPEND ls_message TO et_message.
    CLEAR ls_message.

  ELSE.

*  Translate values to upper case.
    TRANSLATE iv_app_id     TO UPPER CASE.
    TRANSLATE iv_gen_type   TO UPPER CASE.
    TRANSLATE iv_gen_field  TO UPPER CASE.
    TRANSLATE iv_gen_field2 TO UPPER CASE.
    TRANSLATE iv_gen_field3 TO UPPER CASE.
    TRANSLATE iv_gen_field4 TO UPPER CASE.

    CLEAR lv_task.

    SELECT SINGLE value
      FROM /inowits/wf_key                            "Key vlaue table
      INTO lv_task
     WHERE app_id    = iv_app_id                      "Application ID
       AND key_name  = text-004                       "WF_ID-Workflow id
       AND active    = text-000.                      "X- Is active

    IF lv_task IS INITIAL.                            "Check for Task is initial

      MOVE TEXT-001 TO ls_message-msg_type.           "E
      MOVE TEXT-002 TO ls_message-line.               "Workflow ID does not exist

      APPEND ls_message TO et_message.
      CLEAR ls_message.

      MOVE TEXT-000 TO lv_error_flag.                 "X-Indicator for Error Flag

    ELSE.

      CONDENSE lv_task NO-GAPS.

    ENDIF.


    SELECT *                                          "All the fields are required
      FROM /inowits/wf_def                            "Level Definition Table
      INTO TABLE lt_level_def
     WHERE app_id      = iv_app_id                    " Application Id
       AND gen_type    = iv_gen_type                  " General Type
       AND gen_field   = iv_gen_field                 " Generic Field1
       AND gen_field2  = iv_gen_field2                " Generic Field2
*       AND gen_field3  = iv_gen_field3                " Generic Field3 "COMMENTED BY ABINAS (27.03.2025)
*       AND gen_field4  = iv_gen_field4                " Generic Field4 "COMMENTED BY ABINAS (27.03.2025) FOLLOW BY METHOD MAT_START
       AND active      = text-000.                    "X- Is active

*****************************STARTED BY ABINASH (19.03.2025)************************************************
    IF lt_level_def IS NOT INITIAL AND iv_gen_field3 IS NOT INITIAL .
*      DATA lv_count      TYPE i.
      lv_count = 0.
      LOOP AT lt_level_def INTO DATA(wa_level_def) WHERE gen_field3 = iv_gen_field3.
        lv_count = 1.
        EXIT.
      ENDLOOP.

      IF lv_count > 0 .
        DELETE lt_level_def WHERE gen_field3 = ''.
        DELETE lt_level_def WHERE gen_field3 <> iv_gen_field3.
      ELSE.
        DELETE lt_level_def WHERE gen_field3 <> ''.
      ENDIF.
    ELSE.                                                     "Added By Abinash (23.04.2025)
      DELETE lt_level_def WHERE gen_field3 <> iv_gen_field3.  "Added By Abinash (23.04.2025)
    ENDIF.
*******************************ENDED BY ABINASH (19.03.2025)**********************************************
*    IF sy-subrc EQ 0.
    IF lt_level_def IS NOT INITIAL.
      "++IT_Fcommon:12-09-2022:CD-4100004010
      IF iv_app_id = 'VU'.
*        IF iv_open_item IS INITIAL. "Commented By Abinash (05.07.2025)
          IF iv_open_item IS INITIAL AND ( iv_gen_field3 = '03' OR iv_gen_field3 IS INITIAL ). "Added By Abinash (05.07.2025)
            DELETE lt_level_def WHERE lvl = 'L1'.
          ENDIF.
        ENDIF.
        "++IT_Fcommon:12-09-2022:CD-4100004010
        "++IT_FCOMMON:24-04-2023:4100004298
        IF iv_app_id = 'PH' AND assign_costcenter IS INITIAL.
          DELETE lt_level_def WHERE lvl = 'L2'.
          lv_appr_skip = 'X'.
        ENDIF.
        "++IT_FCOMMON:24-04-2023:4100004298
        IF iv_app_id EQ 'PC' OR
           iv_app_id EQ 'PX' OR
           iv_app_id EQ 'PM' OR
           iv_app_id EQ 'PXX'.
          IF iv_pir_wf NE 'EI'.
            DELETE lt_level_def WHERE pir_type EQ 'EI'.
          ENDIF.
          IF iv_pir_wf NE 'ED'.
            DELETE lt_level_def WHERE pir_type EQ 'ED'.
          ENDIF.
          IF iv_pir_wf NE 'NI'.
            DELETE lt_level_def WHERE pir_type EQ 'NI'.
          ENDIF.
          IF iv_pir_wf NE 'ND'.
            DELETE lt_level_def WHERE pir_type EQ 'ND'.
          ENDIF.
        ENDIF.


        READ TABLE lt_level_def
        TRANSPORTING NO FIELDS
        WITH KEY type_lvl = TEXT-006.                   "R-Reviewer Details

        IF  sy-subrc NE 0 .
          lv_reviewer_skip = 'X'."added by vishali for reviewer skip
        ELSE.
          lv_reviewer_skip = ''.

*        MOVE text-001 TO ls_message-msg_type.         "E
*        MOVE text-005 TO ls_message-line.             "Please maintain Reviewer role
*
*        APPEND ls_message TO et_message.
*        CLEAR ls_message.
*
*        MOVE text-000 TO lv_error_flag.               "X- Indicator for Error Flag

        ENDIF.
        IF lv_appr_skip IS INITIAL."++IT_FCOMMON:24-04-2023:4100004298
          READ TABLE lt_level_def
          TRANSPORTING NO FIELDS
          WITH KEY type_lvl = TEXT-007.                   "A-Approver Details

          IF  sy-subrc NE 0 .

            MOVE TEXT-001 TO ls_message-msg_type.         "E
            MOVE TEXT-008 TO ls_message-line.             "Please maintain Approver role

            APPEND ls_message TO et_message.
            CLEAR ls_message.

            MOVE TEXT-000 TO lv_error_flag.                "X- Indicator for Error Flag

          ENDIF.
        ENDIF.
      ELSE.

        MOVE TEXT-001 TO ls_message-msg_type.            "E
        MOVE TEXT-009 TO ls_message-line.                "Workflow not maintained for this combination

        APPEND ls_message TO et_message.
        CLEAR ls_message.

        MOVE TEXT-000 TO lv_error_flag.                  "X- Indicator for Error Flag

      ENDIF.

      IF iv_app_id EQ 'VC' OR iv_app_id EQ 'VX' OR iv_app_id EQ 'VE'.                                " Vendor Workflow Based on Department
        CLEAR lv_count.
        IF iv_legal EQ 'X'.
          lv_count = lv_count + 1 .
        ENDIF.
        IF iv_account EQ 'X'.
          lv_count = lv_count + 1 .
        ENDIF.
        IF iv_department EQ 'X'.
          lv_count = lv_count + 1 .
        ENDIF.

        READ TABLE lt_level_def INTO ls_level_def WITH KEY type_lvl = 'R'.

        SELECT DISTINCT COUNT(*) "MG
           FROM /inowits/wf_role
           INTO lv_role_count
           WHERE app_id      = iv_app_id                    " Application Id
           AND gen_type    = iv_gen_type                  " General Type
           AND gen_field   = iv_gen_field                 " Generic Field1
           AND gen_field2  = iv_gen_field2                " Generic Field2
           AND gen_field3  = iv_gen_field3                " Generic Field3
           AND gen_field4  = iv_gen_field4                " Generic Field4
           AND active      = text-000
           AND is_appr     = text-000
           AND lvl         = ls_level_def-lvl
           AND agent       NE ' '.

        IF sy-subrc EQ 0.
          DATA(lv_index) = sy-tabix .
          IF lv_count EQ '1' AND lv_count LE lv_role_count.
            MOVE '01' TO ls_level_def-max_role.
            MOVE '01' TO ls_level_def-min_appr.
          ELSEIF lv_count EQ '2' AND lv_count LE lv_role_count.
            MOVE '02' TO ls_level_def-max_role.
            MOVE '02' TO ls_level_def-min_appr.
          ELSEIF lv_count EQ '3' AND lv_count LE lv_role_count.
            MOVE '03' TO ls_level_def-max_role.
            MOVE '03' TO ls_level_def-min_appr.
          ENDIF.
          MODIFY lt_level_def FROM ls_level_def INDEX lv_index TRANSPORTING max_role min_appr.
        ENDIF.
      ENDIF.

      IF iv_app_id EQ 'MX'.

        SELECT *
               FROM /inowits/m_selv
               INTO TABLE @DATA(lt_view1)
               WHERE transid EQ @iv_trans_id.
        IF sy-subrc EQ 0 AND lt_view1 IS NOT INITIAL.


          LOOP AT lt_level_def INTO ls_level_def WHERE type_lvl = 'R'.

            SELECT DISTINCT agent
               FROM /inowits/wf_role
               INTO TABLE @DATA(lt_role1)
               WHERE app_id      = @iv_app_id                    " Application Id
               AND gen_type    = @iv_gen_type                  " General Type
               AND gen_field   = @iv_gen_field                 " Generic Field1
               AND gen_field2  = @iv_gen_field2                " Generic Field2
               AND gen_field3  = @iv_gen_field3                " Generic Field3
               AND gen_field4  = @iv_gen_field4                " Generic Field4
               AND active      = @text-000
               AND is_appr     = @text-000
               AND lvl         = @ls_level_def-lvl
               AND agent       NE ' '.

            SELECT DISTINCT agent
               FROM /inowits/wf_lvl
               INTO TABLE @DATA(lt_level1)
               FOR ALL ENTRIES IN @lt_view1
               WHERE view_name EQ @lt_view1-view_name
               AND  app_id      = @iv_app_id                    " Application Id
               AND gen_type    = @iv_gen_type                  " General Type
               AND gen_field   = @iv_gen_field                 " Generic Field1
               AND gen_field2  = @iv_gen_field2                " Generic Field2
               AND gen_field3  = @iv_gen_field3                " Generic Field3
               AND gen_field4  = @iv_gen_field4                " Generic Field4
               AND active      = @text-000
               AND lvl         = @ls_level_def-lvl
               AND agent NE ' '.

            LOOP AT lt_level1 INTO DATA(ls_level1).
              READ TABLE lt_role1 INTO DATA(ls_role1) WITH KEY agent = ls_level1-agent.
              IF sy-subrc NE 0.
                DELETE lt_level1 WHERE agent EQ ls_level1-agent.
              ENDIF.
            ENDLOOP.

            DESCRIBE TABLE lt_level1 LINES lv_count.

            DATA(lv_index1) = sy-tabix .
            IF lv_count EQ '1'.
              MOVE '01' TO ls_level_def-max_role.
              MOVE '01' TO ls_level_def-min_appr.
            ELSEIF lv_count EQ '2'.
              MOVE '02' TO ls_level_def-max_role.
              MOVE '02' TO ls_level_def-min_appr.
            ELSEIF lv_count EQ '3'.
              MOVE '03' TO ls_level_def-max_role.
              MOVE '03' TO ls_level_def-min_appr.
            ELSEIF lv_count EQ '4'.
              MOVE '04' TO ls_level_def-max_role.
              MOVE '04' TO ls_level_def-min_appr.
            ELSEIF lv_count EQ '5'.
              MOVE '05' TO ls_level_def-max_role.
              MOVE '05' TO ls_level_def-min_appr.
            ELSEIF lv_count EQ '6'.
              MOVE '06' TO ls_level_def-max_role.
              MOVE '06' TO ls_level_def-min_appr.
            ELSEIF lv_count EQ '7'.
              MOVE '07' TO ls_level_def-max_role.
              MOVE '07' TO ls_level_def-min_appr.
            ELSEIF lv_count EQ '8'.
              MOVE '08' TO ls_level_def-max_role.
              MOVE '08' TO ls_level_def-min_appr.
            ELSEIF lv_count EQ '9'.
              MOVE '09' TO ls_level_def-max_role.
              MOVE '09' TO ls_level_def-min_appr.
            ENDIF.
            MODIFY lt_level_def FROM ls_level_def INDEX lv_index1 TRANSPORTING max_role min_appr.
            CLEAR ls_level_def.
            CLEAR lv_count.
            CLEAR lt_level1.
          ENDLOOP.
        ENDIF.
      ENDIF.

      SELECT *                                          "All the fields are required
      FROM /inowits/wf_role                             "Level Role  Assignment
      INTO TABLE lt_role
      WHERE app_id    = iv_app_id
      AND gen_type    = iv_gen_type
      AND gen_field   = iv_gen_field
      AND gen_field2  = iv_gen_field2
*    AND gen_field3  = iv_gen_field3 "COMMENTED BY ABINAS (27.03.2025)
*    AND gen_field4  = iv_gen_field4 "COMMENTED BY ABINAS (27.03.2025)
      AND active      = text-000  "X
      AND end_date    GE sy-datum.

**********************************STARTED BY ABINASH (12.02.205)*******************************************
      IF lt_role IS NOT INITIAL AND iv_gen_field3 IS NOT INITIAL.
        lv_count = 0.
        LOOP AT lt_role INTO DATA(wa_role) WHERE gen_field3 = iv_gen_field3.
          lv_count = 1.
          EXIT.
        ENDLOOP.

        IF lv_count > 0.
          DELETE lt_role WHERE gen_field3 = ''.
          DELETE lt_role WHERE gen_field3 <> iv_gen_field3.
        ELSE.
          DELETE lt_role WHERE gen_field3 <> ''.
        ENDIF.
      ELSE.                                               "Added By Abinash (23.04.2025)
        DELETE lt_role WHERE gen_field3 <> iv_gen_field3. "Added By Abinash (23.04.2025)
      ENDIF.
**    ""Added By Abinash (06.01.2026)
**    IF iv_app_id = 'VU'.
**      IF iv_open_item IS INITIAL AND iv_gen_field3 = '03'.
**        DELETE lt_role WHERE lvl = 'L1'.
**      ENDIF.
**    ENDIF.
**********************************ENDED BY ABINASH (12.02.205)*******************************************
*    IF sy-subrc NE 0.
      IF lt_role IS INITIAL.
        IF lv_appr_skip IS NOT INITIAL."++IT_FCOMMON:24-04-2023:4100004298
          DELETE lt_role WHERE lvl = 'L2'.
        ENDIF.

        MOVE TEXT-001 TO ls_message-msg_type.          "E
        MOVE TEXT-010 TO ls_message-line.              "Please maintain Role Assignment details

        APPEND ls_message TO et_message.
        CLEAR ls_message.

        MOVE TEXT-000 TO lv_error_flag.                "X- Indicator for Error Flag

      ENDIF.

      IF lv_count NE 0.
        IF  iv_app_id EQ 'VC' OR iv_app_id EQ 'VX' OR iv_app_id EQ 'VE'.                          " Vendor Workflow Based on Department
          IF iv_legal NE 'X'.
            DELETE lt_role WHERE dept EQ '0010'.
          ENDIF.
          IF iv_account NE 'X'.
            DELETE lt_role WHERE dept EQ '0009'.
          ENDIF.
          IF iv_department NE 'X'.
            DELETE lt_role WHERE dept EQ  iv_gen_field2.
          ENDIF.
        ENDIF.
      ENDIF.



      IF lv_error_flag NE TEXT-000                     "X
      AND iv_simulate  NE TEXT-000.                    "X- Check for Error flag and simulation indicator

*Mail id
        CALL METHOD /inowits/cl_wf=>get_mail_id
          EXPORTING
            iv_user_id = sy-uname
          IMPORTING
            ev_mail_id = ev_initiator_mail_id.

        "++IT_Fcommon:16-03-2023:CD-4100004216
        IF iv_app_id EQ 'CMC' OR
           iv_app_id EQ 'CMX'.
          SELECT *
                 FROM /inowits/f_mail
                 INTO TABLE lt_f_mail
                 WHERE app_id EQ iv_app_id
                   AND gen_type EQ iv_gen_type
                   AND gen_field EQ iv_gen_field
                   AND gen_field2 EQ iv_gen_field2.
          IF sy-subrc = 0.
            LOOP AT lt_f_mail INTO ls_f_mail.
              MOVE ls_f_mail-mail TO lv_mail_id.
              ls_mail_id = lv_mail_id  .
              APPEND ls_mail_id TO et_mail_id.
              CLEAR ls_mail_id.
            ENDLOOP.
          ENDIF.
        ENDIF.
        "++IT_Fcommon:16-03-2023:CD-4100004216

        SORT lt_level_def ASCENDING BY type_lvl lvl.
        SORT lt_role      ASCENDING BY lvl role.

        CLEAR ls_level_def.

        READ TABLE lt_level_def
        INTO ls_level_def
        WITH KEY type_lvl = TEXT-011.                  "I-Initiatior

        IF sy-subrc EQ 0.
          ls_container-value =  TEXT-000.              "X- Initiator process is required
        ELSE.

          ev_is_next_lvl = TEXT-000.                   "X

          ls_container-value =  space.                 " Initiator process is not required

          IF lv_reviewer_skip EQ 'X'. " Changed By Jerald
            READ TABLE lt_level_def
                            INTO ls_level_def
                            WITH KEY type_lvl = 'A'.                "A-Approver
          ELSE.
            READ TABLE lt_level_def
                 INTO ls_level_def
                 WITH KEY type_lvl = TEXT-006.                "R-Reviewer
          ENDIF.
        ENDIF.

        ls_container-element = TEXT-012.               "LV_INIT

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

        IF ls_level_def-type EQ c_01.                  " '01' for Sequential Process and '02' for Parallel Process

          CLEAR ls_role.

          READ TABLE lt_role
          INTO ls_role
          WITH KEY lvl = ls_level_def-lvl
                  is_appr = TEXT-000.                 "X

          IF sy-subrc EQ 0.

            ls_container-element = TEXT-013.          "AGENT

            CONCATENATE TEXT-014 ls_role-agent        "US
            INTO  ls_container-value.

            APPEND ls_container TO lt_container.
            CLEAR ls_container.

            ls_container-element = TEXT-015.           "ROLE
            ls_container-value   = ls_role-role.       "Current agent

            APPEND ls_container TO lt_container.
            CLEAR ls_container.


          ENDIF.

        ELSE."Parallel Process

          "added by vathsala
          DATA lt_level TYPE TABLE OF /inowits/wf_lvl.
          DATA ls_level TYPE   /inowits/wf_lvl.
          DATA lt_view TYPE TABLE OF  /inowits/m_selv.
          DATA ls_view TYPE           /inowits/m_selv.

          IF iv_app_id EQ 'MX'.
            SELECT *
                   FROM /inowits/m_selv
                   INTO TABLE lt_view
                   WHERE transid EQ iv_trans_id.
            IF sy-subrc EQ 0 AND lt_view IS NOT INITIAL.

              SELECT *
                 FROM /inowits/wf_lvl
                 INTO TABLE lt_level
                 FOR ALL ENTRIES IN lt_view
                 WHERE view_name EQ lt_view-view_name
                 AND  app_id      = iv_app_id                    " Application Id
                 AND gen_type    = iv_gen_type                  " General Type
                 AND gen_field   = iv_gen_field                 " Generic Field1
                 AND gen_field2  = iv_gen_field2                " Generic Field2
                 AND gen_field3  = iv_gen_field3                " Generic Field3
                 AND gen_field4  = iv_gen_field4                " Generic Field4
                 AND active      = text-000.   .

              LOOP AT lt_role INTO ls_role.

                READ TABLE lt_level INTO ls_level WITH KEY agent = ls_role-agent.
                IF sy-subrc NE 0.

                  DELETE lt_role WHERE agent = ls_role-agent.

                ENDIF.
              ENDLOOP.


            ENDIF.

          ENDIF.
          "

          LOOP AT lt_role
            INTO ls_role
           WHERE lvl = ls_level_def-lvl
            AND is_appr = TEXT-000.                   "X

            ls_container-element = TEXT-013.          "AGENT

            CONCATENATE TEXT-014 ls_role-agent        "US
            INTO  ls_container-value.

            APPEND ls_container TO lt_container.
            CLEAR ls_container.

          ENDLOOP.

        ENDIF.

*   Current level
        lv_curr_level = ls_level_def-lvl.

        ls_container-element = TEXT-016.              "LEVEL
        ls_container-value   = ls_level_def-lvl.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

*  Transaction id
        ls_container-element = TEXT-017.              "TRANS_ID
        ls_container-value   = iv_trans_id.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

*   Application id
        ls_container-element = TEXT-018.              "APP_ID
        ls_container-value   = iv_app_id.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

*   Workflow type
        ls_container-value   =  ls_level_def-type.
        ls_container-element = TEXT-019.              "WF_TYPE( Sequential or Parallel )

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

*  Generic Type
        ls_container-element = TEXT-020.              "GEN_TYPE
        ls_container-value   = ls_level_def-gen_type.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

*   Generic filed1
        ls_container-element = TEXT-021.               "GEN_FIELD
        ls_container-value  = ls_level_def-gen_field.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

*   Generic Field2
        ls_container-element = TEXT-022.               "GEN_FIELD2
        ls_container-value   = ls_level_def-gen_field2.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

        "Added by koushik on 21.3.2017 for genfield3
*   Generic Field3
        ls_container-element = TEXT-045.               "GEN_FIELD3
        ls_container-value   = ls_level_def-gen_field3.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.
        "Ends
*   Work item text
        ls_container-element = TEXT-023.               "WORKITEM_TEXT_INIT
        ls_container-value   =  iv_workitem_text.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

        ls_container-element = TEXT-024.               "WORKITEM_TEXT_REVIEW
        ls_container-value   =  iv_workitem_text.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

        ls_container-element = TEXT-025.               "WORKITEM_TEXT_APPR
        ls_container-value   =  iv_workitem_text.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

        IF iv_extend_type IS NOT INITIAL.

          ls_container-element = 'EXTEND_TYPE'.               "EXTEND_TYPE
          ls_container-value   =  iv_extend_type.

          APPEND ls_container TO lt_container.
          CLEAR ls_container.

        ENDIF.


        "Testing Please delete this comment section
        ls_container-element = 'Remind_Mailid'.               "WORKITEM_TEXT_APPR
        ls_container-value   =  'Reminding@gmail.com'.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

*   reviewer skip
*     ls_container-element = 'lv_reviewer_skip'.              "Reviewer Skip
        ls_container-element = 'LV_REVIEWER_SKIP'.              "Reviewer Skip
        ls_container-value   = lv_reviewer_skip.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

*   Approver skip
        ls_container-element = 'LV_APPR_SKIP'.              "Approver Skip"++IT_FCOMMON:24-04-2023:4100004298
        ls_container-value   = lv_appr_skip.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

        "Delete up to here
        SORT lt_level_def ASCENDING BY type_lvl lvl.

*   workflow Flow order
        LOOP AT lt_level_def
          INTO ls_level_def
         WHERE type_lvl EQ TEXT-011.                    " I-Initiator Details

          ls_container-element = TEXT-026.              "LEVEL_FLOW
          ls_container-value   =  ls_level_def-lvl.     "Initiator level

          APPEND ls_container TO lt_container.
          CLEAR ls_container.

        ENDLOOP.

        LOOP AT lt_level_def
          INTO ls_level_def
          WHERE type_lvl EQ TEXT-006.                   "R- Reviewer Details

          ls_container-element = TEXT-026.              "LEVEL_FLOW
          ls_container-value   =  ls_level_def-lvl.     "Reviewer level

          APPEND ls_container TO lt_container.
          CLEAR ls_container.

        ENDLOOP.

        LOOP AT lt_level_def
          INTO ls_level_def
          WHERE type_lvl EQ TEXT-007.                    "A- Approver Details

          ls_container-element = TEXT-026.               "LEVEL_FLOW
          ls_container-value   =  ls_level_def-lvl.      "Approver level

          APPEND ls_container TO lt_container.
          CLEAR ls_container.

        ENDLOOP.

*  Level Definition
        LOOP AT lt_level_def INTO ls_level_def.

          ls_container-element = TEXT-027.              "LEVEL_DEFINITION
          ls_container-value   = ls_level_def.

          APPEND ls_container TO lt_container.
          CLEAR ls_container.

        ENDLOOP.

*  Approver details
        LOOP AT lt_role
          INTO   ls_role.

          ls_container-element = TEXT-028.              "ROLE_DETAILS
          ls_container-value   = ls_role.

          APPEND ls_container TO lt_container.
          CLEAR ls_container.

        ENDLOOP.

*Approval agent details
        LOOP AT lt_container
          INTO ls_container
         WHERE element = TEXT-013.                     "AGENT

          CLEAR ls_agent.

          SPLIT ls_container-value AT TEXT-014         "US
          INTO lv_empty ls_agent.

          APPEND ls_agent TO et_agent.

*Get mail id's
          lv_user_id = ls_agent.

          CALL METHOD /inowits/cl_wf=>get_mail_id
            EXPORTING
              iv_user_id = lv_user_id
            IMPORTING
              ev_mail_id = lv_mail_id.

          ls_mail_id = lv_mail_id  .

          APPEND ls_mail_id TO et_mail_id.
          CLEAR ls_mail_id.

        ENDLOOP.

*Get External person mail id's
        LOOP AT  lt_role INTO ls_role
                         WHERE lvl = lv_curr_level
                         AND is_appr NE TEXT-000.      "X

          IF ls_role-agent IS NOT INITIAL.             "This is External person or approver with user id

            lv_user_id = ls_role-agent.

            CALL METHOD /inowits/cl_wf=>get_mail_id
              EXPORTING
                iv_user_id = lv_user_id
              IMPORTING
                ev_mail_id = lv_mail_id.

            ls_mail_id = lv_mail_id  .

          ELSEIF ls_role-mail_id IS NOT INITIAL.       "This is External person with mail id
            MOVE ls_role-mail_id  TO ls_mail_id.
          ENDIF.

          IF ls_mail_id IS NOT INITIAL.

            APPEND ls_mail_id TO et_mail_id.
            CLEAR ls_mail_id.

          ENDIF.

        ENDLOOP.

        CALL FUNCTION 'SAP_WAPI_START_WORKFLOW'        " FM to start Workflow
          EXPORTING
            task            = lv_task
            user            = lv_uname
          IMPORTING
            workitem_id     = ev_workitem_id
          TABLES
            input_container = lt_container
            message_lines   = et_message.

        CLEAR ls_message.

        READ TABLE et_message
        INTO ls_message
        WITH KEY msg_type = TEXT-001.                 "E- Error Detail

        IF sy-subrc NE 0.

          lv_app_id = iv_app_id.
          lv_role_id = lv_uname.

          CALL FUNCTION '/INOWITS/M_TRANSID_UPDATE' " FM to update the L0 details
            EXPORTING
              iv_trans_id  = iv_trans_id
              iv_app_id    = lv_app_id
              iv_role_id   = lv_role_id
              iv_level     = TEXT-029                "L0-ALWAYS L0 ONLY
              iv_top_wi_id = ev_workitem_id
              iv_uname     = lv_uname
*             iv_type_lvl  =
              iv_status    = TEXT-011.               "I-Initiated person

        ENDIF.

      ENDIF.

    ENDIF.

  ENDMETHOD.


METHOD start11.

*H**************************************************************************************
*H CLASS NAME       : /INOWITS/CL_WF                                                   *
*H METHOD NAME      : START                                                            *
*H DESCRIPTION      : Start the Workflow                                               *
*H AUTHOR           : Sathishkumar A                                                   *
*H CREATE DATE      : Dec 26,2012                                                      *
*H TRANSACTION CODE : SE24                                                             *
*H Package          : /INOWITS/MDM                                                     *
*H Company          : Inowits Technologies                                             *
*H**************************************************************************************
*& CHANGE HISTORY   :                                                                  *
*& CHANGE LOG    DATE          CHANGED BY     CHANGE REQUEST            DESCRIPTION    *
*&                                                                                     *
*&                                                                                     *
*&**************************************************************************************

  DATA ls_message     TYPE              swr_messag.
  DATA lv_task        TYPE              swr_struct-task.

  DATA ls_container   TYPE              swr_cont.
  DATA lt_container   TYPE TABLE OF     swr_cont.

  DATA ls_level_def   TYPE              /inowits/wf_def.
  DATA lt_level_def   TYPE TABLE OF     /inowits/wf_def.

  DATA lv_reviewer_skip  TYPE boolean.

  DATA ls_role        TYPE              /inowits/wf_role.
  DATA lt_role        TYPE TABLE OF     /inowits/wf_role.
  DATA lv_error_flag.
  DATA lv_curr_level  TYPE              /inowits/wf_level.

  DATA lv_app_id      TYPE              /inowits/m_trans-app_id.
  DATA lv_role_id     TYPE              /inowits/role_id.

  DATA ls_agent       TYPE LINE OF      /inowits/m_agent_tt.
  DATA lv_empty       TYPE              string.

  DATA ls_mail_id     TYPE LINE OF      /inowits/m_mail_id_tt.
  DATA lv_user_id     TYPE              bapibname-bapibname.
  DATA lv_mail_id     TYPE              string.

  "Added by Vikram on 3/July/15.
  DATA lt_agent_filter        TYPE TABLE OF     /inowits/wf_role.
  DATA ls_agent_filter        TYPE     /inowits/wf_role.
  "End.

  CONSTANTS c_01      TYPE              string VALUE '01'.

  IF  iv_app_id IS INITIAL.                            "Check for Application Id is initial or not

    MOVE TEXT-001 TO ls_message-msg_type.              "E
    MOVE TEXT-003 TO ls_message-line.                  "Application ID is required

    APPEND ls_message TO et_message.
    CLEAR ls_message.

  ELSE.

*  Translate values to upper case.
    TRANSLATE iv_app_id     TO UPPER CASE.
    TRANSLATE iv_gen_type   TO UPPER CASE.
    TRANSLATE iv_gen_field  TO UPPER CASE.
    TRANSLATE iv_gen_field2 TO UPPER CASE.

    CLEAR lv_task.

    SELECT SINGLE value
      FROM /inowits/wf_key                            "Key vlaue table
      INTO lv_task
     WHERE app_id    = iv_app_id                      "Application ID
       AND key_name  = text-004                       "WF_ID-Workflow id
       AND active    = text-000.                      "X- Is active

    IF lv_task IS INITIAL.                            "Check for Task is initial

      MOVE TEXT-001 TO ls_message-msg_type.           "E
      MOVE TEXT-002 TO ls_message-line.               "Workflow ID does not exist

      APPEND ls_message TO et_message.
      CLEAR ls_message.

      MOVE TEXT-000 TO lv_error_flag.                 "X-Indicator for Error Flag

    ELSE.

      CONDENSE lv_task NO-GAPS.

    ENDIF.

    SELECT *                                          "All the fields are required
      FROM /inowits/wf_def                            "Level Definition Table
      INTO TABLE lt_level_def
     WHERE app_id      = iv_app_id                    " Application Id
       AND gen_type    = iv_gen_type                  " General Type
       AND gen_field   = iv_gen_field                 " Generic Field1
       AND gen_field2  = iv_gen_field2                " Generic Field2
       AND active      = text-000.                    "X- Is active

    IF sy-subrc EQ 0.

      READ TABLE lt_level_def
      TRANSPORTING NO FIELDS
      WITH KEY type_lvl = TEXT-006.                   "R-Reviewer Details

      IF  sy-subrc NE 0 .
        lv_reviewer_skip = 'X'."added by vishali for reviewer skip
      ELSE.
        lv_reviewer_skip = ''.
      ENDIF.

      READ TABLE lt_level_def
      TRANSPORTING NO FIELDS
      WITH KEY type_lvl = TEXT-007.                   "A-Approver Details

      IF  sy-subrc NE 0 .

        MOVE TEXT-001 TO ls_message-msg_type.         "E
        MOVE TEXT-008 TO ls_message-line.             "Please maintain Approver role

        APPEND ls_message TO et_message.
        CLEAR ls_message.

        MOVE TEXT-000 TO lv_error_flag.                "X- Indicator for Error Flag

      ENDIF.

    ELSE.

      MOVE TEXT-001 TO ls_message-msg_type.            "E
      MOVE TEXT-009 TO ls_message-line.                "Please maintain Level definition details

      APPEND ls_message TO et_message.
      CLEAR ls_message.

      MOVE TEXT-000 TO lv_error_flag.                  "X- Indicator for Error Flag

    ENDIF.

    SELECT *                                          "All the fields are required
    FROM /inowits/wf_role                             "Level Role  Assignment
    INTO TABLE lt_role
    WHERE app_id    = iv_app_id
    AND gen_type    = iv_gen_type
    AND gen_field   = iv_gen_field
    AND gen_field2  = iv_gen_field2
    AND active      = text-000  "X
    AND end_date    GE sy-datum.

    "Added by Vikram on 6/July/15.

**      CALL METHOD /inowits/cl_wf=>dynamic_agent
**        EXPORTING
**          iv_cur_lvl    = lv_curr_level
**          iv_app_id     = iv_app_id
**          iv_gen_type   = iv_gen_type
**          iv_gen_field  = iv_gen_field
**          iv_gen_field2 = iv_gen_field2
**          iv_trans_id   = iv_trans_id
**        CHANGING
**          ct_def        = lt_level_def
**          ct_agent      = lt_role.

    IF sy-subrc NE 0.

      MOVE TEXT-001 TO ls_message-msg_type.          "E
      MOVE TEXT-010 TO ls_message-line.              "Please maintain Role Assignment details

      APPEND ls_message TO et_message.
      CLEAR ls_message.

      MOVE TEXT-000 TO lv_error_flag.                "X- Indicator for Error Flag

    ENDIF.

    IF lv_error_flag NE TEXT-000                     "X
    AND iv_simulate  NE TEXT-000.                    "X- Check for Error flag and simulation indicator

*Mail id
      CALL METHOD /inowits/cl_wf=>get_mail_id
        EXPORTING
          iv_user_id = sy-uname
        IMPORTING
          ev_mail_id = ev_initiator_mail_id.

      SORT lt_level_def ASCENDING BY type_lvl lvl.
      SORT lt_role      ASCENDING BY lvl role.

      CLEAR ls_level_def.

      READ TABLE lt_level_def
      INTO ls_level_def
      WITH KEY type_lvl = TEXT-011.                  "I-Initiatior

      IF sy-subrc EQ 0.
        ls_container-value =  TEXT-000.              "X- Initiator process is required
      ELSE.

        ev_is_next_lvl = TEXT-000.                   "X

        ls_container-value =  space.                 " Initiator process is not required

        ev_is_next_lvl = TEXT-000.                   "X

        ls_container-value =  space.                 " Initiator process is not required

        IF lv_reviewer_skip EQ 'X'. " Changed By Jerald
          READ TABLE lt_level_def
                          INTO ls_level_def
                          WITH KEY type_lvl = 'A'.                "A-Approver
        ELSE.
          READ TABLE lt_level_def
               INTO ls_level_def
               WITH KEY type_lvl = TEXT-006.                "R-Reviewer
        ENDIF.

      ENDIF.

      ls_container-element = TEXT-012.               "LV_INIT

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

      IF ls_level_def-type EQ c_01.                  " '01' for Sequential Process and '02' for Parallel Process

        CLEAR ls_role.

        READ TABLE lt_role
        INTO ls_role
        WITH KEY lvl = ls_level_def-lvl
                is_appr = TEXT-000.                 "X

        IF sy-subrc EQ 0.

          ls_container-element = TEXT-013.          "AGENT

          CONCATENATE TEXT-014 ls_role-agent        "US
          INTO  ls_container-value.

          APPEND ls_container TO lt_container.
          CLEAR ls_container.

          ls_container-element = TEXT-015.           "ROLE
          ls_container-value   = ls_role-role.       "Current agent

          APPEND ls_container TO lt_container.
          CLEAR ls_container.


        ENDIF.

      ELSE."Parallel Process

        LOOP AT lt_role
          INTO ls_role
         WHERE lvl = ls_level_def-lvl
          AND is_appr = TEXT-000.                   "X

          ls_container-element = TEXT-013.          "AGENT

          CONCATENATE TEXT-014 ls_role-agent        "US
          INTO  ls_container-value.

          APPEND ls_container TO lt_container.
          CLEAR ls_container.

        ENDLOOP.

      ENDIF.

*   Current level
      lv_curr_level = ls_level_def-lvl.

      ls_container-element = TEXT-016.              "LEVEL
      ls_container-value   = ls_level_def-lvl.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*  Transaction id
      ls_container-element = TEXT-017.              "TRANS_ID
      ls_container-value   = iv_trans_id.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*   Application id
      ls_container-element = TEXT-018.              "APP_ID
      ls_container-value   = iv_app_id.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*   Workflow type
      ls_container-value   =  ls_level_def-type.
      ls_container-element = TEXT-019.              "WF_TYPE( Sequential or Parallel )

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*  Generic Type
      ls_container-element = TEXT-020.              "GEN_TYPE
      ls_container-value   = ls_level_def-gen_type.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*   Generic filed1
      ls_container-element = TEXT-021.               "GEN_FIELD
      ls_container-value  = ls_level_def-gen_field.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*   Generic Field2
      ls_container-element = TEXT-022.               "GEN_FIELD2
      ls_container-value   = ls_level_def-gen_field2.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*   Work item text
      ls_container-element = TEXT-023.               "WORKITEM_TEXT_INIT
      ls_container-value   =  iv_workitem_text.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

      ls_container-element = 'LV_REVIEWER_SKIP'.              "Reviewer Skip
      ls_container-value   = lv_reviewer_skip.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

      ls_container-element = TEXT-024.               "WORKITEM_TEXT_REVIEW
      ls_container-value   =  iv_workitem_text.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

      ls_container-element = TEXT-025.               "WORKITEM_TEXT_APPR
      ls_container-value   =  iv_workitem_text.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

      SORT lt_level_def ASCENDING BY type_lvl lvl.

*   workflow Flow order
      LOOP AT lt_level_def
        INTO ls_level_def
       WHERE type_lvl EQ TEXT-011.                    " I-Initiator Details

        ls_container-element = TEXT-026.              "LEVEL_FLOW
        ls_container-value   =  ls_level_def-lvl.     "Initiator level

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

      ENDLOOP.

      LOOP AT lt_level_def
        INTO ls_level_def
        WHERE type_lvl EQ TEXT-006.                   "R- Reviewer Details

        ls_container-element = TEXT-026.              "LEVEL_FLOW
        ls_container-value   =  ls_level_def-lvl.     "Reviewer level

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

      ENDLOOP.

      LOOP AT lt_level_def
        INTO ls_level_def
        WHERE type_lvl EQ TEXT-007.                    "A- Approver Details

        ls_container-element = TEXT-026.               "LEVEL_FLOW
        ls_container-value   =  ls_level_def-lvl.      "Approver level

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

      ENDLOOP.

*  Level Definition
      LOOP AT lt_level_def INTO ls_level_def.

        ls_container-element = TEXT-027.              "LEVEL_DEFINITION
        ls_container-value   = ls_level_def.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

      ENDLOOP.

*  Approver details
      LOOP AT lt_role
        INTO   ls_role.

        ls_container-element = TEXT-028.              "ROLE_DETAILS
        ls_container-value   = ls_role.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

      ENDLOOP.

*Approval agent details
      LOOP AT lt_container
        INTO ls_container
       WHERE element = TEXT-013.                     "AGENT

        CLEAR ls_agent.

        SPLIT ls_container-value AT TEXT-014         "US
        INTO lv_empty ls_agent.

        APPEND ls_agent TO et_agent.

*Get mail id's
        lv_user_id = ls_agent.

        CALL METHOD /inowits/cl_wf=>get_mail_id
          EXPORTING
            iv_user_id = lv_user_id
          IMPORTING
            ev_mail_id = lv_mail_id.

        ls_mail_id = lv_mail_id  .

        APPEND ls_mail_id TO et_mail_id.
        CLEAR ls_mail_id.

      ENDLOOP.

*Get External person mail id's
      LOOP AT  lt_role INTO ls_role
                       WHERE lvl = lv_curr_level
                       AND is_appr NE TEXT-000.      "X

        IF ls_role-agent IS NOT INITIAL.             "This is External person or approver with user id

          lv_user_id = ls_role-agent.

          CALL METHOD /inowits/cl_wf=>get_mail_id
            EXPORTING
              iv_user_id = lv_user_id
            IMPORTING
              ev_mail_id = lv_mail_id.

          ls_mail_id = lv_mail_id  .

        ELSEIF ls_role-mail_id IS NOT INITIAL.       "This is External person with mail id
          MOVE ls_role-mail_id  TO ls_mail_id.
        ENDIF.

        IF ls_mail_id IS NOT INITIAL.

          APPEND ls_mail_id TO et_mail_id.
          CLEAR ls_mail_id.

        ENDIF.

      ENDLOOP.

      CALL FUNCTION 'SAP_WAPI_START_WORKFLOW'        " FM to start Workflow
        EXPORTING
          task            = lv_task
        IMPORTING
          workitem_id     = ev_workitem_id
        TABLES
          input_container = lt_container
          message_lines   = et_message.

      CLEAR ls_message.

      READ TABLE et_message
      INTO ls_message
      WITH KEY msg_type = TEXT-001.                 "E- Error Detail

      IF sy-subrc NE 0.

        lv_app_id = iv_app_id.
        lv_role_id = sy-uname.

        CALL FUNCTION '/INOWITS/M_TRANSID_UPDATE' " FM to update the L0 details
          EXPORTING
            iv_trans_id  = iv_trans_id
            iv_app_id    = lv_app_id
            iv_role_id   = lv_role_id
            iv_level     = TEXT-029                "L0-ALWAYS L0 ONLY
            iv_top_wi_id = ev_workitem_id
            iv_status    = TEXT-011.               "I-Initiated person

      ENDIF.

    ENDIF.

  ENDIF.

ENDMETHOD.


METHOD start_sep.

*H**************************************************************************************
*H CLASS NAME       : /INOWITS/CL_WF                                                   *
*H METHOD NAME      : START_SEP                                                        *
*H DESCRIPTION      : Start the Workflow                                               *
*H AUTHOR           : Ashish Chhipa                                                    *
*H CREATE DATE      : July 18,2016                                                     *
*H TRANSACTION CODE : SE24                                                             *
*H Package          : /INOWITS/MDM                                                     *
*H Company          : Exalca Technologies                                              *
*H Purpose          : if role are maintain Like - &INIT&, &SEND_BACK& etc              *
*H**************************************************************************************
*& CHANGE HISTORY   :                                                                  *
*& CHANGE LOG    DATE          CHANGED BY     CHANGE REQUEST            DESCRIPTION    *
*&                                                                                     *
*&                                                                                     *
*&**************************************************************************************

  DATA ls_message     TYPE              swr_messag.
  DATA lv_task        TYPE              swr_struct-task.

  DATA ls_container   TYPE              swr_cont.
  DATA lt_container   TYPE TABLE OF     swr_cont.

  DATA ls_level_def   TYPE              /inowits/wf_def.
  DATA lt_level_def   TYPE TABLE OF     /inowits/wf_def.

  DATA ls_role        TYPE              /inowits/wf_role.
  DATA lt_role        TYPE TABLE OF     /inowits/wf_role.
  DATA lv_error_flag.
  DATA lv_curr_level  TYPE              /inowits/wf_level.

  DATA lv_app_id      TYPE              /inowits/m_trans-app_id.
  DATA lv_role_id     TYPE              /inowits/role_id.

  DATA ls_agent       TYPE LINE OF      /inowits/m_agent_tt.
  DATA lv_empty       TYPE              string.

  DATA ls_mail_id     TYPE LINE OF      /inowits/m_mail_id_tt.
  DATA lv_user_id     TYPE              bapibname-bapibname.
  DATA lv_mail_id     TYPE              string.

  CONSTANTS c_01      TYPE              string VALUE '01'.

  IF  iv_app_id IS INITIAL.                            "Check for Application Id is initial or not

    MOVE text-001 TO ls_message-msg_type.              "E
    MOVE text-003 TO ls_message-line.                  "Application ID is required

    APPEND ls_message TO et_message.
    CLEAR ls_message.

  ELSE.

*  Translate values to upper case.
    TRANSLATE iv_app_id     TO UPPER CASE.
    TRANSLATE iv_gen_type   TO UPPER CASE.
    TRANSLATE iv_gen_field  TO UPPER CASE.
    TRANSLATE iv_gen_field2 TO UPPER CASE.

    CLEAR lv_task.

    SELECT SINGLE value
      FROM /inowits/wf_key                            "Key vlaue table
      INTO lv_task
     WHERE app_id    = iv_app_id                      "Application ID
       AND key_name  = text-004                       "WF_ID-Workflow id
       AND active    = text-000.                      "X- Is active

    IF lv_task IS INITIAL.                            "Check for Task is initial

      MOVE text-001 TO ls_message-msg_type.           "E
      MOVE text-002 TO ls_message-line.               "Workflow ID does not exist

      APPEND ls_message TO et_message.
      CLEAR ls_message.

      MOVE text-000 TO lv_error_flag.                 "X-Indicator for Error Flag

    ELSE.

      CONDENSE lv_task NO-GAPS.

    ENDIF.

    SELECT *                                          "All the fields are required
      FROM /inowits/wf_def                            "Level Definition Table
      INTO TABLE lt_level_def
     WHERE app_id      = iv_app_id                    " Application Id
       AND gen_type    = iv_gen_type                  " General Type
       AND gen_field   = iv_gen_field                 " Generic Field1
       AND gen_field2  = iv_gen_field2                " Generic Field2
       AND active      = text-000.                    "X- Is active

    IF sy-subrc EQ 0.

      READ TABLE lt_level_def
      TRANSPORTING NO FIELDS
      WITH KEY type_lvl = text-006.                   "R-Reviewer Details

      IF  sy-subrc NE 0 .

        MOVE text-001 TO ls_message-msg_type.         "E
        MOVE text-005 TO ls_message-line.             "Please maintain Reviewer role

        APPEND ls_message TO et_message.
        CLEAR ls_message.

        MOVE text-000 TO lv_error_flag.               "X- Indicator for Error Flag

      ENDIF.

      READ TABLE lt_level_def
      TRANSPORTING NO FIELDS
      WITH KEY type_lvl = text-007.                   "A-Approver Details

      IF  sy-subrc NE 0 .

        MOVE text-001 TO ls_message-msg_type.         "E
        MOVE text-008 TO ls_message-line.             "Please maintain Approver role

        APPEND ls_message TO et_message.
        CLEAR ls_message.

        MOVE text-000 TO lv_error_flag.                "X- Indicator for Error Flag

      ENDIF.

    ELSE.

      MOVE text-001 TO ls_message-msg_type.            "E
      MOVE text-009 TO ls_message-line.                "Please maintain Level definition details

      APPEND ls_message TO et_message.
      CLEAR ls_message.

      MOVE text-000 TO lv_error_flag.                  "X- Indicator for Error Flag

    ENDIF.

    SELECT *                                          "All the fields are required
    FROM /inowits/wf_role                             "Level Role  Assignment
    INTO TABLE lt_role
    WHERE app_id    = iv_app_id
    AND gen_type    = iv_gen_type
    AND gen_field   = iv_gen_field
    AND gen_field2  = iv_gen_field2
    AND active      = text-000  "X
    AND end_date    GE sy-datum.

    IF sy-subrc NE 0.

      MOVE text-001 TO ls_message-msg_type.          "E
      MOVE text-010 TO ls_message-line.              "Please maintain Role Assignment details

      APPEND ls_message TO et_message.
      CLEAR ls_message.

      MOVE text-000 TO lv_error_flag.                "X- Indicator for Error Flag

    ENDIF.

    IF lv_error_flag NE text-000                     "X
    AND iv_simulate  NE text-000.                    "X- Check for Error flag and simulation indicator

*Mail id
      CALL METHOD /inowits/cl_wf=>get_mail_id
        EXPORTING
          iv_user_id = sy-uname
        IMPORTING
          ev_mail_id = ev_initiator_mail_id.

      SORT lt_level_def ASCENDING BY type_lvl lvl.
      SORT lt_role      ASCENDING BY lvl role.

      CLEAR ls_level_def.

      READ TABLE lt_level_def
      INTO ls_level_def
      WITH KEY type_lvl = text-011.                  "I-Initiatior

      IF sy-subrc EQ 0.
        ls_container-value =  text-000.              "X- Initiator process is required
      ELSE.

        ev_is_next_lvl = text-000.                   "X

        ls_container-value =  space.                 " Initiator process is not required

        READ TABLE lt_level_def
        INTO ls_level_def
        WITH KEY type_lvl = text-006.                "R-Reviewer

      ENDIF.

      ls_container-element = text-012.               "LV_INIT

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

      IF ls_level_def-type EQ c_01.                  " '01' for Sequential Process and '02' for Parallel Process

        CLEAR ls_role.

        READ TABLE lt_role
        INTO ls_role
        WITH KEY lvl = ls_level_def-lvl
                is_appr = text-000.                 "X

        IF sy-subrc EQ 0.

          ls_container-element = text-013.          "AGENT

          CONCATENATE text-014 ls_role-agent        "US
          INTO  ls_container-value.

          APPEND ls_container TO lt_container.
          CLEAR ls_container.

          ls_container-element = text-015.           "ROLE
          ls_container-value   = ls_role-role.       "Current agent

          APPEND ls_container TO lt_container.
          CLEAR ls_container.


        ENDIF.

      ELSE."Parallel Process

        LOOP AT lt_role
          INTO ls_role
         WHERE lvl = ls_level_def-lvl
          AND is_appr = text-000.                   "X

          ls_container-element = text-013.          "AGENT

          CONCATENATE text-014 ls_role-agent        "US
          INTO  ls_container-value.

          APPEND ls_container TO lt_container.
          CLEAR ls_container.

        ENDLOOP.

      ENDIF.

*   Current level
      lv_curr_level = ls_level_def-lvl.

      ls_container-element = text-016.              "LEVEL
      ls_container-value   = ls_level_def-lvl.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*  Transaction id
      ls_container-element = text-017.              "TRANS_ID
      ls_container-value   = iv_trans_id.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*   Application id
      ls_container-element = text-018.              "APP_ID
      ls_container-value   = iv_app_id.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*   Workflow type
      ls_container-value   =  ls_level_def-type.
      ls_container-element = text-019.              "WF_TYPE( Sequential or Parallel )

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*  Generic Type
      ls_container-element = text-020.              "GEN_TYPE
      ls_container-value   = ls_level_def-gen_type.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*   Generic filed1
      ls_container-element = text-021.               "GEN_FIELD
      ls_container-value  = ls_level_def-gen_field.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*   Generic Field2
      ls_container-element = text-022.               "GEN_FIELD2
      ls_container-value   = ls_level_def-gen_field2.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

*   Work item text
      ls_container-element = text-023.               "WORKITEM_TEXT_INIT
      ls_container-value   =  iv_workitem_text.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

      ls_container-element = text-024.               "WORKITEM_TEXT_REVIEW
      ls_container-value   =  iv_workitem_text.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

      ls_container-element = text-025.               "WORKITEM_TEXT_APPR
      ls_container-value   =  iv_workitem_text.

      APPEND ls_container TO lt_container.
      CLEAR ls_container.

      SORT lt_level_def ASCENDING BY type_lvl lvl.

*   workflow Flow order
      LOOP AT lt_level_def
        INTO ls_level_def
       WHERE type_lvl EQ text-011.                    " I-Initiator Details

        ls_container-element = text-026.              "LEVEL_FLOW
        ls_container-value   =  ls_level_def-lvl.     "Initiator level

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

      ENDLOOP.

      LOOP AT lt_level_def
        INTO ls_level_def
        WHERE type_lvl EQ text-006.                   "R- Reviewer Details

        ls_container-element = text-026.              "LEVEL_FLOW
        ls_container-value   =  ls_level_def-lvl.     "Reviewer level

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

      ENDLOOP.

      LOOP AT lt_level_def
        INTO ls_level_def
        WHERE type_lvl EQ text-007.                    "A- Approver Details

        ls_container-element = text-026.               "LEVEL_FLOW
        ls_container-value   =  ls_level_def-lvl.      "Approver level

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

      ENDLOOP.

*  Level Definition
      LOOP AT lt_level_def INTO ls_level_def.

        ls_container-element = text-027.              "LEVEL_DEFINITION
        ls_container-value   = ls_level_def.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

      ENDLOOP.

*  Approver details
      LOOP AT lt_role
        INTO   ls_role.

        IF ls_role-agent EQ text-042.
          CLEAR ls_role-agent.
          ls_role-agent = sy-uname.

        ENDIF.

        ls_container-element = text-028.              "ROLE_DETAILS
        ls_container-value   = ls_role.

        APPEND ls_container TO lt_container.
        CLEAR ls_container.

      ENDLOOP.

*Approval agent details
      LOOP AT lt_container
        INTO ls_container
       WHERE element = text-013.                     "AGENT

        CLEAR ls_agent.

        SPLIT ls_container-value AT text-014         "US
        INTO lv_empty ls_agent.

        APPEND ls_agent TO et_agent.

*Get mail id's
        lv_user_id = ls_agent.

        CALL METHOD /inowits/cl_wf=>get_mail_id
          EXPORTING
            iv_user_id = lv_user_id
          IMPORTING
            ev_mail_id = lv_mail_id.

        ls_mail_id = lv_mail_id  .

        APPEND ls_mail_id TO et_mail_id.
        CLEAR ls_mail_id.

      ENDLOOP.

*Get External person mail id's
      LOOP AT  lt_role INTO ls_role
                       WHERE lvl = lv_curr_level
                       AND is_appr NE text-000.      "X

        IF ls_role-agent IS NOT INITIAL.             "This is External person or approver with user id

          lv_user_id = ls_role-agent.

          CALL METHOD /inowits/cl_wf=>get_mail_id
            EXPORTING
              iv_user_id = lv_user_id
            IMPORTING
              ev_mail_id = lv_mail_id.

          ls_mail_id = lv_mail_id  .

        ELSEIF ls_role-mail_id IS NOT INITIAL.       "This is External person with mail id
          MOVE ls_role-mail_id  TO ls_mail_id.
        ENDIF.

        IF ls_mail_id IS NOT INITIAL.

          APPEND ls_mail_id TO et_mail_id.
          CLEAR ls_mail_id.

        ENDIF.

      ENDLOOP.

      CALL FUNCTION 'SAP_WAPI_START_WORKFLOW'        " FM to start Workflow
        EXPORTING
          task            = lv_task
        IMPORTING
          workitem_id     = ev_workitem_id
        TABLES
          input_container = lt_container
          message_lines   = et_message.

      CLEAR ls_message.

      READ TABLE et_message
      INTO ls_message
      WITH KEY msg_type = text-001.                 "E- Error Detail

      IF sy-subrc NE 0.

        lv_app_id = iv_app_id.
        lv_role_id = sy-uname.

        CALL FUNCTION '/INOWITS/M_TRANSID_UPDATE' " FM to update the L0 details
          EXPORTING
            iv_trans_id  = iv_trans_id
            iv_app_id    = lv_app_id
            iv_role_id   = lv_role_id
            iv_level     = text-029                "L0-ALWAYS L0 ONLY
            iv_top_wi_id = ev_workitem_id
            iv_status    = text-011.               "I-Initiated person

      ENDIF.

    ENDIF.

  ENDIF.

ENDMETHOD.
ENDCLASS.