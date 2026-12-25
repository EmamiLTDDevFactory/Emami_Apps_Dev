# Retailer PO to sales order: the rules (replaces ZB2B_SALES_AUTO)

**Sources:**
- `Sales Order Logic.txt` and `ZB2B.docx` (the ZB2B_SALES_AUTO spec, 7 Dec 2026), from the SD team;
- SAP EDS 900, read in display mode on 20 Dec 2026: ZEM053, ZMT_CUST, ZB2B_PO_HEADER / ITEM, A840 / A926 / A974, and FM ZSD_MODERN_TRADE_ECOMM_BTCH_DT.

**Code:**
- `sap/abap/ZCL_MT_B2B_SO_ENGINE.clas.abap` (runs in SAP);
- `backend/mtCommandCentre/b2b.js` (the same rules for demo data, unit-tested in `tests/b2b.test.js`).

## 1. Flow

1. The EDI, bot or manual upload fills `ZB2B_PO_HEADER` / `ZB2B_PO_ITEM`. This is unchanged.
2. Job `ZMT_B2B_SO_CREATE` runs every hour from 06:00 to 22:00, plus a 00:00 sweep. The app's **Run now** calls the same class. It always shows a test run first, then creates.
3. One LUW per PO, under the lock `EZMT_B2B_PO`:
   - price simulation (ZSLP);
   - line checks;
   - A840 ZMRP records where needed;
   - `BAPI_SALESORDER_CREATEFROMDAT2`, or `_CHANGE` to add lines to the PO's existing order;
   - staging status write-back;
   - `ZMT_B2B_RES` result rows.
   It all commits or none of it does.
4. The lines the engine could not place go to queues in the app: price, MRP / stock, article not mapped, excluded / blocked. People decide there, and each decision changes the SAP order through DocRequestSet.

## 2. Line checks (the first failure decides)

| # | Check | Fails → | Queue |
|---|---|---|---|
| 1 | Article mapped (ZSD_MT_RD_MASTER) | left out of the order; line status E | Article not mapped |
| 2 | Not excluded (ZXL1, KOTG001 / KOTG502) | on the order, rejected **M1** | Excluded / blocked |
| 3 | Sales status (MVKE-VMSTA, text from TVMST) | rejected **M2** | Excluded / blocked |
| 4 | MRP (when the customer rule has MRP check on): free stock at the PO MRP | rejected **M3** | MRP / stock |
| 5 | Freshness: FEFO batches at that MRP with remaining shelf life **at arrival** ≥ ZMT_CUST-ZFRSHN | rejected **M4** | MRP / stock |
| 6 | Price: ZSLP vs ZCMT per piece, by the customer's mode | rejected **12** | Price |

- If stock exists at the PO MRP but neither A926 (material) nor A840 (PO + material) has that MRP valid today, the engine creates **A840 ZMRP** for the PO + material. It does this only when the line will be supplied: no record is created for a line that then fails freshness.
- If fresh stock is less than the PO quantity, the line stays on the order with a warning. ATP confirms the rest when stock arrives (standard backorder behaviour). The line is not rejected.

## 3. Price (ZEM053, read in V/08)

| Step | Condition | Settings | Use |
|---|---|---|---|
| 83 | ZP12 | | Emami price |
| 970 | ZSLP | % of 83, statistical | Compared per piece |
| 971 | ZCMT | Fixed amount, manual, negative-only flag, statistical | Engine passes the PO line value |
| 972 | Subtotal | 970–971 | |
| 973 | ZMDF | % of 972, statistical | Difference |
| 108 | ZDO5 | Fixed amount, manual, **negative only**, account key Z13 | Engine passes the agreed difference |

- ZCMT per piece is the PO net value ÷ quantity. When the customer's rule says the PO value includes GST, the value is divided by 1.18 first.
- Modes, per customer (`ZMT_B2B_RULE`):
  - **E**: Emami price is final (the default; no price rejection).
  - **Z**: the prices must be equal.
  - **T**: within ± tolerance ₹/piece. The default tolerance is ₹0.30. The logic file's "0.3 paise" was taken to mean ₹0.30.
- Within tolerance and PO below Emami: ZDO5 = difference × quantity. PO above Emami: the Emami price is kept, because ZDO5 is negative-only.
- Outside: reason 12, and the line goes to the Price queue. There someone can:
  - **accept the PO price**: a second person approves (four-eyes), then SAP removes the rejection and adds ZDO5;
  - keep it rejected;
  - ask the retailer to amend;
  - remove the rejection (approver).
- No pricing configuration change is needed.

## 4. Corrections to the source documents (agreed 20 Dec 2026)

1. **Validity:** a record is valid when DATAB ≤ today ≤ DATBI. The logic file states the comparison the wrong way round.
2. **No MRP stock means reject (M3).** Do not create a ZMRP record for an MRP that is not in stock: SAP would sell a price nobody can supply.
3. **FEFO, not FIFO.** The batch that expires first goes first, provided it is still fresh enough on arrival.
4. **Freshness is measured at arrival:** remaining % = (expiry − (today + ZTRANS_DY)) ÷ (expiry − manufacture) × 100.
5. **The PO MRP is kept on the order item (VBAP-ZZMRP).** Batch determination picks only that MRP. Without this, a later delivery could ship a different MRP than the one checked.
6. **ZCMT is a fixed amount**, so the BAPI gets the line total, not a per-piece rate.
7. **Settings live in a table (`ZMT_B2B_RULE`), not STVARV or XD02 flags.** They are dated and logged, and the app maintains them.
8. **Rejection reason "012" is 12.** ABGRU is CHAR 2. M1–M4 are new.
9. **Exceptions are worked in a queue**, not by e-mail.
10. **Run frequency:** hourly plus a midnight sweep, not a single nightly run.

## 5. FM ZSD_MODERN_TRADE_ECOMM_BTCH_DT: the bug

Since the 23-09-2026 change, the FM calls `HR_99S_INTERVAL_BETWEEN_DATES` with BEGDA = expiry date and ENDDA = today. That FM returns a **negative** day count when BEGDA > ENDDA, so:
- every unexpired batch comes out at over 100% remaining life and passes;
- expired batches pass too;
- the customer's ZFRSHN has had no effect since then.

It also:
- ignored transit days;
- did not read HSDAT in the IV_CHARG branch;
- had no MRP filter;
- called `BAPI_MATERIAL_STOCK_REQ_LIST` for every line.

The corrected source (`sap/abap/ZSD_MODERN_TRADE_ECOMM_BTCH_DT.func.abap`):
- keeps the interface and adds two optional parameters (IV_MRP, ET_BATCHES);
- uses the engine's batch rules;
- keeps the storage-location rules exactly as they were.

**Action for SD:** deliveries made since 23-09-2026 may have shipped batches below the customer's freshness norm. A one-off report (LIPS × MCH1 × ZMT_CUST) can list them, if needed for retailer claims.

## 6. Data: what comes from SAP, what the app keeps

| From SAP (read live) | Kept by the app |
|---|---|
| Staging header and lines, rule used, result per line, order and item status, delivery status, A840 records, rules and freshness settings, run history | Four-eyes requests and approvals, "ask retailer" / "keep rejected" notes, the hash-chained audit trail |

## 7. To confirm in SAP (display only; not yet checked)

- TVAGT text of reason 12.
- The key fields of KOTG502.
- ZDEL_AUTO (does it read ZB2B status?).
- With Finance: account key Z13 on ZDO5.
- The header status values the upload programme sets. The engine treats blank as new, R as retry, S / O / E as done.
- PO_NO alone is the staging key. Recommended: add SOLD_TO_PARTY, so that two retailers' PO numbers cannot collide.

## 8. Second review against the two files (22 Dec 2026)

`Sales Order Logic.txt` and `ZB2B.docx` were read again line by line against the engine. SAP EDS 900 was checked in
display mode (DD03L, TVAK, TVFK, TVLK). Everything in section 2-4 stands. Gaps closed:

| # | Source says | Before | Now |
|---|---|---|---|
| 1 | ZB2B_SALES_AUTO fills VBAK PO_VAL_DATE, VAL_EXT_DATE, VAL_EXT_REASON, PO_NO and VBAP PO_ITEM, ARTICLE_CODE, EAN (BAPE_VBAK / BAPE_VBAP) | only ZZMRP | all filled again, so ZB2B_ASN_CREATE, ZSD_EXIT_RV60AFZZ and reports keep working (fields exist in EDS) |
| 2 | "Partner: sold-to only; ship-to not passed" | ship-to always passed | ship-to only when the staging row has its own one; else SAP proposes it from the customer master |
| 3 | MRP check off: "checks the MRP of any batch with stock and considers it in the sales order" | item tied to the PO MRP | item tied to the MRP of the first FEFO batch (VBAP-ZZMRP) |
| 4 | Tolerance exceeded: "vendor cost price mismatch in PO line (ZCMT > ZSLP)" / "Emami sales price mismatch in SO line (ZCMT < ZSLP)" | one generic text | the remark names the side; reason stays 12 |
| 5 | Tool: filter by PO number, sales org, channel, PO validity date, customer; sorted by PO and line | search + status | filters added, list sorted by PO number, lines by PO item |
| 6 | Tool: credit block popup with open orders, open deliveries, open invoice values | release button only | credit position (limit, exposure, headroom, the documents behind it) shown on every credit-blocked order |
| 7 | BAPE_VBAPX has no ZZMRP | DDIC note asked to create VBAP/VBAPKOZ/BAPE_VBAP appends | only BAPE_VBAPX-ZZMRP is new; everything else exists (DD03L) |

Already in the app before this review: the 4.1 substitution tool (same CRS, then ZSD_CRS_AUTH, only until the
delivery), super-user manual material / remove rejection, RD-master mapping with re-processing (status R), delivery,
goods issue and invoice for the same PO, lock per PO, real test run, no XD02, item numbers 10/20/30.

Left as decisions (not in the user's logic file): bill-level price check per PO (v2 "case 4"); sending the error
file back to the portal for ERROR_REQUIRE customers (no customer has it set on EDS; the proxy secret must move out
of the source first); the old save enhancement ZB2B_MRP_NET_VAL_CHECK must be skipped for engine orders (README 6.3).
