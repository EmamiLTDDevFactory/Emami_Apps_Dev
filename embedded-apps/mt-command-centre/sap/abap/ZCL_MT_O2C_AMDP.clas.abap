"! <p>MT Command Centre - HANA procedures behind the CDS table functions ZTF_MT_*.</p>
"! Every method takes plant / material / sales org parameters and filters in the first SELECT, so HANA never
"! aggregates VBFA / LIPS / VBEP / MCHB for the whole system. Read-only. NW 7.50 on HANA (ECC 6.0 EHP8).
"! Characteristic names of the batch class are constants below - change them to your batch class (CL03 / CT04).
CLASS zcl_mt_o2c_amdp DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_amdp_marker_hdb.
    CONSTANTS:
      c_char_mrp       TYPE atnam VALUE 'Z_MRP',        " batch characteristic holding the MRP (Rs per unit)
      c_char_mfg_plant TYPE atnam VALUE 'Z_MFG_PLANT'.  " batch characteristic holding the manufacturing plant
    CLASS-METHODS worklist     FOR TABLE FUNCTION ztf_mt_bopworklist.
    CLASS-METHODS atp          FOR TABLE FUNCTION ztf_mt_availability.
    CLASS-METHODS batch_stock  FOR TABLE FUNCTION ztf_mt_batchstock.
    CLASS-METHODS last_shipped FOR TABLE FUNCTION ztf_mt_lastshippedbatch.
ENDCLASS.

CLASS zcl_mt_o2c_amdp IMPLEMENTATION.

  METHOD worklist BY DATABASE FUNCTION FOR HDB LANGUAGE SQLSCRIPT OPTIONS READ-ONLY
                  USING vbak vbuk vbap vbup vbep vbkd vbpa kna1 lips.
    -- open, not rejected standard-order items of the sales org / plant
    lt_items = SELECT p.mandt, p.vbeln, p.posnr, a.auart, a.vkorg, a.vtweg, a.spart, a.kunnr, a.erdat, a.lifsk, a.waerk,
                      hs.cmgst,
                      -- retailer PO validity: Emami fields VBAK-PO_VAL_DATE / VAL_EXT_DATE (B2B order engine), the later one; BNDDT only as fallback
                      CASE WHEN a.val_ext_date > a.po_val_date AND a.val_ext_date > '00000000' THEN a.val_ext_date
                           WHEN a.po_val_date > '00000000' THEN a.po_val_date ELSE a.bnddt END AS bnddt,
                      p.werks, p.matnr, p.arktx, p.matkl, p.vrkme, p.kwmeng, p.netpr, p.kpein, p.lprio
                 FROM vbap AS p
                 INNER JOIN vbak AS a ON a.mandt = p.mandt AND a.vbeln = p.vbeln
                 INNER JOIN vbup AS u ON u.mandt = p.mandt AND u.vbeln = p.vbeln AND u.posnr = p.posnr
                 INNER JOIN vbuk AS hs ON hs.mandt = a.mandt AND hs.vbeln = a.vbeln   -- ECC: credit status CMGST is in VBUK
                WHERE p.mandt = :p_clnt AND a.vbtyp = 'C' AND p.abgru = '' AND u.lfsta IN ( 'A', 'B' )
                  AND ( :p_vkorg = '' OR a.vkorg = :p_vkorg ) AND ( :p_werks = '' OR p.werks = :p_werks );
    -- schedule lines per item: requested date = first line with an order qty, confirmed = sum of confirmations
    lt_sched = SELECT e.mandt, e.vbeln, e.posnr, SUM( e.bmeng ) AS bmeng,
                      MIN( CASE WHEN e.wmeng > 0 THEN e.edatu END ) AS req_date,
                      MIN( CASE WHEN e.bmeng > 0 THEN e.edatu END ) AS conf_date
                 FROM vbep AS e INNER JOIN :lt_items AS i ON i.mandt = e.mandt AND i.vbeln = e.vbeln AND i.posnr = e.posnr
                GROUP BY e.mandt, e.vbeln, e.posnr;
    -- delivered (all delivery items, sales unit) and of that still in the warehouse (goods issue not complete)
    lt_dlv = SELECT l.mandt, l.vgbel AS vbeln, l.vgpos AS posnr, SUM( l.lfimg ) AS dlv,
                    SUM( CASE WHEN u.wbsta <> 'C' THEN l.lfimg ELSE 0 END ) AS picked
               FROM lips AS l
               INNER JOIN :lt_items AS i ON i.mandt = l.mandt AND i.vbeln = l.vgbel AND i.posnr = l.vgpos
               LEFT OUTER JOIN vbup AS u ON u.mandt = l.mandt AND u.vbeln = l.vbeln AND u.posnr = l.posnr
              GROUP BY l.mandt, l.vgbel, l.vgpos;
    RETURN
      SELECT i.mandt, i.vbeln AS SalesOrder, i.posnr AS Item, '0001' AS ScheduleLine, i.auart AS OrderType,
             i.vkorg AS SalesOrg, i.vtweg AS DistChannel, i.spart AS Division, i.kunnr AS SoldTo, ka.name1 AS SoldToName,
             COALESCE( we.kunnr, i.kunnr ) AS ShipTo, COALESCE( kw.name1, ka.name1 ) AS ShipToName, COALESCE( k.kdgrp, '' ) AS CustomerGroup,
             i.werks AS Plant, i.matnr AS Material, i.arktx AS MaterialText, i.matkl AS MaterialGroup, i.vrkme AS Uom,
             i.kwmeng AS RequestedQty, COALESCE( s.bmeng, 0 ) AS ConfirmedQty, COALESCE( d.dlv, 0 ) AS DeliveredQty, COALESCE( d.picked, 0 ) AS PickedQty,
             COALESCE( s.req_date, '00000000' ) AS RequestedDate, COALESCE( s.conf_date, '00000000' ) AS ConfirmedDate, i.erdat AS CreatedOn,
             COALESCE( k.bstkd, '' ) AS CustomerPo, COALESCE( k.bstdk, '00000000' ) AS CustomerPoDate, i.bnddt AS PoValidTo,
             i.lprio AS DeliveryPriority, CASE WHEN i.cmgst IN ( 'B', 'C' ) THEN 'X' ELSE '' END AS CreditBlocked, i.lifsk AS DeliveryBlock,
             CASE WHEN i.kpein > 0 THEN i.netpr / i.kpein ELSE i.netpr END AS UnitPrice, i.waerk AS Currency,
             -- changes whenever SAP changes what the plan depends on: confirmations, deliveries, credit status
             BINTOHEX( HASH_MD5( TO_BINARY( i.vbeln || i.posnr || TO_VARCHAR( COALESCE( s.bmeng, 0 ) ) || '|' || TO_VARCHAR( COALESCE( d.dlv, 0 ) )
                                            || '|' || TO_VARCHAR( COALESCE( d.picked, 0 ) ) || i.cmgst || i.lifsk || TO_VARCHAR( i.kwmeng ) ) ) ) AS Etag
        FROM :lt_items AS i
        LEFT OUTER JOIN :lt_sched AS s ON s.mandt = i.mandt AND s.vbeln = i.vbeln AND s.posnr = i.posnr
        LEFT OUTER JOIN :lt_dlv   AS d ON d.mandt = i.mandt AND d.vbeln = i.vbeln AND d.posnr = i.posnr
        LEFT OUTER JOIN vbkd AS k ON k.mandt = i.mandt AND k.vbeln = i.vbeln AND k.posnr = '000000'
        LEFT OUTER JOIN vbpa AS we ON we.mandt = i.mandt AND we.vbeln = i.vbeln AND we.posnr = '000000' AND we.parvw = 'WE'
        LEFT OUTER JOIN kna1 AS ka ON ka.mandt = i.mandt AND ka.kunnr = i.kunnr
        LEFT OUTER JOIN kna1 AS kw ON kw.mandt = i.mandt AND kw.kunnr = we.kunnr
       WHERE i.kwmeng > COALESCE( d.dlv, 0 );
  ENDMETHOD.

  METHOD atp BY DATABASE FUNCTION FOR HDB LANGUAGE SQLSCRIPT OPTIONS READ-ONLY
             USING mard ekpo eket afko afpo vbbe.
    -- unrestricted stock, open purchase / transfer receipts (EKET), open production orders (AFPO),
    -- confirmed customer requirements (VBBE-VMENG); cumulative per bucket (today, +2, +7, +14 days, later)
    lt_buckets = SELECT 'TODAY' AS bucket, 0 AS days FROM dummy UNION ALL SELECT 'D1_2', 2 FROM dummy UNION ALL
                 SELECT 'D3_7', 7 FROM dummy UNION ALL SELECT 'D8_14', 14 FROM dummy UNION ALL SELECT 'LATER', 99999 FROM dummy;
    lv_stock = SELECT COALESCE( SUM( labst ), 0 ) AS q FROM mard WHERE mandt = :p_clnt AND werks = :p_werks AND matnr = :p_matnr;
    lt_in = SELECT DAYS_BETWEEN( CURRENT_DATE, TO_DATE( e.eindt, 'YYYYMMDD' ) ) AS d, e.menge - e.wemng AS q
              FROM ekpo AS p INNER JOIN eket AS e ON e.mandt = p.mandt AND e.ebeln = p.ebeln AND e.ebelp = p.ebelp
             WHERE p.mandt = :p_clnt AND p.werks = :p_werks AND p.matnr = :p_matnr AND p.loekz = '' AND p.elikz = ''
               AND e.menge > e.wemng AND e.eindt <> '00000000'
            UNION ALL
            SELECT DAYS_BETWEEN( CURRENT_DATE, TO_DATE( k.gltrp, 'YYYYMMDD' ) ), f.psmng - f.wemng
              FROM afpo AS f INNER JOIN afko AS k ON k.mandt = f.mandt AND k.aufnr = f.aufnr
             WHERE f.mandt = :p_clnt AND f.pwerk = :p_werks AND f.matnr = :p_matnr AND f.elikz = '' AND f.psmng > f.wemng AND k.gltrp <> '00000000';
    lv_committed = SELECT COALESCE( SUM( vmeng ), 0 ) AS q FROM vbbe WHERE mandt = :p_clnt AND werks = :p_werks AND matnr = :p_matnr;
    RETURN
      SELECT :p_clnt AS mandt, :p_werks AS Plant, :p_matnr AS Material, b.bucket AS Bucket,
             s.q AS Stock, COALESCE( SUM( i.q ), 0 ) AS Inbound, c.q AS Committed, s.q + COALESCE( SUM( i.q ), 0 ) - c.q AS AtpQty
        FROM :lt_buckets AS b CROSS JOIN :lv_stock AS s CROSS JOIN :lv_committed AS c
        LEFT OUTER JOIN :lt_in AS i ON i.d <= b.days
       GROUP BY b.bucket, b.days, s.q, c.q;
  ENDMETHOD.

  METHOD batch_stock BY DATABASE FUNCTION FOR HDB LANGUAGE SQLSCRIPT OPTIONS READ-ONLY
                     USING mchb mch1 inob ausp cabn.
    lt_b = SELECT mandt, werks, matnr, lgort, charg, clabs, cinsm, cspem, ceinm FROM mchb
            WHERE mandt = :p_clnt AND werks = :p_werks AND matnr = :p_matnr AND ( clabs + cinsm + cspem + ceinm ) > 0;
    -- batch classification (client-level batches: object table MCH1, key = material(18) + batch)
    lt_cls = SELECT o.objek, c.atnam, a.atflv, a.atwrt
               FROM inob AS o
               INNER JOIN ausp AS a ON a.mandt = o.mandt AND a.objek = o.cuobj AND a.klart = '023'
               INNER JOIN cabn AS c ON c.mandt = a.mandt AND c.atinn = a.atinn
              WHERE o.mandt = :p_clnt AND o.obtab = 'MCH1' AND o.klart = '023' AND LEFT( o.objek, 18 ) = :p_matnr
                AND c.atnam IN ( 'Z_MRP', 'Z_MFG_PLANT' );
    lt_s = SELECT mandt, werks, matnr, lgort, charg, 'UNRESTRICTED' AS st, clabs AS q FROM :lt_b WHERE clabs > 0 UNION ALL
           SELECT mandt, werks, matnr, lgort, charg, 'QUALITY', cinsm FROM :lt_b WHERE cinsm > 0 UNION ALL
           SELECT mandt, werks, matnr, lgort, charg, 'BLOCKED', cspem FROM :lt_b WHERE cspem > 0 UNION ALL
           SELECT mandt, werks, matnr, lgort, charg, 'RESTRICTED', ceinm FROM :lt_b WHERE ceinm > 0;
    RETURN
      SELECT s.mandt, s.werks AS Plant, s.matnr AS Material, s.lgort AS StorageLocation, s.charg AS Batch, s.st AS StockStatus,
             s.q AS FreeQty, m.hsdat AS ManufactureDate, m.vfdat AS ShelfLifeExpirationDate,
             COALESCE( TO_DECIMAL( mrp.atflv, 15, 2 ), 0 ) AS Mrp, COALESCE( LEFT( mp.atwrt, 4 ), '' ) AS ManufacturingPlant
        FROM :lt_s AS s
        LEFT OUTER JOIN mch1 AS m ON m.mandt = s.mandt AND m.matnr = s.matnr AND m.charg = s.charg
        LEFT OUTER JOIN :lt_cls AS mrp ON mrp.objek = RPAD( s.matnr, 18 ) || s.charg AND mrp.atnam = 'Z_MRP'
        LEFT OUTER JOIN :lt_cls AS mp  ON mp.objek  = RPAD( s.matnr, 18 ) || s.charg AND mp.atnam  = 'Z_MFG_PLANT';
  ENDMETHOD.

  METHOD last_shipped BY DATABASE FUNCTION FOR HDB LANGUAGE SQLSCRIPT OPTIONS READ-ONLY
                      USING likp lips mch1.
    RETURN
      SELECT TOP 1 l.mandt, k.kunag AS SoldTo, l.matnr AS Material, m.hsdat AS ManufactureDate, l.charg AS Batch
        FROM likp AS k
        INNER JOIN lips AS l ON l.mandt = k.mandt AND l.vbeln = k.vbeln
        INNER JOIN mch1 AS m ON m.mandt = l.mandt AND m.matnr = l.matnr AND m.charg = l.charg
       WHERE k.mandt = :p_clnt AND k.kunag = :p_kunnr AND l.matnr = :p_matnr AND l.charg <> '' AND k.wadat_ist <> '00000000'
       ORDER BY m.hsdat DESC;
  ENDMETHOD.

ENDCLASS.
