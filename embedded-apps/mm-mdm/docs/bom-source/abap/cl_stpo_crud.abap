class /INOWITS/MB_CL_STPO_CRUD definition
  public
  create public .

public section.

  methods CREATE
    importing
      value(I_STPO) type /INOWITS/MB_STPO_ST
    exporting
      !E_RETURN type BAPIRET2 .
  methods DELETE
    importing
      value(I_STPO) type /INOWITS/MB_STPO_ST
    exporting
      !E_RETURN type BAPIRET2 .
  methods UPDATE
    importing
      value(I_STPO) type /INOWITS/MB_STPO_ST
    exporting
      !E_RETURN type BAPIRET2 .
  methods READ
    importing
      !I_STPO type /INOWITS/MB_STPO_ST
    exporting
      !E_RETURN type BAPIRET2
      !ET_STPO type /INOWITS/MB_STPO_TT .
protected section.
private section.
ENDCLASS.



CLASS /INOWITS/MB_CL_STPO_CRUD IMPLEMENTATION.


METHOD create.

  DATA ls_stpo  TYPE /inowits/mb_stpo.

  IF i_stpo IS NOT INITIAL.

    MOVE-CORRESPONDING i_stpo TO ls_stpo.

    INSERT /inowits/mb_stpo               FROM  ls_stpo.  "i_model.               " Inserting data into db tab.

    IF sy-subrc IS INITIAL.

      e_return-type     = ' S '.
*      E_RETURN-ID       =
      e_return-number   = ' 001 ' .
      e_return-message  = ' Creation successful '.

    ELSE.

      e_return-type     = 'E'.
*      E_RETURN-ID       =
      e_return-number   = ' 001 '.
      e_return-message  = ' Creation failed due to duplicate or invalid data '.

    ENDIF.

  ENDIF.

ENDMETHOD.


METHOD delete.

  DATA ls_stpo  TYPE /inowits/mb_stpo.

  IF i_stpo IS NOT INITIAL.

    MOVE-CORRESPONDING i_stpo TO ls_stpo.

    DELETE /inowits/mb_stpo               FROM  ls_stpo.  "i_model.               " Inserting data into db tab.

    IF sy-subrc IS INITIAL.

      e_return-type     = ' S '.
      e_return-number   = ' 001 ' .
      e_return-message  = ' Data has been deleted successfully '.

    ELSE.

      e_return-type     = 'E'.
      e_return-number   = ' 001 '.
      e_return-message  = ' Data deletion failed, please check all mandatory fields.'.

    ENDIF.

  ENDIF.


ENDMETHOD.


method READ.


* RTTI  Variables
  DATA lt_dd02v TYPE TABLE OF dd02v.
  DATA lt_dd09l TYPE TABLE OF dd09l.
  DATA lt_dd03p TYPE TABLE OF dd03p.
  DATA ls_dd02v TYPE dd02v.
  DATA ls_dd09l TYPE dd09l.
  DATA ls_dd03p TYPE dd03p.

* Hold the result data
  DATA lv_name LIKE ls_dd03p-fieldname.
  DATA lt_rt TYPE TABLE OF itcsy .
  DATA ls_rt TYPE  itcsy .
  DATA lv_sql TYPE string.
  DATA lv_var TYPE string.
  DATA lv_operate(3) TYPE c VALUE 'AND'.
  DATA o_waref TYPE REF TO data.
  DATA lv_tabl_name  TYPE  dd02l-tabname VALUE '/INOWITS/MB_STPO              '.



  FIELD-SYMBOLS: <any_field> TYPE ANY,
                 <any_wa> TYPE ANY.
  CALL FUNCTION 'DD_TABL_GET'
    EXPORTING
      tabl_name      = lv_tabl_name
    IMPORTING
      dd02v_wa_a     = ls_dd02v
      dd09l_wa_a     = ls_dd09l
    TABLES
      dd03p_tab_a    = lt_dd03p
    EXCEPTIONS
      access_failure = 1
      OTHERS         = 2.
  IF sy-subrc = 0.
    CREATE DATA o_waref TYPE (lv_tabl_name).
    ASSIGN o_waref->* TO <any_wa>.

    MOVE I_STPO TO <any_wa>.

    LOOP AT lt_dd03p INTO ls_dd03p.

      lv_name = ls_dd03p-fieldname.

      ASSIGN COMPONENT lv_name OF STRUCTURE  <any_wa> TO <any_field>.

      IF <any_field> IS NOT INITIAL.
        IF lv_sql IS INITIAL.

          CONCATENATE '''' <any_field> '%' '''' INTO lv_var.
          REPLACE ALL OCCURRENCES OF '*' IN lv_var WITH '%' .
          CONDENSE lv_var.
          CONCATENATE lv_name ' LIKE ' lv_var INTO lv_sql SEPARATED BY space.

        ELSE.

          CONCATENATE '''' <any_field> '%' '''' INTO lv_var.
          REPLACE ALL OCCURRENCES OF '*' IN lv_var WITH '%' .
          CONDENSE lv_var.
          CONCATENATE lv_sql lv_operate lv_name ' LIKE ' lv_var INTO lv_sql SEPARATED BY space.
          CLEAR lv_var.

        ENDIF.
      ENDIF.

    ENDLOOP.

    SELECT * FROM (lv_tabl_name) INTO TABLE ET_STPO WHERE (lv_sql).
    IF sy-subrc NE 0.
      e_return-type = 'E'.
      e_return-message = 'No record found for the selection'.
    ENDIF.
  ENDIF.


endmethod.


METHOD update.


  DATA ls_stpo  TYPE /inowits/mb_stpo.

  IF i_stpo IS NOT INITIAL.

    MOVE-CORRESPONDING i_stpo TO ls_stpo.

    MODIFY /inowits/mb_stpo               FROM  ls_stpo.  "i_model.               " Inserting data into db tab.

    IF sy-subrc IS INITIAL.

      e_return-type     = ' S '.
*      E_RETURN-ID       =
      e_return-number   = ' 001 ' .
      e_return-message  = ' Data has been updated successfully '.

    ELSE.

      e_return-type     = 'E'.
*      E_RETURN-ID       =
      e_return-number   = ' 001 '.
      e_return-message  = ' Data updation fails, please check all mandatory fields.'.

    ENDIF.

  ENDIF.

ENDMETHOD.
ENDCLASS.