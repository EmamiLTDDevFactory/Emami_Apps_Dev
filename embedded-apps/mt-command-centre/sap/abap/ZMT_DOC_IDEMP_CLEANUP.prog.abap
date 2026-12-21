*&---------------------------------------------------------------------*
*& Report ZMT_DOC_IDEMP_CLEANUP - delete idempotency rows older than N days (weekly job, SM36)
*&---------------------------------------------------------------------*
REPORT zmt_doc_idemp_cleanup.
PARAMETERS p_days TYPE i DEFAULT 90 OBLIGATORY.

START-OF-SELECTION.
  AUTHORITY-CHECK OBJECT 'S_TABU_NAM' ID 'TABLE' FIELD 'ZMT_DOC_IDEMP' ID 'ACTVT' FIELD '02'.
  IF sy-subrc <> 0.
    MESSAGE 'No authorisation for ZMT_DOC_IDEMP' TYPE 'E'.
  ENDIF.
  IF p_days < 30.
    MESSAGE 'Keep at least 30 days' TYPE 'E'.
  ENDIF.
  DATA lv_now TYPE timestampl.
  GET TIME STAMP FIELD lv_now.
  DATA(lv_limit) = cl_abap_tstmp=>subtractsecs( tstmp = lv_now secs = p_days * 86400 ).
  DELETE FROM zmt_doc_idemp WHERE created_at < @lv_limit.
  WRITE: / sy-dbcnt, 'rows deleted'.
