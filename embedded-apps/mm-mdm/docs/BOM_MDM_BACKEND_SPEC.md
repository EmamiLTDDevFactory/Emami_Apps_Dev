# BOM Master (ZMDM_BOM, Web Dynpro `/INOWITS/MB_CREATION_PROC`) — As-is documentation and to-be backend specification for the Emami Apps / MDM revamp

| | |
|---|---|
| Source system read | EDS, `https://10.17.10.13:4440`, client 900 (read-only, via ADT; nothing was changed on SAP) |
| Read on | 08.12.2026 |
| Transaction | `ZMDM_BOM` "BOM Master", package `ZMDM`; parameter transaction: `/*WDYID APPLICATION=/inowits/mb_initial;STARTMODE=GUI;` |
| Web Dynpro component | `/INOWITS/MB_CREATION_PROC` "Process Component for Bill of Material", package `/INOWITS/MDM_B`, vendor WITS (created 25.10.2012), last changed by `IT_FCOMMON` on 02.11.2026 |
| Embedded UI component | `/INOWITS/MB_CREATE_UI` "Bill of Material Views" (all item / sub-item / document entry) |
| Audience | A junior SAP ABAP developer who builds the backend, and the Emami Apps team that builds the screens |
| Goal | The new BOM application inside the Emami Apps MDM portal (`mm-mdm`) must behave exactly like the Web Dynpro, and must be able to **run in parallel with it** without disturbing it |

---

## How to read this document

The document has three parts.

* **Part 1 — Overview (this chapter).** What the application is, how a request travels, what objects exist, the shared status model, and the register of known defects with the decision needed for each.
* **Part 2 — As-is documentation (chapters A to F).** What the existing application does, method by method, with file/line citations, exact message texts, table fields and the parameter-to-field mapping of every posting function. These chapters were written by reading the real source on EDS. **When Part 3 says "see A §6", the field mapping in A §6 is the specification.** Line numbers (`CC 5264-6058`, `cu/src ...`) refer to the downloaded Web Dynpro sources, which are kept next to this document (see *Source files* at the end of Part 1).
* **Part 3 — To-be specification and go-live plan.** The classes, OData service, hub route and screens to build; how every as-is behaviour maps onto them; the parallel-run rules; the test plan and the build order for the junior developer.

| Chapter | Content | Read it when you build |
|---|---|---|
| A | Component controller: contexts, every user-written method, staging tables, posting field mapping, message catalogue, CRUD classes | everything (it is the core) |
| B | Search screen and entry checks: how a user reaches create / change / copy to plant / mass change | search, entry checks, change entry |
| C | Initiator views: key data, duplicates, submit, staging writes, workflow start, resubmit, copy | create request, draft, submit |
| D | Reviewer / approver views and the **posting to SAP** (create, change, plant extension, mass change), long texts, alerts, parallel-run clash points | review, approve, posting |
| E | `MB_CREATE_UI`: item, sub-item, document, text and multi-level BOM entry, with all item validations | item grid, validator |
| F | `/INOWITS/BOM_BDC` simulation, mass-change internals, `/INOWITS/CL_WF` as the BOM flow uses it, authority objects | simulation, workflow wrapper, authorisation |

---

## Flow charts (as-is)

![Figure A1: who does what and where the data goes](bom-diagrams/d01_bigpicture.png)

![Figure A2: request status 00 to 05](bom-diagrams/d02_status.png)

![Figure A3: how a user enters the application](bom-diagrams/d03_entry.png)

![Figure A4: creating a BOM (BC) up to submit](bom-diagrams/d04_create.png)

![Figure A5: review and approval](bom-diagrams/d05_review.png)

![Figure A6: what happens when SAP posts the BOM](bom-diagrams/d06_posting.png)

## 1. The application in one page

**What it is.** A request-and-approval application for Bill of Material master data. A user (initiator) asks for a BOM to be created, changed, extended to another plant, or mass-changed. The request is stored in staging tables (nothing touches SAP's real BOM tables yet), runs through a workflow (initiator → reviewer → approver), and **only the approver's last step posts the BOM into SAP** with standard function modules. Mails are sent at each step.

**Four processes (application IDs).**

| App ID | Process | Initiator view / window | Reviewer | Approver | Posting function module |
|---|---|---|---|---|---|
| `BC` | BOM **C**reate | `V_INITIATOR` / `W_INITIATOR` (also `V_MAIN`, `V_COMPLETE`) | `V_REVIEWER` | `V_APPROVER` | `CAD_CREATE_BOM_WITH_SUB_ITEMS` (`TCODE='CS01'`) |
| `BX` | BOM change (e**X**change) | `V_CHG_INITIATOR` / `W_CHG_INIT` | `V_CHG_REVIEWER` | `V_CHG_APPROVER` | delete-all items with `CSAP_MAT_BOM_OPEN` / `CSAP_BOM_ITEM_MAINTAIN` / `CSAP_MAT_BOM_CLOSE`, then `CAD_CHANGE_BOM_WITH_SUB_ITEMS` (`CS02`) |
| `BP` | BOM **P**lant assignment (extension to another plant, "copy to plant") | `V_PLANT_MAIN`, `PLNT_SELECTION`, `V_PLANT_SELECT(_2)` | `V_PLANT_REVIEWER` | `V_PLANT_APPROVER` | `CAD_CREATE_BOM_WITH_SUB_ITEMS` (`CS01`, new plant, new alternative) |
| `MBX` | BOM **m**ass change | `V_KEYDATA_MASS_CHG`, `V_MASS_CHG_POPUP`, `V_MASS_CHG` | same view family (`W_BMX_REV`) | `W_BMX_APPR` | `/INOWITS/MDM_MB_MASS_CHG` → `CAD_CHANGE_BOM_WITH_SUB_ITEMS` per BOM |

The posting is **not** a BAPI and **not** a BDC. `/INOWITS/BOM_BDC` (a CS01 batch-input) is used only to *simulate* before submit. `/INOWITS/MB_BDC_CREATE` (a recorded CS01) is dead code.

**Status model** (domain `/INOWITS/TRNAS_STATUS`, table `/INOWITS/M_TRANS`, written only through `/INOWITS/CL_WF` except where chapter D says otherwise):

| Code | Meaning |
|---|---|
| 00 | Saved as draft |
| 01 | Requested |
| 02 | In progress (at a reviewer or approver level) |
| 03 | Completed |
| 04 | Sent back to the initiator |
| 05 | Rejected |

**Counts on EDS client 900 today** (for orientation only, query run 08.12.2026): `/INOWITS/M_TRANS` holds BC 167, BX 76, BP 57 and MBX 4 requests (app ID `MBC`, 104 rows, is the separate **mass BOM creation** app, workflow `WS90000103` "MDM Mass Creation", function module `/INOWITS/MDM_MB_MASS_CREATE`; it is opened from the *Mass Create* button of the search list but is not one of the four processes of this component, see decision 8 in section 7). The status split of BC + BX + BP together (300 requests) is 00: 1, 01: 85, 03: 152, 04: 4, 05: 58; none is in status 02.

**People and roles.** The initiator needs authority object `ZMDM_B2` (ACTVT 01, plus `MTART` and `STLAN`) to open the app and `ZMDM_B1` (ACTVT 01 plus plant) to start a change. Adding or removing a component needs `ZBOM_ADD` ACTVT 01 (the field `MTART` exists on the object but the code does **not** pass it, so only the activity counts). There is **no authority check** for mass change (MBX), for reviewer/approver actions (the workflow agent assignment is the only gate) or for the posting itself (the standard CS01/CS02 checks run as the dialog user). Reviewer and approver are *workflow agents* resolved by `/INOWITS/CL_WF` from the workflow configuration (`/INOWITS/WF_KEY`, `WF_DEF`, `WF_ROLE`; chapter F §3). **Routing keys:** BC, BX and BP route on material type (`MTART`), usage (`STLAN`) and external material group (`EXTWG`); only MBX routes on plant and usage (this corrects chapter A §4, which says otherwise). SAP workflow templates on EDS: BC `WS90000021`, BX `WS90000036`, BP `WS90000037`, MBX `WS90000461`. Full details in chapter F §3 and §4.

---

## 2. All entry points (Web Dynpro applications of the component)

`ZMDM_BOM` starts `/INOWITS/MB_INITIAL` (window plug `DEFAULT`, view `W_INITIATOR`, `WDPREFERREDRENDERING=STAND_ONLY`). The other applications are the *targets of workflow work items and mails* (a reviewer or approver opens one of them from the SAP inbox or a mail link), and shortcuts.

| Web Dynpro application | Description | Starts view |
|---|---|---|
| `/INOWITS/MB_INITIAL` | BOM - Initial (what `ZMDM_BOM` starts) | `W_INITIATOR` |
| `/INOWITS/MB_CREATION_PROC_APP` | BOM - Initiator | `W_INITIATOR` |
| `/INOWITS/MB_CREATION_REVIEWER` | Reviewer Screen | `W_REVIEWER` |
| `/INOWITS/MB_CREATION_APPROVER` | BOM - Approver Screen | `W_APPROVER` |
| `/INOWITS/MB_CREATE_RESUBMIT` | Creation Resubmit (after send back) | `W_INIT_RESUB` |
| `/INOWITS/MB_DISPLAY` | BOM Display Data | `W_MB_DISPLAY` |
| `/INOWITS/MB_CHANGE_REV_APP` | BOM Change Process for Reviewer | `W_CHG_REVIEWER` |
| `/INOWITS/MB_CHANGE_APPR_APP` | BOM Change process for Approver | `W_CHG_APPROVER` |
| `/INOWITS/MB_CHANGE_RESUBMIT` | Change Resubmit | `W_CHG_RESUBMIT` |
| `/INOWITS/MB_BOM_GROUP_APP` | BOM Group - Initiator | `W_BOM_GP_INIT` |
| `/INOWITS/MB_PLANT_CREATION` | Plant Assignment Creation Process (reviewer) | `W_PLANT_REVIEWER` |
| `/INOWITS/MB_PLANT_CREATION_APP` | Plant Creation for Approver | `W_PLANT_APPROVER` |
| `/INOWITS/MB_PLANT_RESUBMIT` | Plant Resubmit | `W_PLANT_RESUBMIT` |
| `/INOWITS/MB_MASS_CHG_INIT` | BOM Mass Change Initiator | `W_BMX_INIT` |
| `/INOWITS/MB_MASS_CHG_REV` | BOM Mass Change Reviewer | `W_BMX_REV` |
| `/INOWITS/MB_MASS_CHG_APPR` | BOM Mass Change Approver | `W_BMX_APPR` |
| `/INOWITS/MB_CREATE_UI_APP` | Bill of Material Views (component `/INOWITS/MB_CREATE_UI`, window `W_MAIN`) | — |

Embedded components used by `/INOWITS/MB_CREATION_PROC` (component usages): `SALV_WD_TABLE` (ALV), `/INOWITS/P_UPLOAD_ATTACH` (attachments), `/INOWITS/P_COMMENTS_OBJ` (comments), `/INOWITS/MDM_CONFIG` (config adapter), `/INOWITS/MB_CREATE_UI` (item entry), `/INOWITS/MDM_DB` (the "My Requests / My Drafts" dashboard, opened with `my_req=BC`), `WDR_SELECT_OPTIONS`.

The dashboard component `/INOWITS/MDM_DB` and the attachment and comment components are shared with the Material, Vendor and other MDM apps. They are **not** part of this rebuild: the new app re-uses the existing material-side equivalents (`ZCL_MM_MDM_ATTACH`, comment routes of `ZMM_MDM_SRV`).

---

## 3. End-to-end flow (create, `BC`)

```
 User (initiator)                     Staging (/INOWITS/MB_*)        Workflow (/INOWITS/CL_WF)           SAP BOM tables
 ----------------                     -----------------------        -------------------------           --------------
 1 Open ZMDM_BOM -> V_SEARCH
   ZMDM_B2 authority check                                                                           
   (deep link MATNR+WERKS -> V_MAIN)
 2 Search BOMs / Create New Request
 3 V_MAIN key data: material, plant,
   usage (STLAN), external group (EXTWG)
   checks: material/plant/usage exist,
   not deleted, status<>BL, not bulk,
   workflow role row exists (WF_ROLE)
 4 Items, sub-items, documents, texts
   (component MB_CREATE_UI), alternative
   = max(MAST, staging)+1
 5 Save as draft ---------------------> M_TRANS status 00 (no workflow)
 6 Submit
   a item validation (MB_CREATE_UI)
   b simulate: artwork check + CS01
     dry run (/INOWITS/BOM_BDC)
   c emami_validation (ZEMAMI 521..575)
   d /INOWITS/M_TRANSID_GENERATE -----> M_TRANS row, status 01
   e write MB_MAST, MB_HEAD, MB_STKO,
     MB_STPO, MB_STPU, MB_DRAD
   f CL_WF=>START (simulate first) ------------------------> work item for reviewer (level L1)
   g CL_WF=>COMPLETE initiator step                           mail via /INOWITS/P_ALERT
 7 Reviewer: sees staging, may edit
   (UPDATE = delete+insert), approve /
   send back / reject / forward ---------------------------> status 02 / 04 / 05
 8 Approver: approve ->                                                                              
   CAD_CREATE_BOM_WITH_SUB_ITEMS (CS01) ----------------------------------------------------------> MAST / STKO / STPO / STAS / STZU
   BAPI_TRANSACTION_COMMIT (WAIT)
   long texts: UPDATE ltxsp + CREATE_TEXT/SAVE_TEXT (BOM, MZU/MKO/MPO)
   CL_WF=>COMPLETE ---------------------> status 03, mails (agents, initiator, BOM_CFT list)
```

Change (`BX`), plant assignment (`BP`) and mass change (`MBX`) use the same pattern with their own entry checks and posting; they are described in chapters B, C, D and F.

---

## 4. Object inventory (what exists on EDS)

**Web Dynpro:** component `/INOWITS/MB_CREATION_PROC` (62 views/windows + component controller), `/INOWITS/MB_CREATE_UI` (45 views/windows + controller), 18 applications.

**Staging tables** (all `TRANSP`, all keyed by `MANDT` + `TRANSID`; field lists in 1.5): `/INOWITS/MB_HEAD`, `MB_MAST`, `MB_STKO`, `MB_STPO`, `MB_STPU`, `MB_DRAD`, `MB_LOG` (only written by report `/INOWITS/BOM_CHANGE_LOG`, not by the Web Dynpro), `/INOWITS/MBX_DEL`; structures `/INOWITS/MB_*_ST`, `MB_SUCCESS_ST`, `MBX_DEL_ST`; view `/INOWITS/MB_MAT`.

**Workflow and request tables (shared with all MDM apps):** `/INOWITS/M_TRANS`, `/INOWITS/TRANS_I`, `/INOWITS/CM_META`, `/INOWITS/M_SELV`, `/INOWITS/WF_ROLE`, `/INOWITS/WF_R_H`, `/INOWITS/MASS_T`, `/INOWITS/MASS_CNG`.

**BOM configuration tables:** `/INOWITS/BOM_PNT` (plant list per change request with FLAG), `/INOWITS/BOM_CFT` (final-approval mailing list per `MTART` + `STLAN`), `/INOWITS/PNT_MAT`, `/INOWITS/PLNT_SL`, `/INOWITS/UOM_QTY`, `/INOWITS/MDM_KEY` (max alternatives), `/INOWITS/BOM_YPP_TEMP`, `/INOWITS/MAT_STS`, `ZBOMACT` (view).

**Function modules / classes:** `/INOWITS/M_TRANSID_GENERATE`, `/INOWITS/M_TRANSID_UPDATE` (group `/INOWITS/M_TRANS`); `/INOWITS/P_ALERT`, `P_ALERT2`, `P_ALERT_RFC` (group `/INOWITS/P_COMMON`); `/INOWITS/BOM_BDC` (group `/INOWITS/MDM_B`); `/INOWITS/MB_BDC_CREATE` (group `/INOWITS/MB_GET_NUM`, dead); `/INOWITS/MDM_MB_MASS_CHG`, `/INOWITS/MDM_MB_MASS_CREATE`; classes `/INOWITS/CL_WF`, `/INOWITS/MB_CL_{MAST,STKO,STPO,STPU,DRAD}_CRUD`, `/INOWITS/MASS_CNG`.

**Search helps:** `/INOWITS/MB_MATNR_SH`, `MB_MAT_SH`, `MB_WERKS_SH`, `MB_DISPO_SH`, `MB_RFPNT_SH`, `MB_SELKZ_SH`, `MB_VERTL_SH`.

**Standard SAP objects the posting relies on:** `CAD_CREATE_BOM_WITH_SUB_ITEMS`, `CAD_CHANGE_BOM_WITH_SUB_ITEMS`, `CAD_DISPLAY_BOM_WITH_SUB_ITEMS`, `CSAP_MAT_BOM_READ`, `CSAP_MAT_BOM_OPEN`, `CSAP_MAT_BOM_MAINTAIN`, `CSAP_BOM_ITEM_MAINTAIN`, `CSAP_MAT_BOM_CLOSE`, `CSAP_MAT_BOM_ITEM_SELECT`, `CS_WHERE_USED_MAT`, `CS_RC_NFMAT_CHECK`, `CS_RC_INIT`, `CS_BT_MASTB_READ`, `CP_CHK_DIMENSION`, `CREATE_TEXT`, `SAVE_TEXT`, `NUMBER_GET_NEXT` (object `/INOWITS/N`), `BAPI_TRANSACTION_COMMIT`, `SAP_WAPI_GET_WORKITEM_DETAIL`, `SAP_WAPI_WORKITEM_COMPLETE` (inside `CL_WF`).

---

## 5. Staging tables: field lists

Source: DDIC on EDS (`DD03L`, active). `*` = key field. Data element names in brackets are the domain-carrying elements, useful when you declare the OData / ABAP types.

#### `/INOWITS/MB_HEAD` — Bom Parent Child table (7 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | TRANSID | * | /INOWITS/TRANSID | NUMC | 10 | 0 |
| 3 | HEAD_ID | * | MATNR | CHAR | 18 | 0 |
| 4 | IDNRK | * | IDNRK | CHAR | 18 | 0 |
| 5 | POSNR | * | SPOSN | CHAR | 4 | 0 |
| 6 | POTX1 | * | POTX1 | CHAR | 40 | 0 |
| 7 | POSTP | * | POSTP | CHAR | 1 | 0 |

#### `/INOWITS/MB_MAST` — Material to BOM Link (18 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | TRANSID | * | /INOWITS/TRANSID | NUMC | 10 | 0 |
| 3 | MATNR | * | MATNR | CHAR | 18 | 0 |
| 4 | WERKS | * | WERKS_D | CHAR | 4 | 0 |
| 5 | STLAN | * | STLAN | CHAR | 1 | 0 |
| 6 | STLNR | * | STNUM | CHAR | 8 | 0 |
| 7 | STLAL | * | STALT | CHAR | 2 | 0 |
| 8 | LOSVN |  | LOSVN | QUAN | 13 | 3 |
| 9 | LOSBS |  | LOSBS | QUAN | 13 | 3 |
| 10 | ANDAT |  | ANDAT | DATS | 8 | 0 |
| 11 | ANNAM |  | ANNAM | CHAR | 12 | 0 |
| 12 | AEDAT |  | AEDAT | DATS | 8 | 0 |
| 13 | AENAM |  | AENAM | CHAR | 12 | 0 |
| 14 | CSLTY |  | CSLTY | CHAR | 1 | 0 |
| 15 | TETYP |  | TETYP_D | CHAR | 1 | 0 |
| 16 | EXSTL |  | EXSTL | CHAR | 18 | 0 |
| 17 | LOSME |  | CS_LOSME | UNIT | 3 | 0 |
| 18 | EXTWG |  | EXTWG | CHAR | 18 | 0 |

#### `/INOWITS/MB_STKO` — BOM Header (38 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | TRANSID | * | /INOWITS/TRANSID | NUMC | 10 | 0 |
| 3 | STLTY | * | STLTY | CHAR | 1 | 0 |
| 4 | STLNR | * | STNUM | CHAR | 8 | 0 |
| 5 | STLAL | * | STALT | CHAR | 2 | 0 |
| 6 | STKOZ | * | CIM_COUNT | NUMC | 8 | 0 |
| 7 | DATUV |  | DATUV | DATS | 8 | 0 |
| 8 | TECHV |  | TECHV | CHAR | 12 | 0 |
| 9 | AENNR |  | AENNR | CHAR | 12 | 0 |
| 10 | LKENZ |  | LKENZ | CHAR | 1 | 0 |
| 11 | LOEKZ |  | LOKNZ | CHAR | 1 | 0 |
| 12 | VGKZL |  | VGKZL | NUMC | 8 | 0 |
| 13 | ANDAT |  | ANDAT | DATS | 8 | 0 |
| 14 | ANNAM |  | ANNAM | CHAR | 12 | 0 |
| 15 | AEDAT |  | AEDAT | DATS | 8 | 0 |
| 16 | AENAM |  | AENAM | CHAR | 12 | 0 |
| 17 | BMEIN |  | BASME | UNIT | 3 | 0 |
| 18 | BMENG |  | BASMN | QUAN | 13 | 3 |
| 19 | CADKZ |  | CADKZ | CHAR | 1 | 0 |
| 20 | LABOR |  | LABOR | CHAR | 3 | 0 |
| 21 | LTXSP |  | LTXSP_CP | LANG | 1 | 0 |
| 22 | STKTX |  | STKTX | CHAR | 40 | 0 |
| 23 | STLST |  | STLST | NUMC | 2 | 0 |
| 24 | WRKAN |  | WRKAN | CHAR | 4 | 0 |
| 25 | DVDAT |  | DVDAT | DATS | 8 | 0 |
| 26 | DVNAM |  | DVNAM | CHAR | 12 | 0 |
| 27 | AEHLP |  | CC_AEHLP | NUMC | 2 | 0 |
| 28 | ALEKZ |  | CS_ALEKZ | CHAR | 1 | 0 |
| 29 | GUIDX |  | CS_GUIDB | RAW | 16 | 0 |
| 30 | STLBE |  | STLBE | CHAR | 4 | 0 |
| 31 | GROES |  | GROES | CHAR | 32 | 0 |
| 32 | ZTEXT |  | CSTEXT | CHAR | 40 | 0 |
| 33 | LOSVN |  | LOSVN | QUAN | 13 | 3 |
| 34 | LOSBS |  | LOSBS | QUAN | 13 | 3 |
| 35 | LOSME |  | CS_LOSME | UNIT | 3 | 0 |
| 36 | BOM_LTEXT |  | /INOWITS/TEXT | STRG | 0 | 0 |
| 37 | BOM_ALTEXT |  | /INOWITS/TEXT | STRG | 0 | 0 |
| 38 | AUSKZ |  | CSAUS | CHAR | 1 | 0 |

#### `/INOWITS/MB_STPO` — BOM item (141 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | TRANSID | * | /INOWITS/TRANSID | NUMC | 10 | 0 |
| 3 | SL_NO | * | INT4 | INT4 | 10 | 0 |
| 4 | STLTY |  | STLTY | CHAR | 1 | 0 |
| 5 | STLNR |  | STNUM | CHAR | 8 | 0 |
| 6 | STLKN |  | STLKN | NUMC | 8 | 0 |
| 7 | STPOZ |  | CIM_COUNT | NUMC | 8 | 0 |
| 8 | DATUV |  | DATUV | DATS | 8 | 0 |
| 9 | TECHV |  | TECHV | CHAR | 12 | 0 |
| 10 | AENNR |  | AENNR | CHAR | 12 | 0 |
| 11 | LKENZ |  | LKENZ | CHAR | 1 | 0 |
| 12 | VGKNT |  | VGKNT | NUMC | 8 | 0 |
| 13 | VGPZL |  | VGPZL | NUMC | 8 | 0 |
| 14 | ANDAT |  | ANDAT | DATS | 8 | 0 |
| 15 | ANNAM |  | ANNAM | CHAR | 12 | 0 |
| 16 | AEDAT |  | AEDAT | DATS | 8 | 0 |
| 17 | AENAM |  | AENAM | CHAR | 12 | 0 |
| 18 | IDNRK |  | IDNRK | CHAR | 18 | 0 |
| 19 | PSWRK |  | PSWRK | CHAR | 4 | 0 |
| 20 | POSTP |  | POSTP | CHAR | 1 | 0 |
| 21 | POSNR |  | SPOSN | CHAR | 4 | 0 |
| 22 | SORTF |  | SORTP | CHAR | 10 | 0 |
| 23 | MEINS |  | KMPME | UNIT | 3 | 0 |
| 24 | MENGE |  | KMPMG | QUAN | 13 | 3 |
| 25 | FMENG |  | FMNGE | CHAR | 1 | 0 |
| 26 | AUSCH |  | KAUSF | DEC | 5 | 2 |
| 27 | AVOAU |  | AVOAU | DEC | 5 | 2 |
| 28 | NETAU |  | NETAU | CHAR | 1 | 0 |
| 29 | SCHGT |  | SCHGT | CHAR | 1 | 0 |
| 30 | BEIKZ |  | BEIKZ | CHAR | 1 | 0 |
| 31 | ERSKZ |  | ERSKZ | CHAR | 1 | 0 |
| 32 | RVREL |  | RVREL | CHAR | 1 | 0 |
| 33 | SANFE |  | SANFE | CHAR | 1 | 0 |
| 34 | SANIN |  | SANIN | CHAR | 1 | 0 |
| 35 | SANKA |  | CS_SANKA | CHAR | 1 | 0 |
| 36 | SANKO |  | SANKO | CHAR | 1 | 0 |
| 37 | SANVS |  | SANVS | CHAR | 1 | 0 |
| 38 | STKKZ |  | STKKZ | CHAR | 1 | 0 |
| 39 | REKRI |  | REKRI | CHAR | 1 | 0 |
| 40 | REKRS |  | REKRS | CHAR | 1 | 0 |
| 41 | CADPO |  | CADPO | CHAR | 1 | 0 |
| 42 | NFMAT |  | CS_NFMAT | CHAR | 18 | 0 |
| 43 | NLFZT |  | NLFZT | DEC | 3 | 0 |
| 44 | VERTI |  | SA_VERTI | CHAR | 4 | 0 |
| 45 | ALPOS |  | ALPOS | CHAR | 1 | 0 |
| 46 | EWAHR |  | EWAHR | DEC | 3 | 0 |
| 47 | EKGRP |  | EKGRP | CHAR | 3 | 0 |
| 48 | LIFZT |  | LIFZT | DEC | 3 | 0 |
| 49 | LIFNR |  | LIFNR | CHAR | 10 | 0 |
| 50 | PREIS |  | CPREI | CURR | 11 | 2 |
| 51 | PEINH |  | PEINH | DEC | 5 | 0 |
| 52 | WAERS |  | WAERS | CUKY | 5 | 0 |
| 53 | SAKTO |  | SAKTO | CHAR | 10 | 0 |
| 54 | ROANZ |  | ROANZ | QUAN | 13 | 3 |
| 55 | ROMS1 |  | ROMS1 | QUAN | 13 | 3 |
| 56 | ROMS2 |  | ROMS2 | QUAN | 13 | 3 |
| 57 | ROMS3 |  | ROMS3 | QUAN | 13 | 3 |
| 58 | ROMEI |  | ROMEI | UNIT | 3 | 0 |
| 59 | ROMEN |  | ROMEN | QUAN | 13 | 3 |
| 60 | RFORM |  | RFORM | CHAR | 2 | 0 |
| 61 | UPSKZ |  | UPSKZ | CHAR | 1 | 0 |
| 62 | VALKZ |  | VALKZ | CHAR | 1 | 0 |
| 63 | LTXSP |  | LTXSP_CP | LANG | 1 | 0 |
| 64 | POTX1 |  | POTX1 | CHAR | 40 | 0 |
| 65 | POTX2 |  | POTX2 | CHAR | 40 | 0 |
| 66 | OBJTY |  | OBJTY | CHAR | 1 | 0 |
| 67 | MATKL |  | MATKL | CHAR | 9 | 0 |
| 68 | WEBAZ |  | WEBAZ | DEC | 3 | 0 |
| 69 | DOKAR |  | DOKAR | CHAR | 3 | 0 |
| 70 | DOKNR |  | DOKNR | CHAR | 25 | 0 |
| 71 | DOKVR |  | DOKVR | CHAR | 2 | 0 |
| 72 | DOKTL |  | DOKTL_D | CHAR | 3 | 0 |
| 73 | CSSTR |  | CSSTR | DEC | 5 | 2 |
| 74 | CLASS |  | KLASSE_D | CHAR | 18 | 0 |
| 75 | KLART |  | KLASSENART | CHAR | 3 | 0 |
| 76 | POTPR |  | POTPR | CHAR | 1 | 0 |
| 77 | AWAKZ |  | AWAKZ | CHAR | 1 | 0 |
| 78 | INSKZ |  | INSKZ | CHAR | 1 | 0 |
| 79 | VCEKZ |  | VCEKZ | CHAR | 1 | 0 |
| 80 | VSTKZ |  | VSTKZ | CHAR | 1 | 0 |
| 81 | VACKZ |  | VACKZ | CHAR | 1 | 0 |
| 82 | EKORG |  | EKORG | CHAR | 4 | 0 |
| 83 | CLOBK |  | CLOBK | CHAR | 1 | 0 |
| 84 | CLMUL |  | CLMULT | CHAR | 1 | 0 |
| 85 | CLALT |  | CLALT | CHAR | 1 | 0 |
| 86 | CVIEW |  | ABTEILUNG | CHAR | 10 | 0 |
| 87 | KNOBJ |  | KNOBJ | NUMC | 18 | 0 |
| 88 | LGORT |  | CSLGO | CHAR | 4 | 0 |
| 89 | KZKUP |  | KZKUP | CHAR | 1 | 0 |
| 90 | INTRM |  | INTRM | CHAR | 18 | 0 |
| 91 | TPEKZ |  | TPEKZ | CHAR | 1 | 0 |
| 92 | STVKN |  | STVKN | NUMC | 8 | 0 |
| 93 | DVDAT |  | DVDAT | DATS | 8 | 0 |
| 94 | DVNAM |  | DVNAM | CHAR | 12 | 0 |
| 95 | DSPST |  | CS_DISPO | CHAR | 2 | 0 |
| 96 | ALPST |  | CS_ALPST | CHAR | 1 | 0 |
| 97 | ALPRF |  | CS_ALPRF | NUMC | 2 | 0 |
| 98 | ALPGR |  | CS_ALPGR | CHAR | 2 | 0 |
| 99 | KZNFP |  | CS_KZNFP | CHAR | 1 | 0 |
| 100 | NFGRP |  | CS_NFGRP | CHAR | 2 | 0 |
| 101 | NFEAG |  | CS_NFEAG | CHAR | 2 | 0 |
| 102 | KNDVB |  | CS_KNDVB | CHAR | 1 | 0 |
| 103 | KNDBZ |  | CS_KNDBZ | CHAR | 1 | 0 |
| 104 | KSTTY |  | CS_KSTTY | CHAR | 1 | 0 |
| 105 | KSTNR |  | CS_KSTNR | CHAR | 8 | 0 |
| 106 | KSTKN |  | CS_KSTKN | NUMC | 8 | 0 |
| 107 | KSTPZ |  | CS_KSTPZ | NUMC | 8 | 0 |
| 108 | CLSZU |  | CS_CLSZU | NUMC | 8 | 0 |
| 109 | KZCLB |  | CS_KZCLB | CHAR | 1 | 0 |
| 110 | AEHLP |  | CC_AEHLP | NUMC | 2 | 0 |
| 111 | PRVBE |  | PRVBE | CHAR | 10 | 0 |
| 112 | NLFZV |  | CS_NLFZV | DEC | 3 | 0 |
| 113 | NLFMV |  | CS_NLFMV | UNIT | 3 | 0 |
| 114 | IDPOS |  | CS_IDPOS | CHAR | 20 | 0 |
| 115 | IDHIS |  | CS_IDHIS | NUMC | 5 | 0 |
| 116 | IDVAR |  | CS_IDVAR | CHAR | 5 | 0 |
| 117 | ALEKZ |  | CS_ALEKZ | CHAR | 1 | 0 |
| 118 | ITMID |  | CS_ITMID | CHAR | 8 | 0 |
| 119 | GUID |  | CS_CHAR22 | CHAR | 22 | 0 |
| 120 | ITSOB |  | CS_SOBSL | CHAR | 2 | 0 |
| 121 | RFPNT |  | CN_RFPNT | CHAR | 20 | 0 |
| 122 | GUIDX |  | CS_GUID | RAW | 16 | 0 |
| 123 | CUFACTOR |  | /CUM/CUFACTOR | NUMC | 6 | 0 |
| 124 | FUNCID |  | CCC_FUNCID | CHAR | 40 | 0 |
| 125 | AENRA |  | CPCS_ECN_TO | CHAR | 12 | 0 |
| 126 | BOMOB |  | BOMOB | CHAR | 58 | 0 |
| 127 | DATUB |  | DATUB | DATS | 8 | 0 |
| 128 | DUMPS |  | DUMPS | CHAR | 1 | 0 |
| 129 | IDENT |  | ITMID | CHAR | 8 | 0 |
| 130 | KTEXT |  | KMPTX | CHAR | 40 | 0 |
| 131 | LTXPO |  | LTXPO | CHAR | 1 | 0 |
| 132 | OBTSP |  | OBTSP | CHAR | 1 | 0 |
| 133 | OBKTX |  | OBKTX | CHAR | 40 | 0 |
| 134 | ROKME |  | ROKME | UNIT | 3 | 0 |
| 135 | ROAME |  | ROAME | UNIT | 3 | 0 |
| 136 | STLKZ |  | STLKZ | CHAR | 1 | 0 |
| 137 | KZAUS |  | CS_KZAUS | CHAR | 1 | 0 |
| 138 | SCHKZ |  | CS_SCHGT | CHAR | 1 | 0 |
| 139 | ITEM_TEXT |  | /INOWITS/TEXT | STRG | 0 | 0 |
| 140 | AUSKZ |  | CSAUS | CHAR | 1 | 0 |
| 141 | ITEM |  | POSNR | NUMC | 6 | 0 |

#### `/INOWITS/MB_STPU` — BOM Subitem (12 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | TRANSID | * | /INOWITS/TRANSID | NUMC | 10 | 0 |
| 3 | STLTY | * | STLTY | CHAR | 1 | 0 |
| 4 | STLNR | * | STNUM | CHAR | 8 | 0 |
| 5 | STLKN | * | STLKN | NUMC | 8 | 0 |
| 6 | STPOZ | * | CIM_COUNT | NUMC | 8 | 0 |
| 7 | UPOSZ | * | UPOSZ | CHAR | 4 | 0 |
| 8 | UPMNG |  | UPMNG | QUAN | 13 | 3 |
| 9 | EBORT |  | EBORT | CHAR | 20 | 0 |
| 10 | UPTXT |  | UPTXT | CHAR | 40 | 0 |
| 11 | ITEM |  | POSNR | NUMC | 6 | 0 |
| 12 | SITEM |  | CS_ITMID | CHAR | 8 | 0 |

#### `/INOWITS/MB_DRAD` — Document-Object Link (19 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | TRANSID | * | /INOWITS/TRANSID | NUMC | 10 | 0 |
| 3 | DOKAR | * | DOKAR | CHAR | 3 | 0 |
| 4 | DOKNR | * | DOKNR | CHAR | 25 | 0 |
| 5 | DOKVR | * | DOKVR | CHAR | 2 | 0 |
| 6 | DOKTL | * | DOKTL_D | CHAR | 3 | 0 |
| 7 | DOKOB | * | /INOWITS/MB_DOKOB | CHAR | 10 | 0 |
| 8 | OBZAE | * | OBZAE | NUMC | 4 | 0 |
| 9 | OBJKY | * | OBJKY | CHAR | 50 | 0 |
| 10 | VRKSTAT |  | VRKSTAT | CHAR | 1 | 0 |
| 11 | VRKSTAT1 |  | STAT_OBVK | CHAR | 2 | 0 |
| 12 | VOBJ |  | TABELLE | CHAR | 30 | 0 |
| 13 | VKEY |  | OBJKY | CHAR | 50 | 0 |
| 14 | VDIR |  | DRADDIR | CHAR | 1 | 0 |
| 15 | VIEWFLAG |  | CV_VIEW_FLAG | CHAR | 1 | 0 |
| 16 | DELFLAG |  | DEL_DRAD_FLAG | CHAR | 1 | 0 |
| 17 | LONGTEXT_ID |  | LONGTEXT_ID | CHAR | 32 | 0 |
| 18 | CAD_POS |  | CAD_POS | CHAR | 1 | 0 |
| 19 | CM_FIXED |  | DMS_CM_FIXED | CHAR | 1 | 0 |

#### `/INOWITS/MB_LOG` — BOM change log (19 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | COUNTER | * | /INOWITS/SNO | INT4 | 10 | 0 |
| 3 | CDATE | * | CDATE | DATS | 8 | 0 |
| 4 | WERKS | * | WERKS_D | CHAR | 4 | 0 |
| 5 | UDATE |  | UDATE | DATS | 8 | 0 |
| 6 | UTIME |  | UTIME | TIMS | 6 | 0 |
| 7 | USERNAME |  | USERNAME | CHAR | 12 | 0 |
| 8 | CHANGENR |  | CDCHANGENR | CHAR | 10 | 0 |
| 9 | OBJECTID |  | CDOBJECTV | CHAR | 90 | 0 |
| 10 | MATNR |  | MATNR | CHAR | 18 | 0 |
| 11 | IDNRK |  | IDNRK | CHAR | 18 | 0 |
| 12 | STLAL |  | STLAL | CHAR | 2 | 0 |
| 13 | CHNGIND |  | CDCHNGIND | CHAR | 1 | 0 |
| 14 | TEXT |  | DOMNAME | CHAR | 30 | 0 |
| 15 | VALUE_NEW |  | CDFLDVALN | CHAR | 254 | 0 |
| 16 | VALUE_OLD |  | CDFLDVALO | CHAR | 254 | 0 |
| 17 | FIELD |  | SCRTEXT_L | CHAR | 40 | 0 |
| 18 | FNAME |  | FIELDNAME | CHAR | 30 | 0 |
| 19 | CNT |  | INT4 | INT4 | 10 | 0 |

#### `/INOWITS/MBX_DEL` — Bom Mass Change Deleted entries table. (10 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | TRANSID | * | /INOWITS/TRANSID | NUMC | 10 | 0 |
| 3 | S_NO | * | INT4 | INT4 | 10 | 0 |
| 4 | VBKZ |  | VBKZ | CHAR | 1 | 0 |
| 5 | MATNR |  | MATNR | CHAR | 18 | 0 |
| 6 | STLAL |  | STLAL | CHAR | 2 | 0 |
| 7 | STLTY |  | STLTY | CHAR | 1 | 0 |
| 8 | STLNR |  | STNUM | CHAR | 8 | 0 |
| 9 | STLKN |  | STLKN | NUMC | 8 | 0 |
| 10 | STPOZ |  | CIM_COUNT | NUMC | 8 | 0 |

#### `/INOWITS/M_TRANS` — MDM : Transactions Header Details (16 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | TRANSID | * | /INOWITS/TRANSID | NUMC | 10 | 0 |
| 3 | APP_ID | * | /INOWITS/WF_APP_ID | CHAR | 6 | 0 |
| 4 | OBJ_VALUE |  | /INOWITS/OBJ_VALUE | CHAR | 20 | 0 |
| 5 | STATUS |  | /INOWITS/TRNAS_STATUS | NUMC | 2 | 0 |
| 6 | START_DATE |  |  | DATS | 8 | 0 |
| 7 | END_DATE |  |  | DATS | 8 | 0 |
| 8 | START_TIME |  |  | TIMS | 6 | 0 |
| 9 | END_TIME |  |  | TIMS | 6 | 0 |
| 10 | USER_ID |  | USER_ID | CHAR | 30 | 0 |
| 11 | TOP_WI_ID |  | SWW_WIID | NUMC | 12 | 0 |
| 12 | DUPLICATE |  | /INOWITS/MDM_DUPLICATE | CHAR | 1 | 0 |
| 13 | GEN_TYPE |  | /INOWITS/WF_GEN_TYPE | CHAR | 15 | 0 |
| 14 | GEN_FIELD |  | /INOWITS/WF_GEN_FIELD | CHAR | 10 | 0 |
| 15 | GEN_FIELD2 |  | /INOWITS/WF_GEN_FIELD2 | CHAR | 20 | 0 |
| 16 | GEN_FIELD3 |  | /INOWITS/WF_GEN_FIELD3 | CHAR | 20 | 0 |

#### `/INOWITS/TRANS_I` — MDM : Transaction item details (13 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | TRANSID | * | /INOWITS/TRANSID | NUMC | 10 | 0 |
| 3 | APP_ID | * | /INOWITS/WF_APP_ID | CHAR | 6 | 0 |
| 4 | SERIAL_NO | * | EBELP | NUMC | 5 | 0 |
| 5 | LVL | * | /INOWITS/_LVL | CHAR | 20 | 0 |
| 6 | TYPE_LVL | * | /INOWITS/WF_TYPE_LVL | CHAR | 1 | 0 |
| 7 | ROLE | * | /INOWITS/ROLE_ID | NUMC | 10 | 0 |
| 8 | START_DATE |  |  | DATS | 8 | 0 |
| 9 | END_DATE |  |  | DATS | 8 | 0 |
| 10 | START_TIME |  |  | TIMS | 6 | 0 |
| 11 | END_TIME |  |  | TIMS | 6 | 0 |
| 12 | USER_ID |  | USER_ID | CHAR | 30 | 0 |
| 13 | STATUS |  | /INOWITS/MDM_ITEM_STATUS | CHAR | 1 | 0 |

#### `/INOWITS/CM_META` — Cleansing meta dat for material (28 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | TRANSID | * | /INOWITS/TRANSID | NUMC | 10 | 0 |
| 3 | MATNR |  | MATNR | CHAR | 18 | 0 |
| 4 | WORD1 |  | CHAR10 | CHAR | 10 | 0 |
| 5 | WORD2 |  | CHAR10 | CHAR | 10 | 0 |
| 6 | WORD3 |  | CHAR10 | CHAR | 10 | 0 |
| 7 | WORD4 |  | CHAR10 | CHAR | 10 | 0 |
| 8 | WORD5 |  | CHAR10 | CHAR | 10 | 0 |
| 9 | WORD6 |  | CHAR10 | CHAR | 10 | 0 |
| 10 | WORD7 |  | CHAR10 | CHAR | 10 | 0 |
| 11 | WORD8 |  | CHAR10 | CHAR | 10 | 0 |
| 12 | WORD9 |  | CHAR10 | CHAR | 10 | 0 |
| 13 | WORD10 |  | CHAR10 | CHAR | 10 | 0 |
| 14 | REMAIN_WORDS |  |  | CHAR | 40 | 0 |
| 15 | MAKTX |  | MAKTX | CHAR | 40 | 0 |
| 16 | TOT_DESCR |  | MAKTG | CHAR | 40 | 0 |
| 17 | MTART |  | MTART | CHAR | 4 | 0 |
| 18 | MEINS |  | MEINS | UNIT | 3 | 0 |
| 19 | BISMT |  | BISMT | CHAR | 18 | 0 |
| 20 | PRDHA |  | PRODH_D | CHAR | 18 | 0 |
| 21 | MFRNR |  | MFRNR | CHAR | 10 | 0 |
| 22 | MFRPN |  | MFRPN | CHAR | 40 | 0 |
| 23 | MATKL |  | MATKL | CHAR | 9 | 0 |
| 24 | VHDR_IN |  |  | CHAR | 1 | 0 |
| 25 | LVORM |  | LVORM | CHAR | 1 | 0 |
| 26 | ATTYP |  | ATTYP | CHAR | 2 | 0 |
| 27 | EAN11 |  | EAN11 | CHAR | 18 | 0 |
| 28 | STATUS |  | /INOWITS/META_STATUS | CHAR | 4 | 0 |

#### `/INOWITS/M_SELV` — Views changed in change process (4 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | TRANSID | * | /INOWITS/TRANSID | NUMC | 10 | 0 |
| 3 | VIEW_NAME | * | /INOWITS/VWNM | CHAR | 30 | 0 |
| 4 | V_DES |  | CHAR120 | CHAR | 120 | 0 |

#### `/INOWITS/MASS_T` — MDM mass creating sub items table (9 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | TRANSID | * | /INOWITS/TRANSID | NUMC | 10 | 0 |
| 3 | SUB_TRANS | * | /INOWITS/TRANSID | NUMC | 10 | 0 |
| 4 | STATUS |  | /INOWITS/MDM_ITEM_STATUS | CHAR | 1 | 0 |
| 5 | CREATED_ON |  |  | DATS | 8 | 0 |
| 6 | CREATED_BY |  | SYUNAME | CHAR | 12 | 0 |
| 7 | CHANGED_ON |  |  | DATS | 8 | 0 |
| 8 | CHANGED_BY |  | SYUNAME | CHAR | 12 | 0 |
| 9 | OBJVAL |  | OBJNR | CHAR | 18 | 0 |

#### `/INOWITS/BOM_PNT` — BOM Plants (5 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | TRANSID | * | /INOWITS/TRANSID | NUMC | 10 | 0 |
| 3 | WERKS | * | WERKS_D | CHAR | 4 | 0 |
| 4 | WTEXT |  | WTEXT | CHAR | 30 | 0 |
| 5 | FLAG |  | BOOLEAN | CHAR | 1 | 0 |

#### `/INOWITS/BOM_CFT` — BOM CFT Mail Maintenance (4 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | MTART | * | MTART | CHAR | 4 | 0 |
| 3 | STLAN | * | STLAN | CHAR | 1 | 0 |
| 4 | CFT_MAIL | * | AD_SMTPADR | CHAR | 241 | 0 |

#### `/INOWITS/BOM_YPP_TEMP` — BOM Structure (16 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MATNR |  | MATNR | CHAR | 18 | 0 |
| 2 | WERKS |  | WERKS_D | CHAR | 4 | 0 |
| 3 | STLAL |  | STLAL | CHAR | 2 | 0 |
| 4 | AENNR |  | AENNR | CHAR | 12 | 0 |
| 5 | AETXT |  | CC_AETXT | CHAR | 40 | 0 |
| 6 | BMENG |  | BMENG | QUAN | 13 | 3 |
| 7 | DATUV |  | DATUV | DATS | 8 | 0 |
| 8 | EXSTL |  | EXSTL | CHAR | 18 | 0 |
| 9 | IDNRK |  | IDNRK | CHAR | 18 | 0 |
| 10 | MEINS |  | MEINS | UNIT | 3 | 0 |
| 11 | MENGE |  | KMPMG | QUAN | 13 | 3 |
| 12 | PLANT |  | WERKS_D | CHAR | 4 | 0 |
| 13 | POSTP |  | POSTP | CHAR | 1 | 0 |
| 14 | SORTF |  | SORTF | CHAR | 2 | 0 |
| 15 | STLAN |  | STLAN | CHAR | 1 | 0 |
| 16 | STLBE |  | STLBE | CHAR | 4 | 0 |

#### `/INOWITS/MAT_STS` — Material Status (4 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MATNR |  | MATNR | CHAR | 18 | 0 |
| 2 | WERKS |  | WERKS_D | CHAR | 4 | 0 |
| 3 | MSGTYP |  | BDC_MART | CHAR | 1 | 0 |
| 4 | LOG |  | CHAR255 | CHAR | 255 | 0 |

#### `/INOWITS/WF_KEY` — MDM: Workflow Key value (9 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | APP_ID | * | /INOWITS/WF_APP_ID | CHAR | 6 | 0 |
| 3 | KEY_NAME | * | /INOWITS/WF_KEY_NAME | CHAR | 20 | 0 |
| 4 | VALUE | * | /INOWITS/WF_VALUE | CHAR | 20 | 0 |
| 5 | ACTIVE |  | /INOWITS/WF_ACTIVE | CHAR | 1 | 0 |
| 6 | CREATED_ON |  | /INOWITS/CREATED_ON | DATS | 8 | 0 |
| 7 | CREATED_BY |  | /INOWITS/CREATED_BY | CHAR | 12 | 0 |
| 8 | CHANGED_ON |  | /INOWITS/CHANGED_ON | DATS | 8 | 0 |
| 9 | CHANGED_BY |  | /INOWITS/CHANGED_BY | CHAR | 12 | 0 |

#### `/INOWITS/WF_DEF` — MDM : Level Definition (19 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | APP_ID | * | /INOWITS/WF_APP_ID | CHAR | 6 | 0 |
| 3 | GEN_TYPE | * | /INOWITS/WF_GEN_TYPE | CHAR | 15 | 0 |
| 4 | GEN_FIELD | * | /INOWITS/WF_GEN_FIELD | CHAR | 10 | 0 |
| 5 | GEN_FIELD2 | * | /INOWITS/WF_GEN_FIELD2 | CHAR | 20 | 0 |
| 6 | GEN_FIELD3 | * | /INOWITS/WF_GEN_FIELD3 | CHAR | 20 | 0 |
| 7 | GEN_FIELD4 | * | /INOWITS/WF_GEN_FIELD4 | CHAR | 20 | 0 |
| 8 | TYPE_LVL | * | /INOWITS/WF_TYPE_LVL | CHAR | 1 | 0 |
| 9 | LVL | * | /INOWITS/WF_LEVEL | CHAR | 20 | 0 |
| 10 | LEVEL_TEXT |  | NAME1 | CHAR | 30 | 0 |
| 11 | MAX_ROLE |  | /INOWITS/WF_MAX_ROLE | NUMC | 2 | 0 |
| 12 | MIN_APPR |  | /INOWITS/WF_MIN_APP | NUMC | 2 | 0 |
| 13 | TYPE |  | /INOWITS/WF_TYPE | CHAR | 2 | 0 |
| 14 | ACTIVE |  | /INOWITS/WF_ACTIVE | CHAR | 1 | 0 |
| 15 | CREATED_ON |  | /INOWITS/CREATED_ON | DATS | 8 | 0 |
| 16 | CREATED_BY |  | /INOWITS/CREATED_BY | CHAR | 12 | 0 |
| 17 | CHANGED_ON |  | /INOWITS/CHANGED_ON | DATS | 8 | 0 |
| 18 | CHANGED_BY |  | /INOWITS/CHANGED_BY | CHAR | 12 | 0 |
| 19 | PIR_TYPE |  | /INOWITS/PIR_WF_TYPE | CHAR | 2 | 0 |

#### `/INOWITS/WF_ROLE` — MDM : Level Role Assignment (23 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | APP_ID | * | /INOWITS/WF_APP_ID | CHAR | 6 | 0 |
| 3 | START_DATE | * | /INOWITS/WF_START_DATE | DATS | 8 | 0 |
| 4 | GEN_TYPE | * | /INOWITS/WF_GEN_TYPE | CHAR | 15 | 0 |
| 5 | GEN_FIELD | * | /INOWITS/WF_GEN_FIELD | CHAR | 10 | 0 |
| 6 | GEN_FIELD2 | * | /INOWITS/WF_GEN_FIELD2 | CHAR | 20 | 0 |
| 7 | GEN_FIELD3 | * | /INOWITS/WF_GEN_FIELD3 | CHAR | 20 | 0 |
| 8 | GEN_FIELD4 | * | /INOWITS/WF_GEN_FIELD4 | CHAR | 20 | 0 |
| 9 | LVL | * | /INOWITS/WF_LEVEL | CHAR | 20 | 0 |
| 10 | ROLE | * | /INOWITS/WF_ROLE_NAME | CHAR | 2 | 0 |
| 11 | AGENT |  | /INOWITS/WF_AGENT | CHAR | 12 | 0 |
| 12 | NAME |  | /INOWITS/WF_USER_NAME | CHAR | 70 | 0 |
| 13 | IS_APPR |  | /INOWITS/WF_IS_APPR | CHAR | 1 | 0 |
| 14 | LEVEL_TEXT |  | /INOWITS/LEVEL_TEXT | CHAR | 3 | 0 |
| 15 | MAIL_ID |  | /INOWITS/WF_MAIL_ID | CHAR | 250 | 0 |
| 16 | END_DATE |  | /INOWITS/WF_END_DATE | DATS | 8 | 0 |
| 17 | ACTIVE |  | /INOWITS/WF_ACTIVE | CHAR | 1 | 0 |
| 18 | CREATED_ON |  | /INOWITS/CREATED_ON | DATS | 8 | 0 |
| 19 | CREATED_BY |  | /INOWITS/CREATED_BY | CHAR | 12 | 0 |
| 20 | CHANGED_ON |  | /INOWITS/CHANGED_ON | DATS | 8 | 0 |
| 21 | CHANGED_BY |  | /INOWITS/CHANGED_BY | CHAR | 12 | 0 |
| 22 | USER_F |  | /INOWITS/MDM_USER_F_DE | CHAR | 20 | 0 |
| 23 | DEPT |  | /INOWITS/DEPT_DE | CHAR | 30 | 0 |

#### `/INOWITS/F_MAIL` — Mail Notifications Final Completeion (6 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | APP_ID | * | /INOWITS/WF_APP_ID | CHAR | 6 | 0 |
| 3 | GEN_TYPE | * | /INOWITS/WF_GEN_TYPE | CHAR | 15 | 0 |
| 4 | GEN_FIELD | * | /INOWITS/WF_GEN_FIELD | CHAR | 10 | 0 |
| 5 | GEN_FIELD2 | * | /INOWITS/WF_GEN_FIELD2 | CHAR | 20 | 0 |
| 6 | MAIL | * | AD_SMTPADR | CHAR | 241 | 0 |

#### `/INOWITS/MDM_KEY` — MDM : Key Value Table (7 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | APP_ID | * | /INOWITS/MDM_APP_ID | CHAR | 6 | 0 |
| 3 | FIELD | * | FIELDNAME | CHAR | 30 | 0 |
| 4 | GEN_TYPE | * | /INOWITS/WF_GEN_TYPE | CHAR | 15 | 0 |
| 5 | GEN_FIELD | * | /INOWITS/WF_GEN_FIELD | CHAR | 10 | 0 |
| 6 | GEN_FIELD2 | * | /INOWITS/WF_GEN_FIELD2 | CHAR | 20 | 0 |
| 7 | KEY_VALUE |  | CHAR40 | CHAR | 40 | 0 |

#### `/INOWITS/PNT_MAT` — Plant and Material Maintainance for -ve quantity allow (6 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | WERKS | * | WERKS_D | CHAR | 4 | 0 |
| 3 | MATNR | * | MATNR | CHAR | 18 | 0 |
| 4 | LGORT | * | LGORT_D | CHAR | 4 | 0 |
| 5 | MENGE |  | KMPMG | QUAN | 13 | 3 |
| 6 | MEINS |  | MEINS | UNIT | 3 | 0 |

#### `/INOWITS/PLNT_SL` — Plant and Storage location maintenance table (5 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | WERKS | * | WERKS_D | CHAR | 4 | 0 |
| 3 | LGORT | * | LGORT_D | CHAR | 4 | 0 |
| 4 | BESKZ | * | BESKZ | CHAR | 1 | 0 |
| 5 | SOBSL | * | SOBSL | CHAR | 2 | 0 |

#### `/INOWITS/UOM_QTY` — Table for Unit of Measurement and Maximum Quantity Allowed (3 fields)

| # | Field | Key | Data element | Type | Len | Dec |
|---|---|---|---|---|---|---|
| 1 | MANDT | * | MANDT | CLNT | 3 | 0 |
| 2 | MEINS | * | MEINS | UNIT | 3 | 0 |
| 3 | MENGE |  | KMPMG | QUAN | 13 | 3 |



---

## 6. Register of defects and oddities found in the Web Dynpro, with the decision needed

The brief for the rebuild is "all functionality must work the same". Many Web Dynpro behaviours are bugs. For each one you must **either copy it or fix it on purpose**, and the business owner has to say which. The recommendation column is the safe default; **nothing marked "needs decision" should be built until the owner has answered** (list in 3.11 of Part 3).

| # | Defect / oddity (where documented) | Impact | Recommendation |
|---|---|---|---|
| 1 | The creation approver screen (`V_APPROVER` line 2095) calls `bapi_update_mlb`, which reads `get_final` into `ev_final` but never tests it before `CAD_CREATE_BOM_WITH_SUB_ITEMS` (CC 5264-6058; the single-level method `bapi_update` does test it, CC 4907, as do the change and plant methods) (D.9 #1; re-verified in the source on 08.12.2026) | If a creation workflow has more than one approver level, the BOM is posted at the first approver instead of the last. With one approver level (the usual configuration) there is no visible effect | needs decision; copy for parity, check how many approver levels the BC routing rows define |
| 2 | After posting, the BOM number is read with `SELECT SINGLE stlnr FROM mast WHERE matnr` (no plant / usage / alternative) (A §6, D.9 #2) | Wrong BOM number for materials with several BOMs; long texts on the wrong BOM | fix (read by matnr+werks+stlan+stlal) — result identical for single-BOM materials |
| 3 | Every item long text is saved on the item with the highest STPOZ (A, D.9 #3) | Texts of other items lost | fix (per item) — needs decision because visible output changes |
| 4 | Change: delete-all is **committed** before `CAD_CHANGE_BOM_WITH_SUB_ITEMS`; on failure the BOM is left empty (D.9 #4) | Data loss in SAP | fix (capture items first, restore on failure) — strongly recommended |
| 5 | Change approver tests success with `gv_bom`, so a non-final approval shows an error popup (D.9 #5) | Cosmetic | fix |
| 6 | Direct `UPDATE stzu/stko/stpo SET ltxsp = 'EN'` on SAP tables (A, D.4) | Bypasses standard; language fixed to EN | copy the *result* (LTXSP='EN'), do it with the same statement unless Basis objects |
| 7 | Sub-item positions drift when the grid has empty rows; change supports sub-items for the first 3 items only (A) | Wrong sub-items | fix |
| 8 | `update` writes the item category into `STLNR` (A, line 16793); reviewer staging uses `stlnr=POSTP`, `stlkn=POSNR` (D.9 #10) | **Both UIs must read/write this exact shape** (see D.10 #9) | copy exactly while both UIs run; fix only after the Web Dynpro is retired |
| 9 | Document-type check is inverted; artwork check reads offset +6 vs query +5 (A, C) | Wrong validation results | needs decision |
| 10 | Multi-level create: heads already created are not rolled back on a later failure; cleanup only when the user presses OK (`del_created_bom`) (A, D.10 #8) | Orphan BOMs | fix: run the same cleanup automatically |
| 11 | `val_change_bapi` calls real `CSAP_MAT_BOM_MAINTAIN` as a check without rollback (A §5.40) | A later commit may save an unapproved change | fix: use a true check or rollback |
| 12 | Duplicate BOMs are never rejected; only variant BOM (`STZU-VARST='X'`) or `/INOWITS/MDM_KEY` max blocks (C) | Many alternatives | copy |
| 13 | Draft save creates a **new** TRANSID every time and writes status `' '` instead of `'00'`; mail goes to a hard-coded address (C) | Duplicate drafts; wrong status text | needs decision (the new app should write `00` and update the same draft) |
| 14 | Search: query is upper-cased (breaks lower-case BOM texts); `%` rejected, only `*` is a wildcard; some branches ignore the description filter; stale description carry-over (B.17) | Wrong/missing hits | fix, keep `*` |
| 15 | Search/change load leaves out price, operation scrap, sizes 1-3; sets every valid-to to 99991231; sub-items read but never shown (B) | Information loss on change | copy, then agree an improvement |
| 16 | CRUD classes build SQL from field values (injection) and match with LIKE prefix (A §8, D.9 #11) | Security | do **not** port; use parameterised OpenSQL |
| 17 | `MB_STPO` is keyed only by `TRANSID + SL_NO`, so every save deletes and rewrites the item rows (A) | Concurrency | copy (shape compatibility) |
| 18 | Number range `/INOWITS/N` has no interval on EDS client 900; `STLKN` is just the item number (A) | None on EDS; check NWP/EPR | copy the behaviour; check production interval |
| 19 | `/INOWITS/M_TRANSID_GENERATE` = `MAX+1`, no lock, `WAIT UP TO 1 SECONDS` twice, `INSERT` unchecked (D.10 #1) | **Collisions when two UIs create at once** | call the same FM and verify; see rule R1 in the go-live plan |
| 20 | Mass change: `/INOWITS/MASS_CNG->create_data` gives sub-transaction IDs base+1, +2 … and **deletes** staging rows under those IDs (D.10 #2) | Can wipe another request's staging | reserve the range under an enqueue before use |
| 21 | Item entry: single-level grid forces item category `L`; co-products always rejected; recursion check only "component = header" outside multi-level; duplicate components allowed; detail-field check errors do not block submit (E) | Behaviour to preserve | copy |
| 22 | Upload splits on `,` while the template is tab-separated; multi-level cannot really be uploaded (E) | Feature not working today | do not port until decided |
| 23 | Where-used, variant, create-alternative, create-with-reference, BOM duplicate check, BOM compare, BOM browser: **coded but unreachable** in the Web Dynpro; BOM compare / CSMB / CS80 / CS40 are links to standard transactions in SAP GUI for HTML on the vendor's server (B) | Not part of today's functionality | do not port; decide whether the business wants them |
| 24 | CS01 simulation (`/INOWITS/BOM_BDC`, F §1): checks only `IDNRK`, `MENGE`, `MEINS`, `POSTP`, `SORTF`; returns only `E` messages; the `SUBRC` export is inverted (4 = no errors); and it ends with `ROLLBACK WORK`, which also **rolls back the caller's uncommitted changes** | A validation that passes may still fail at posting; running it after staging writes would undo them | copy the checks; **run it first, before any write** (rule R13) |
| 25 | Mass change posting (`/INOWITS/MDM_MB_MASS_CHG`, F §2) runs at approver level L2 without `get_final`; BOMs that succeeded stay posted when another fails and the workflow is then not completed; staging fills non-edited item fields from the BOM's first item; a non-stable sort can drop the edited row; valid-from depends on the user's date format | Partial mass change; wrong values | needs decision; at minimum report per-BOM results |
| 26 | Approver level for BC FERT usage 1 has no valid agent on EDS; `start` only checks that `WF_DEF` has an `A` level (F §3.8) | A request can start and then wait for nobody | configuration fix before testing |

---

## 7. Decisions and facts to confirm before the build starts (summary; full list in Part 3 §3.11)

1. Sign-off on the defect register above (column "needs decision").
2. **Workflow configuration on EDS.** `WF_KEY` / `WF_DEF` / `WF_ROLE` rows exist for BC, BX, BP and MBX (listed in chapter F §3.8); `F_MAIL`, `WF_R_H` and `WF_LVL` are empty for the BOM apps, and `/INOWITS/MDM_KEY` has no row (no alternative limit). **The approver level for BC, material type FERT, usage 1, no EXTWG has no valid agent today** (one role row is inactive, the other expired on 31.07.2025), so a BC test on EDS would start but its approver step would have no agent. The routing rows needed for the test requests must be fixed or added before the parity tests.
3. Which SAP system the new BOM service must run on (material service: DEV on NGD, PRD on NWP) and whether the Web Dynpro objects exist there with the same release.
4. **Scope of mass BOM creation (`MBC`, `/INOWITS/MDM_BOM_CREATE`)** and of *Multi-Level BOM* (`/INOWITS/MLB_INITIAL`): both are buttons of the search list but live outside this component. Say whether they are in the first release.
5. The signed-in user must be the SAP user (workflow completion runs as `SY-UNAME`): reuse the hub identity channel the material service uses.

---

## Source files (kept with this document)

The downloaded sources that the line numbers refer to are in `embedded-apps/mm-mdm/docs/bom-source/`: `mb_creation_proc/` (every view, window and the component controller of `/INOWITS/MB_CREATION_PROC`, one file per controller), `mb_create_ui/` (same for `/INOWITS/MB_CREATE_UI`), `abap/` (CRUD classes, `/INOWITS/MB_BDC_CREATE`), `shared_fm/` (`/INOWITS/CL_WF`, `/INOWITS/MASS_CNG`, `M_TRANSID_GENERATE/UPDATE`, `P_ALERT`, `BOM_BDC`, `MDM_MB_MASS_CHG`, `MDM_MB_MASS_CREATE`, `BOM_CHANGE_LOG`), `ddic/` (the `/INOWITS/MB_*_ST` structure sources). They are an ADT download of EDS as on 08.12.2026 and are read-only references, not code to deploy.


---

# PART 2 — AS-IS DOCUMENTATION (what the Web Dynpro does today)

Chapters A to F were written by reading the real sources on EDS (62 + 45 views and windows, the component controllers, the CRUD classes, the shared function modules and `/INOWITS/CL_WF`). Each cites file and line (`CC nnnn` = `COMPONENTCONTROLLER.abap` of `/INOWITS/MB_CREATION_PROC`; `cu/src` = the embedded `/INOWITS/MB_CREATE_UI`; the sources are in `docs/bom-source/`). Message texts are quoted exactly and must be reproduced exactly.

Reading notes:
* Where two chapters disagree, **the later chapter and Part 1 win**. Known correction: chapter A §4 describes routing keys loosely; chapter F §3 is exact (BC, BX and BP route on material type / usage / external material group; only MBX routes on plant and usage).
* Posting-method findings of chapters A and D were re-checked against the source for the most important claim (which method posts, and whether `get_final` gates it; see defect #1 in Part 1 §6). Everything else is as read by the analyst; when a rule is critical to your method, open the cited lines and confirm before you port it.
* File names such as `ext/_INOWITS_CL_WF.abap` (chapter D) are the analyst's working copies; the same sources are in `docs/bom-source/shared_fm/` (`cl_wf.abap`, `mass_cng.abap`) and `docs/bom-source/abap/` (CRUD classes).
* "Do not port" lists in each chapter (dead code, unreachable screens) are authoritative for scope.


# A. Component controller of /INOWITS/MB_CREATION_PROC (ZMDM_BOM "BOM Master")

Source analysed: `wd/src/COMPONENTCONTROLLER.abap` (19,065 lines), `wd/xml/COMPONENTCONTROLLER.xml`, and the CRUD classes and function module in `abap/`. All line numbers below refer to `wd/src/COMPONENTCONTROLLER.abap` unless another file is named. DDIC facts (table fields, domain values, message texts) were read live from EDS client 900 (DD03L, DD07T, T100, TFDIR, TNRO, NRIV, /INOWITS/M_TRANS) with read-only SQL.

How the file is laid out:

| Lines | Content |
|---|---|
| 9-1503 | Generated interface `IG_COMPONENTCONTROLLER` (context element types) |
| 1513-2113 | Generated `IF_COMPONENTCONTROLLER` |
| 2120-2382 | Class definition with every method signature |
| 2415-19063 | User-written method bodies (this document) |

Important for the rebuild: the controller does **not** start the workflow for normal BOM create and BOM change. Those `/INOWITS/CL_WF=>start` calls live in the views:

| View | Line | App id |
|---|---|---|
| V_INITIATOR | 2578, 2630 | BC |
| V_INITI_RESUB | 3570 | BC |
| V_CHG_INITIATOR | 2267, 2310 | BX |
| V_DISPLAY | 1496, 1571 | resubmit |

The controller only starts the workflow itself for Plant assignment (BP) and Mass change (MBX).

---

## 1. Business processes and the methods behind them

| Process | WF app id | Initiator writes staging | Reviewer | Approver posts to SAP |
|---|---|---|---|---|
| BOM create | `BC` | `submit` (15312) / `resubmit` (13184) | `update` (16612), iv_process='CREATION' | `bapi_update` (4507). Multi-level variant: `bapi_update_mlb` (5264) |
| BOM change | `BX` | `submit_chg` (15739) / `resubmit_chg` (13616) | `change_update` (7197). `update` with iv_process='CHANGE' is also wired from V_CHG_REVIEWER | `bapi_chg_update` (2968) |
| Plant assignment (extend an existing BOM to another plant) | `BP` | `plnt_submit` (12130) | `plnt_update` (12645) | `plnt_bapi_update` (11588) |
| Mass change | `MBX` | `submit_mass_chg` (16182) | `approve_mass_chg` (2468) | `approve_mass_chg` / class `/INOWITS/MASS_CNG=>stnd_update` |

### 1.1 Who calls what (from view sources)

| Method | Called from |
|---|---|
| submit | V_INITIATOR, V_CPY_INITIATOR |
| submit_chg | V_CHG_INITIATOR |
| update | V_REVIEWER, V_INITI_RESUB, V_CHG_REVIEWER, V_APPROVER, V_CHG_APPROVER |
| bapi_update | V_APPROVER, V_CHG_APPROVER |
| bapi_update_mlb | V_APPROVER |
| bapi_chg_update | V_CHG_APPROVER |
| change_update | V_CHG_REVIEWER |
| plnt_submit | V_PLANT_SELECT(_2) |
| plnt_update | V_PLANT_REVIEWER, V_PLANT_APPROVER |
| plnt_bapi_update | V_PLANT_APPROVER |
| resubmit, resubmit_chg | V_DISPLAY |
| simulate, emami_validation | V_INITIATOR |
| validation | V_MAIN, V_PLANT_MAIN, V_MASS_CHG, V_KEYDATA_MASS_CHG |
| validation_mbx and the mass-change methods | V_MASS_CHG |
| val_change_bapi | V_CHG_INITIATOR |
| varient_bom_validation, GET_VAR_BOM_DETAILS | V_MAIN |
| header_validation | V_SEARCH |
| get_plant | V_MAIN, V_SEARCH |

The interface methods are called from outside by the dashboard / UWL launcher: `bom_gp_init`, `change_bom`, `get_appid`, `get_data_db`, `get_data_mbx`, `get_review_data`, `get_transaction`.

### 1.2 Dead code (do not port)

| Method | Lines | Why dead |
|---|---|---|
| BAPI_OLD | 3830-4505 | No caller |
| BAPI_UPDATE_TEMP | 6060-6726 | No caller; identical to BAPI_OLD |
| plant_get_data | 11375-11586 | No caller |
| plnt_validation | 12976-13043 | No caller |
| RE_ARRANGE_ITEM | 14028 | No caller |
| set_mass_table | 14998-15122 | No caller |
| SEND_MAIL | 14789 | Empty body |
| sort_item | 15308 | Empty body |
| SET_STPO_FROM_MLB | 15124 | Body fully commented out |

---

## 2. Context (wd/xml/COMPONENTCONTROLLER.xml)

All nodes are direct children of CONTEXT.

Cardinality and selection codes: 00 = 0..1, 01 = 1..1, 02 = 0..n, 03 = 1..n.

"Mapped" means the node is mapped from used component `/INOWITS/MB_CREATE_UI` (INTERFACECONTROLLER). That component owns the item-grid UI.

| Node | Card / Sel | Mapped | Attributes / dictionary type | Role |
|---|---|---|---|---|
| SEARCH_INP | 01/00 | | search fields | Search screen input |
| SEARCH_OUT | 02/02 | | matnr, werks, stlan... | Search results; validated by header_validation |
| MAST | 03/00 | yes | /INOWITS/MB_MAST fields | BOM-material link (header key) |
| TEXT | 01 | | MAKTX, WTEXT, ANTXT, TETYP_T, EWBEZ | Display texts |
| ROADMAP | | | | UI roadmap step |
| TRANSACTION | | | TRANS_ID | Current transid |
| STPU | 02 | yes | /INOWITS/MB_STPU + READ_ITEM | Sub-items |
| STPO_IN | 01 | yes | /INOWITS/MB_STPO + SL_NO | Item detail popin |
| STKO | 03/01 | yes | /INOWITS/MB_STKO fields + BOM_LTEXT, BOM_ALTEXT, AUSKZ | BOM header |
| BOMTEXT | | | BOM_TEXT, ALTER_TEXT | Header long text and alternative text |
| ITEM_TEXT | | yes | ITEM | Item long text |
| STPO | 03/01 | yes | MB_STPO fields + TABLE_POPIN, FLAG, UPOSZ, UPMNG, EBORT, UPTXT, ITEM, ITEM_TEXT, AUSKZ, READ_QTY, ITEM_READ, ICON, TOOLTIP, OLD_MATNR | Item grid |
| STPOV_ALV | 02 | | | Item ALV |
| DRAD | 02 | yes | /INOWITS/MB_DRAD | Document links |
| PLANT_VIEW, MAT, STS_FLG | | | | UI helpers |
| ASSI_PLANT | | | WERKS, WTEXT | Target plant for plant assignment |
| PLT_STKO | | | | |
| CURR_ASSI | 02 | | AUSKZ, STLAL, MATNR, WERKS, LOSVN, LOSBS, CSLTY | Existing BOMs offered for plant assignment |
| CURR_BOM, BOM_BROWSE, BROWSE_STR | | | | Browse existing BOM |
| BOM_GP_MAST, BOM_GP_STPO, BOM_GP_STKO | | | | Group BOM (bom_gp_init) |
| VISIBLE | | | TIMER, VISI_COM_TC, VISI_COM_UWL | Comment panel visibility |
| MB_TRANSID | | | | |
| STKO_PRE | | | | |
| MESSAGE | | | MSGTY (string) | Final message text shown after an action |
| PLANT_ITEM_VISIBLE, SEARCH_DB | | | | |
| MODE | | | CHANGE, DISPLAY | Edit / display |
| DRAFT | | | LV_DRAFT | X when the transaction is a draft |
| BOM_ITEMS | | yes | /INOWITS/MLB_ALL | Multi-level BOM rows |
| VAR_VISI, VAR_MATNR | | | VAR_MATNR-MATNR | Copy-from variant BOM |
| STPO_ROW_SLE, DUPLICATE, APP_ID | | yes | | |
| HDR, TABSTRIP1, TABSTRIP2, BIND_STRIP, FILTER, TEXT_MASS, MASS_CHG_DESC, TEXT_MASS_CHG, VIS_MASS_CHG | | | TABSTRIP1-TABLES = staging table suffix (STPO/STKO/MAST) | Mass change UI |
| KEY_DATA | | | MTART, WERKS, STLAN | Mass change key (plant, usage) |
| ASSIGNED_PLANT, VIEW_READ_ONLY, VISIBLE_MATNR | | yes | | |
| PLANTS | 02 | | WERKS, WTEXT, FLAG | Plants for change; FLAG = deactivate BOM in this plant |

Two nodes are created at runtime and are not in the XML: `MASS_ITEM` and `MASS_HEAD` (create_dyn_node_alv 7655, create_dyn_node_haeder 8128).

### Controller attributes

| Attribute | Type | Meaning |
|---|---|---|
| gv_trans | /INOWITS/TRANSID | Current transid (NUMC 10) |
| lv_transid | | Transid for resubmit |
| gv_workitem_id | SWW_WIID | Work item being processed |
| gv_wid | | Mass change work item |
| gv_level, gv_c_level | char3 | 'I' initiator, 'R' reviewer, 'A' approver |
| gv_appid | | App id read from the WF container |
| gv_return | | Error text from CAD FM |
| gv_bom | | STLNR after posting |
| gv_werks | | Plant derived from user (get_plant) |
| gv_matnr1, gv_werks1 | | URL parameters |
| gt_receivers | | Mail receivers returned by WF |
| gv_init_mail | | Initiator mail |
| gt_succ | /INOWITS/MB_HEAD_TT | Multi-level result per head_id (POTX1 = 'S'/'F') |
| gt_mmx | | Mass change field layout |
| gt_mbx_del | | Mass change deleted/inserted rows (VBKZ 'I'/'D') |
| tabname, tabstrip | | Mass change table |
| gt_stpo_var | | Variant BOM items |
| gv_m_attach, gv_m_comm | | Attachment and comment component references |

---

## 3. Staging tables (EDS DD03L, full field lists; * = key)

These are the "Z" tables a rebuild must create. Every row is keyed by `TRANSID` (NUMC 10).

| Table | Fields |
|---|---|
| /INOWITS/MB_MAST | MANDT*, TRANSID*, MATNR*, WERKS*, STLAN*, STLNR*, STLAL*, LOSVN, LOSBS, ANDAT, ANNAM, AEDAT, AENAM, CSLTY, TETYP, EXSTL, LOSME, EXTWG |
| /INOWITS/MB_STKO | MANDT*, TRANSID*, STLTY*, STLNR*, STLAL*, STKOZ*, DATUV, TECHV, AENNR, LKENZ, LOEKZ, VGKZL, ANDAT, ANNAM, AEDAT, AENAM, BMEIN, BMENG, CADKZ, LABOR, LTXSP, STKTX, STLST, WRKAN, DVDAT, DVNAM, AEHLP, ALEKZ, GUIDX, STLBE, GROES, ZTEXT, LOSVN, LOSBS, LOSME, BOM_LTEXT (STRING), BOM_ALTEXT (STRING), AUSKZ |
| /INOWITS/MB_STPO | MANDT*, TRANSID*, **SL_NO*** (INT4), then every standard STPO field (STLTY, STLNR, STLKN, STPOZ, DATUV ... IDNRK, PSWRK, POSTP, POSNR, SORTF, MEINS, MENGE, FMENG, AUSCH, AVOAU, ... LGORT, ... ITSOB, RFPNT, GUIDX, CUFACTOR, ...), plus DATUB, DUMPS, IDENT, KTEXT, LTXPO, OBTSP, OBKTX, ROKME, ROAME, STLKZ, KZAUS, SCHKZ, **ITEM_TEXT** (STRING), AUSKZ, **ITEM** (POSNR NUMC 6) |
| /INOWITS/MB_STPU | MANDT*, TRANSID*, STLTY*, STLNR*, STLKN*, STPOZ*, UPOSZ*, UPMNG, EBORT, UPTXT, ITEM (NUMC 6), SITEM (CS_ITMID CHAR 8) |
| /INOWITS/MB_DRAD | MANDT*, TRANSID*, DOKAR*, DOKNR*, DOKVR*, DOKTL*, DOKOB*, OBZAE*, OBJKY*, VRKSTAT, VRKSTAT1, VOBJ, VKEY, VDIR, VIEWFLAG, DELFLAG, LONGTEXT_ID, CAD_POS, CM_FIXED |
| /INOWITS/MB_HEAD | MANDT*, TRANSID*, HEAD_ID* (MATNR), IDNRK*, POSNR*, POTX1*, POSTP*. Multi-level BOM buffer: one row per component of each sub-assembly |
| /INOWITS/BOM_PNT | MANDT*, TRANSID*, WERKS*, WTEXT, FLAG. Plants for BOM change; FLAG = set BOM status 02 (inactive) in that plant |
| /INOWITS/MDM_MMX | MANDT*, APP_ID*, TRANSID*, SNO*, FIELDNAME, ROLLNAME, TAB_NAME, ZTAB_NAME. Mass change column layout |

Notes on these tables:

- **MB_STPO is keyed only by TRANSID + SL_NO.** This is why every save does `DELETE FROM /inowits/mb_stpo WHERE transid = ...` and then rewrites the rows with a running SL_NO counter.
  - update 16777
  - bapi_update 4695
  - change_update 7336
  - submit_chg 15903
- Other structures: `/INOWITS/MB_*_ST` are the CRUD input structures; they have the same fields as the tables. `/INOWITS/MB_STPU_TT` and `/INOWITS/MB_HEAD_TT` are table types.

### 3.1 Transaction header /INOWITS/M_TRANS (owned by the WF framework)

Fields: MANDT, TRANSID, APP_ID, STATUS, USER_ID, START_DATE, START_TIME, END_DATE, END_TIME, GEN_TYPE, GEN_FIELD, GEN_FIELD2, GEN_FIELD3, OBJ_VALUE, DUPLICATE, TOP_WI_ID.

`STATUS` uses domain `/INOWITS/TRNAS_STATUS`:

| Value | Meaning |
|---|---|
| 00 | Saved as draft |
| 01 | Requested |
| 02 | Inprogress |
| 03 | Completed |
| 04 | Sendback |
| 05 | Reject |

Live EDS row counts give an idea of usage: BC 167, BX 76, BP 57, MBX 4.

The draft test used in get_data_db is: STATUS initial AND TOP_WI_ID = 0.

---

## 4. Workflow framework contract (/INOWITS/CL_WF)

Static methods used, with parameters exactly as called:

| Call | Importing | Exporting | Used at |
|---|---|---|---|
| `start` | iv_app_id, iv_gen_type, iv_gen_field, iv_gen_field2, iv_trans_id, iv_workitem_text, iv_simulate | et_message (msg_type, line), ev_is_next_lvl, ev_workitem_id, ev_initiator_mail_id, et_mail_id | 12307 / 12597 (BP), 16431 / 16454 (MBX), and the views |
| `complete` | iv_workitem_id, iv_workitem_text | et_message, ev_is_next_lvl, ev_initiator_mail_id, et_mail_id | Reviewer and approver SUBMIT |
| `sendback` | iv_workitem_id, iv_workitem_text | same as complete | SENDBACK |
| `reject` | iv_workitem_id | et_message, et_mail_id, ev_initiator_mail_id | REJECT |
| `get_final` | iv_workitem_id | ev_is_final ('X' = this approver is the last level, so post to SAP) | 3068, 4659, 5430 |
| `read` | iv_workitem_id | et_container (ELEMENT/VALUE: GEN_FIELD, GEN_TYPE, GEN_FIELD2, APP_ID), et_message | 9192 |

How `start` is used:

- It is always called twice. The first call has `iv_simulate = 'X'`, which only checks that an agent is found for (app_id, gen_type, gen_field). The second call is the real start.
- If the first call returns a message with `msg_type = 'E'`, the message text is shown and processing stops.
- Routing keys:

  | App | gen_type | gen_field | gen_field2 |
  |---|---|---|---|
  | BP | MARA-MTART of the header material | STLAN | MAST-EXTWG (added 20.09.2025) |
  | MBX | KEY_DATA-WERKS | KEY_DATA-STLAN | |
  | BC / BX (views) | plant | usage | |

Transaction ids:

- Created by `CALL FUNCTION '/INOWITS/M_TRANSID_GENERATE' EXPORTING iv_app_id = <app> iv_draft = lv_draft IMPORTING ev_trans_id = gv_trans`.
  - submit 15349: 'BC'
  - submit_chg 15776: 'BX'
  - plnt_submit 12324: 'BP'
- The function lives in function group /INOWITS/M_TRANS.
- Mass change gets its transid from `/INOWITS/MASS_CNG=>create_data`.

Item node numbers (STLKN):

- Created with `NUMBER_GET_NEXT nr_range_nr = '01' object = '/INOWITS/N'`. The number goes into `STLKN` when STLKN is initial.
  - bapi_chg_update 3189
  - bapi_update 4735
  - change_update 7365
  - resubmit 13355
  - resubmit_chg 13777
  - submit_chg 15932, where it is called unconditionally
- **Finding on EDS:** TNRO has object `/INOWITS/N`, but **NRIV has no interval for it** in client 900. NUMBER_GET_NEXT therefore returns `interval_not_found`, which is caught by `OTHERS`, and STLKN stays initial. A rebuild should use STLKN = item sequence, or create the interval.
- `submit` (15312) and `update` (16794) do not use the number range at all. They set `stlkn = posnr`.

---

## 5. Method reference (user-written methods, in file order)

Conventions used in this section:

- "Valid item row" means `idnrk IS NOT INITIAL OR doknr IS NOT INITIAL OR postp = 'T' OR postp = 'K'`.
- "CRUD x->update" means `MODIFY /INOWITS/MB_x`; "->create" means `INSERT` (section 8).

### 5.1 WDDOINIT (2415-2461)

1. Reads the URL parameters MATNR, WERKS, STLAN and STLAL.
2. Writes them into the MAST element and into `gv_matnr1` / `gv_werks1`.
3. Initialises the component usages.

### 5.2 approve_mass_chg (2468-2789): reviewer or approver of a mass change

1. Reads MASS_ITEM.
2. Calls `/INOWITS/MASS_CNG=>create_data(iv_app_typ 'MBX', it_tab_det, iv_tabname, lv_trans, it_stpo_del = gt_mbx_del)`.
3. `MODIFY /inowits/mdm_mmx FROM TABLE lt_mmx` (2678).
4. When final: `stnd_update(iv_transid, iv_app_typ) -> et_return, et_mass_no`, which posts to SAP.
5. `cl_wf=>complete` (2734) with the text "Mass BOM Change Req. from <user> Plant <werks> has reviewed with ref. to trans ID <id> is waiting for approval".
6. Then `create_comm`, `attach`, and `appr_mail`.

### 5.3 appr_mail (2791-2934)

1. Finds the WF creator: SWWWIHEAD `wi_creator` WHERE `top_wi_id` and `wi_type = 'F'`.
2. Gets that user's mail via USR21 -> ADR6.
3. Calls `send_appr_mail`.

### 5.4 attach (2936-2966) / init_attach (10638) / init_obj (10662) / create_comm (7633) / read_comment (13045)

Thin wrappers over the used components ATTACHMENT (/INOWITS/P_UPLOAD_ATTACH) and COMMENT_OBJECT (/INOWITS/P_COMMENTS_OBJ):

- App name is 'BOM', or 'MBC' for comments in get_data_db.
- Object key is the transid without leading zeros.

### 5.5 bapi_chg_update (2968-3828): BOM change approver, posts to SAP

Parameters: `iv_status` (SUBMIT / SENDBACK / REJECT). Outputs: ev_subject, ev_msg, ev_init_mail, et_mail_id, ev_final.

Steps:

1. `cl_wf=>get_final` (3068) -> ev_final.
2. Staging refresh:
   - mast->update, stko->update
   - `DELETE FROM /inowits/mb_stpo WHERE transid`
   - For each valid STPO row: ALPHA_INPUT on IDNRK; STLKN from NUMBER_GET_NEXT (3189) if initial; SL_NO counter; stpo->update.
3. Existing sub-items: `CAD_DISPLAY_BOM_WITH_SUB_ITEMS` (3126) reads the current SAP BOM, and its sub-items are appended to `lt_sub_item`.
4. Item mapping is the same as bapi_update (section 6.2). Sub-item POSID mapping: STPU-ITEM '10' -> '0001', '20' -> '0002', '30' -> '0003', each passed through CONVERSION_EXIT_NUMCV_INPUT. This only works for the first three items: a hard limit.
5. On SUBMIT and ev_final = 'X':

   a. Header (CAD_BICSK):

   | Field | Value |
   |---|---|
   | matnr, werks, stlan, exstl, stlal | from MAST |
   | losvn, losbs | from STKO (not MAST) |
   | tcode | 'CS02' |
   | datuv | today as DDMMYYYY |
   | ztext, stlbe, aennr, loekz, bmeng, labor, stktx, stlst | from STKO |

   b. If STLNR is known, every existing item is deleted first:
      - `CSAP_MAT_BOM_OPEN` (3442) with material, plant, bom_usage, alternative, and valid_from as 'DD.MM.YYYY'. Returns o_stko STKO_API02 and t_stpo STPO_API02.
      - For each item: `fldelete = 'X'`, then `CSAP_BOM_ITEM_MAINTAIN` (3459).
      - `BAPI_TRANSACTION_COMMIT` (3469), then `CSAP_MAT_BOM_CLOSE` (3473).

   c. `CAD_CHANGE_BOM_WITH_SUB_ITEMS` (3496) with the same TABLES as create, then COMMIT (3513).
   d. If STKO-STLST = '02': `inactive_plants`.
   e. `SELECT SINGLE stlnr FROM mast WHERE matnr AND stlal AND stlan` (3524).
   f. Long texts: same as section 6.4 (3537-3711).
   g. `cl_wf=>complete` (3725/3754).
   h. MESSAGE-MSGTY = "Bill of Material Change Request has been Approved successfully.Reference transcation ID is <trans>".
   i. ev_subject = "Bill of Material(BOM) Change request has been Approved. Transaction id- <trans>".

6. SENDBACK: `cl_wf=>sendback` (3782). REJECT: `cl_wf=>reject` (3805). Texts follow the pattern in section 7.

### 5.6 bapi_update (4507-5262): BOM create approver, posts to SAP

Parameters: `iv_status`. Outputs: ev_final, ev_subject, ev_msg, ev_init_mail, et_mail_id.

Steps:

1. `cl_wf=>get_final` (4659).
2. STPU is taken from `CREATE_UI->stpu( )` (4655).
3. mast->update (4678), stko->update (4689), `DELETE FROM /inowits/mb_stpo WHERE transid` (4695).
4. For each STPO row:
   - ALPHA_INPUT on IDNRK (4702).
   - `lv_sub_item = sy-tabix` (4712), i.e. the row index in the STPO node.
   - For valid rows:
     - Read STPO_IN.
     - MOVE-CORRESPONDING into the staging structure; set transid.
     - If STLKN is initial: NUMBER_GET_NEXT (4735) and write it back to the context (4759).
     - SL_NO counter; stpo->update (4771).
     - Build the CAD_BOM_ITEM (4777-4823, see section 6.2).
     - Append ITEM_TEXT as one TLINE (tdformat '/') to lt_tline3 (4827).
   - If `upskz = 'X'`: for each STPU WHERE `item = stpo-item` with UPMNG set:
     - stpu->update (4848)
     - MOVE-CORRESPONDING into CSSUBITEM
     - `posid = lv_sub_item` (4888)
5. On SUBMIT and final:
   - Header (4909-4953), see section 6.1.
   - `CAD_CREATE_BOM_WITH_SUB_ITEMS` (4957), then `BAPI_TRANSACTION_COMMIT wait 'X'` (4969).
   - If e_return = 0:
     - `SELECT SINGLE stlnr FROM mast WHERE matnr = header-matnr` (4975). The plant and usage are not used in this lookup, which is a bug.
     - Long texts (4984-5117).
     - `cl_wf=>complete` (5129). WI text: "BOM Creation Request for Material <mat> ,Plant <werks> and Usage <stlan> with reference to transcation ID <trans> is pending for Approval".
     - MSGTY "Bill of Material Creation Request has been Approved successfully.Reference Transaction ID is <trans>".
     - ev_subject "Bill of Material(Transid-) <trans>".
     - ev_msg "Bill of Material(BOM) Creation request has been Approved. Transaction id- <trans>".
   - Else `gv_return = e_message`, which the view shows as an error. The work item is not completed.
6. On SUBMIT and not final:
   - `complete` (5165).
   - MSGTY "Bill of Material Creation Request with reference to Transcation ID <trans> has been raised succesfully."
7. SENDBACK (5220):
   - MSGTY "BOM Creation Request for Material with reference to transcation ID <trans> has been Sentback".
   - ev_msg "...Sentback from approver...".
8. REJECT (5238):
   - "...has been Rejected successfully."
   - ev_msg "...Rejected by Approver...".

### 5.7 bapi_update_mlb (5264-6058): multi-level BOM create approver

1. Buffer: `CREATE_UI->get_mlb_buffer( )`, which returns /INOWITS/MB_HEAD rows. They are sorted by POSNR and duplicates are removed.
2. `LOOP ... AT NEW head_id`: one SAP BOM is built per sub-assembly HEAD_ID. Header fields:

   | Field | Value |
   |---|---|
   | matnr | HEAD_ID |
   | werks, stlan, exstl | from MAST |
   | losvn, losbs | from STKO |
   | datuv | `sy-datum - 60` if stlan = '1', else sy-datum (DDMMYYYY) |
   | stlal | '01', except the top BOM (first head), which uses MAST-STLAL and STKO-STLST |

3. Items are the MB_HEAD rows matched to STPO by POSNR. POTX1 and ROMS1 come from STPO_IN. There is no ST -> PC conversion here.
4. `CAD_CREATE_BOM_WITH_SUB_ITEMS` (5733) per head:
   - On error: gt_succ-POTX1 = 'F', then RETURN. BOMs already created stay created; there is no rollback.
   - On success: 'S', COMMIT (5762), then texts (5775-5908).
5. Finally `cl_wf=>complete` (5939).
   - MSGTY when more than one BOM succeeded: "Multilevel BOM for the material <matnr> has been Approved and created successfully. Reference Transaction ID is <trans>".
   - Otherwise: "Bill of Material Creation for material Request for <matnr> has been Approved successfully...".

### 5.8 bom_gp_init (6728), change_bom (6890), GET_APPID (8587), get_transaction (10114)

Small interface methods. Each one does a single thing:

| Method | What it does |
|---|---|
| bom_gp_init | Fills the BOM_GP_* nodes |
| change_bom | Sets gv_trans and the mode for change |
| GET_APPID | Returns gv_appid |
| get_transaction | Returns gv_trans / sets the TRANSACTION node |

### 5.9 carry_mass_cng (6756), copy_sel_varient (7574), select_deselect (14155), mbx_insert (11166-11373), mbx_delete (11080-11164)

Mass change UI helpers:

- mbx_insert and mbx_delete append to `gt_mbx_del` with VBKZ 'I' or 'D'. This table is later passed to `create_data`.
- copy_sel_varient copies a selection variant.
- select_deselect toggles the SELECT flag in the rows.

### 5.10 change_get_data (6920-7195)

Like get_review_data, but driven by gv_trans. STPU duplicates are removed by UPOSZ.

### 5.11 change_update (7197-7572): BOM change reviewer

1. VISIBLE: VISI_COM_TC = false, VISI_COM_UWL = true.
2. On SUBMIT:
   - mast->update, stko->update
   - `DELETE FROM mb_stpo WHERE transid` (7336)
   - Valid STPO rows get SL_NO and an STLKN from NUMBER_GET_NEXT (7365) if initial, then stpo->update.
   - STPU from CREATE_UI, rows with UPMNG -> stpu->update.
3. Workflow:
   - SUBMIT: `complete` (7465) with "BOM Change Request for Material<mat>,Plant<werks>and Usage<stlan>with reference to transcation ID<trans>". This is CONCATENATE without SEPARATED BY, so the words run together.
   - SENDBACK: `sendback` (7501), "...has Sentback".
   - REJECT: `reject` (7521).
4. Subject: "Bill of Material(transid- <trans> )".
5. ev_msg, one per action:
   - "Bill of Material(BOM) Change request has been raised. Transaction id- <trans>"
   - "...Sentback from Reviewer..."
   - "...Rejected from Reviewer..."
6. `gt_receivers = et_mail_id`.

### 5.12 CREATE_ALERT (7615-7631)

Calls `/INOWITS/P_ALERT`:

- iv_alert_template = lv_template (always '/INOWITS/MDM_MASS')
- iv_subject 'BOM Mass Change'
- TABLES it_reciever_detail = lt_receivers (field RECIEVER = mail) and it_key_value = lt_key_values
- Keys: LV_BODY, LV_BODY1, LV_SUBJECT

### 5.13 create_dyn_node_alv (7655-8126) / create_dyn_node_haeder (8128-8356) / get_node_attribute (9406) / get_node_data_type (9472) / get_node_info (9598) / get_data (8591)

These build the MASS_ITEM and MASS_HEAD nodes at runtime:

- Fields come from `CACS_GET_TABLE_FIELDS` on /INOWITS/MB_<tab> (7817, 8213).
- The field selection is filtered by `/INOWITS/SEL_CHK` / `/INOWITS/SEL_STUC`.
- Types are resolved with `DDIF_FIELDINFO_GET` (9509, 9531).
- get_data returns a data reference to the node's table (lv_lead 'X' = lead selection).

**Rebuild note:** a modern UI needs only the column list stored in /INOWITS/MDM_MMX.

### 5.14 emami_validation (8358-8585): Emami consumer-scheme rules

Only for STLAN = '1'. Data read:

- MARA mtart and zbusiness for the header and all components.
- T001K bukrs of the plant.
- Skipped entirely for bukrs 9000, 9020, 1020 and 1030.
- The rules apply when STKO-ANDAT > '20181219'.

Rules, as T100 messages of class ZEMAMI (texts from EDS):

| Msg | Condition | Text |
|---|---|---|
| E575 | A FERT component, header zbusiness <> '03', plant not DP* | Emami Msg! 'FERT' Material cannot be included in BOM! |
| E572 | More than one WIP when WIP and FRT2 are both present; also export (zbusiness 03) with multiple WIP | Emami Msg! Only 1 'WIP' Material allowed in Consumer Scheme! |
| E573 | More than one FRT2 | Emami Msg! Only 1 'FRT2' Material allowed in Consumer Scheme! |
| E522 | WIP component without ERSKZ 'A' | Emami Msg! Material with 'A' indicator not present in Consumer Scheme! |
| E521 | FRT2 component without ERSKZ 'C' | Emami Msg! Material with 'C' indicator not present in Consumer Scheme! |
| E574 | FRT2 present, no WIP, fewer than 2 FRT2 (not DP plant) | Emami Msg! More than 2 'FRT2' Material allowed in Consumer Scheme! |
| E566 | No FRT2 with ERSKZ 'A' (not DP plant) | Emami Msg! Material with 'A' indicator not in FRT2 Consumer Scheme! |

### 5.15 get_data_db(iv_read, lv_transid) (8673-9121): open a transaction from the dashboard

1. MODE-DISPLAY = 'X'.
2. APP_ID from /INOWITS/M_TRANS. DRAFT-LV_DRAFT = 'X' when STATUS is initial and TOP_WI_ID = 0.
3. Reads MAST, STKO, STPO, STPU and DRAD through the CRUD `read` method with only TRANSID filled. Binds STKO, STPO and MAST.
4. STPU is pre-filled with 10 empty rows: UPOSZ 1..10, ITEM '000010'.
5. TEXT node:
   - MAKT-MAKTX
   - T001W-NAME1
   - T416T-ANTXT (spras 'EN')
6. Comments are initialised with app 'MBC' and object = transid.
7. If `iv_read` is set, attachments and comments are hidden.

### 5.16 get_data_mbx(iv_lvl, iv_transid) (9123-9349): open a mass change

1. TOP_WI_ID from M_TRANS, then `SAP_WAPI_GET_WORKITEM_DETAIL` (9186).
2. `cl_wf=>read` (9192). From the container:
   - KEY_DATA-WERKS = GEN_TYPE
   - KEY_DATA-STLAN = GEN_FIELD
   - gv_appid = APP_ID
3. Reads the layout from MDM_MMX, builds the dynamic table, and calls `/INOWITS/MASS_CNG=>read_data(iv_transid, iv_app_typ, it_mmx) -> et_tab_det, et_stpo_del, es_return`.
4. Creates the MASS_ITEM and MASS_HEAD nodes.

### 5.17 get_mlb_buffer (9351), get_mlb_ztable (9389), save_mlb_ztable (14053-14153)

Multi-level BOM buffer:

- **save_mlb_ztable** takes the buffer from `CREATE_UI->get_mlb_buffer( )`, sets TRANSID = gv_trans, deletes rows with empty IDNRK, then `MODIFY /inowits/mb_head FROM TABLE` (14122).
- **get_mlb_ztable** does `SELECT * FROM /inowits/mb_head WHERE transid` and pushes the rows to CREATE_UI.

### 5.18 get_plant (9639-9664)

Gets the user's plant from HR:

1. `PA0105 WHERE usrid = sy-uname` -> PERNR.
2. `PA0001` -> KOSTL.
3. `gv_werks = kostl(4)`: the first four characters of the cost centre are the plant.

### 5.19 get_review_data (9666-10112): reviewer and approver screens

1. Reads STPO, sorted by POSNR with duplicates removed.
2. STPU is passed to `CREATE_UI->get_stpu`.
3. STKO goes into the node; BOM_LTEXT -> BOMTEXT-BOM_TEXT and BOM_ALTEXT -> BOMTEXT-ALTER_TEXT.
4. MAST: TETYP 'M' -> TEXT-TETYP_T "Multiple BOM".
5. Calls get_mlb_ztable.
6. PLANTS node from `/INOWITS/BOM_PNT WHERE transid`.
7. DRAD node.
8. Comments and attachments are initialised with object id = transid without leading zeros.

### 5.20 GET_VAR_BOM_DETAILS (10133-10316): copy from a variant or reference BOM

For VAR_MATNR-MATNR:

1. Reads MAST, then STAS (BOM item selection), then STKO, STPO and STPU.
2. Copies everything into the STKO, STPO and STPU nodes. KTEXT comes from MAKT.
3. `gt_stpo_var` keeps the copied items.

### 5.21 header_validation (10318-10542): search screen (SEARCH_OUT)

| Check | Message |
|---|---|
| matnr empty | 'Please fill the Material number' |
| no MARD/MARC for (matnr, werks) | 'Material : <X> not maintained in plant : <W>' |
| MARA-LVORM or MARC-LVORM | 'Material <X> has been marked for deletion' |
| MARC-MMSTA = 'BL' | 'For Material <X> material status BL (Block for All Transations) does not allow BOM maintenance' |
| stlan empty | 'Please fill the Usage' |
| MARC-SCHGT = 'X' | 'Material <X> is marked as bulk material' |

### 5.22 inactive_plants (10544-10636)

For each PLANTS row with FLAG = 'X':

1. `SELECT ... FROM mast WHERE matnr, werks, stlan`.
2. For each hit: `CAD_DISPLAY_BOM_WITH_SUB_ITEMS` (10589), set header STLST = '02', `CAD_CHANGE_BOM_WITH_SUB_ITEMS` (10608), COMMIT (10625).

The effect is to deactivate the BOM in the flagged plants.

### 5.23 make_views_read_only (10682-10810)

1. Reads the WDY_UI_ELEMENT list of /INOWITS/MB_CREATE_UI.
2. Sets every input element read-only when gv_level is not 'I' and not space.
3. `AUTHORITY-CHECK OBJECT 'ZBOM_ADD' ID 'ACTVT' FIELD '01'` (10783), only when stlan <> '5'. The result controls VISIBLE_MATNR: the ADD_MATNR and REMOVE_BUTTON buttons, i.e. whether the user may add or remove components.

### 5.24 mass_chg_read (10812-11078)

1. Selection: the MATNR select-option (SEL_MATNR) plus KEY_DATA werks and stlan.
2. Reads standard MAST, STKO and STPO into the dynamic MASS_ITEM table.
3. Columns come from CACS_GET_TABLE_FIELDS (10930).

### 5.25 plnt_bapi_update (11588-12128): plant assignment approver, posts to SAP

1. Header:
   - From MAST plus staging STKO, read through stko->read.
   - tcode 'CS01'.
   - datuv = today - 60 for stlan '1', else today.
   - stlst defaults to '01'.
2. Items: same mapping as section 6.2.
   - STPU rows match when `item = posnr` OR (`stlkn = itmid` AND item initial).
   - Items are sorted and duplicates removed by IDNRK/POSNR.
3. `CAD_CREATE_BOM_WITH_SUB_ITEMS` (12040), COMMIT (12080), `SELECT SINGLE stlnr` (12089), `complete` (12113).
4. MSGTY "Bill of Material Plant Assignment Request has been Approved successfully.Reference Transaction ID is <trans>".

### 5.26 plnt_submit (12130-12643): plant assignment initiator

1. gen_type = MARA-MTART of the material; gen_field = STLAN; gen_field2 = MAST-EXTWG.
2. `cl_wf=>start` app 'BP' with iv_simulate 'X' (12307). On an 'E' message: popup listing the messages, then stop.
3. `M_TRANSID_GENERATE 'BP'` (12324).
4. mast->create with WERKS = ASSI_PLANT-WERKS and STLAL = ALPHA_INPUT(CURR_ASSI-STLAL).
5. stko->create with STLTY 'M', STLNR = MAST-STLNR, STKOZ '1', STLAL.
6. For each STPO row:
   - Item text and document fields.
   - STPU rows with `item = posnr`: SITEM = ALPHA(tabix), STLTY 'M', STLNR, then stpu->create.
   - UPSKZ = 'X', STLTY 'M', SL_NO, then stpo->create.
7. `cl_wf=>start` for real (12597). WI text: "BOM Plant Assignment Request for Material ... with Ref to Trans ID <trans>".
8. MSGTY "Bill of Material Plant Assignment request has been raised successfully.Reference Transaction ID is <trans>".

### 5.27 plnt_update (12645-12974): plant assignment reviewer

1. On SUBMIT: recreates STPO and STPU in staging using the plnt_submit pattern, then `complete` (12941) with "...has been reviewed successfully...".
2. SENDBACK: `sendback` (12955). REJECT: `reject` (12964).

### 5.28 REJECT_MASS_CHG (13065-13182) / sendback_mass_chg (14199-14501)

`cl_wf=>reject` (13092) or `cl_wf=>sendback` (14425), followed by an alert through CREATE_ALERT. sendback_mass_chg also saves the edited data (create_data plus MODIFY MDM_MMX at 14410).

### 5.29 resubmit (13184-13614) / resubmit_chg (13616-14026)

After a send-back, the initiator edits and resubmits:

- Both reuse `wd_this->lv_transid`; there is no new transid.
- They write staging like submit / submit_chg.
- resubmit uses `update` (MODIFY) for STPO and STPU.
- resubmit_chg uses `create` (INSERT).
- Both get STLKN from NUMBER_GET_NEXT (13355, 13777).

### 5.30 send_appr_mail (14503-14787)

Mail through CL_BCS:

- Body is a RAW document.
- Attachment is an XLS built from the MDM_MMX columns, with DD04T field labels as the header row (SCMS_STRING_TO_XSTRING 14707, SCMS_XSTRING_TO_BINARY 14713).

### 5.31 set_indicator (14792-14996)

Sets the STPO ICON and TOOLTIP per row (status icons in the grid).

### 5.32 simulate (15162-15306): check before submit

1. **SPEC/artwork check.** Applies to components that are in table ZBOMACT (by IDNRK), with MARA-MATKL not in (311, 214) and MTART = 'PKGN':
   - Look up SRGBTBREL with INSTID_A = component.
   - Look up SOOD with OBJTP, OBJYR, OBJNO taken from INSTID_B and OBJDES = 'SPEC'.
   - If either lookup fails: error " Artwork not present for <idnrk> ".
   - **Bug:** the SELECT uses `instid_b+6(12)` but the READ at 15268 uses `instid_b+5(12)`.
2. Builds `lt_tab TYPE /INOWITS/BOM_YPP_TEMP` from rows with IDNRK only:
   - Fields: MATNR, WERKS, STLAL, AENNR, AETXT, BMENG, DATUV, EXSTL, IDNRK, MEINS, MENGE, PLANT, POSTP, SORTF, STLAN, STLBE.
   - MOVE-CORRESPONDING from STPO, plus matnr, werks, stlan and stlal from MAST.
3. `CALL FUNCTION '/INOWITS/BOM_BDC' EXPORTING iv_simulate = 'X' TABLES lt_tab = lt_tab et_return = lt_return` (15289).
   - The function is in function group /INOWITS/MDM_B; its source is not in this slice.
   - Every row with `msgtyp = 'E'` is reported using field `log`.

### 5.33 submit (15312-15737): BOM create initiator, saves staging

1. VISIBLE-VISI_COM_TC = 'X', VISI_COM_UWL = ''.
2. `M_TRANSID_GENERATE iv_app_id 'BC' iv_draft lv_draft` (15349) -> gv_trans.
3. MAST -> /INOWITS/MB_MAST_ST with transid -> mast->update (MODIFY).
4. save_mlb_ztable.
5. STPU from `CREATE_UI->stpu( )`.
6. For each valid STPO row:
   - ITEM_TEXT-ITEM -> item_text.
   - If STPO_IN-DOKAR is set, take DOKAR, DOKNR, DOKTL and DOKVR from STPO_IN.
   - MOVE-CORRESPONDING; **STLKN = POSNR**; transid; SL_NO = counter.
   - Each STPU row with `stlkn = stpo-itmid` and UPMNG set: transid, `SITEM = ALPHA_OUTPUT(sy-tabix)`, stpu->update.
   - Then stpo->update.
7. STKO: BOM_LTEXT = BOMTEXT-BOM_TEXT, BOM_ALTEXT = BOMTEXT-ALTER_TEXT, then stko->update.
8. DRAD: drad->update if an element exists.
9. The workflow is started afterwards by view V_INITIATOR.

### 5.34 submit_chg (15739-16180): BOM change initiator

1. `M_TRANSID_GENERATE 'BX'` (15776); mast->create.
2. PLANTS -> `MODIFY /inowits/bom_pnt FROM TABLE` (15832), fields transid, werks, wtext, flag.
3. save_mlb_ztable; `DELETE FROM mb_stpo WHERE transid` (15903).
4. For each valid STPO row:
   - STLKN from NUMBER_GET_NEXT (15932), always.
   - STPU loop: SITEM '0001'/'0002'/'0003' by tabix; stpu->create.
   - UPSKZ = 'X' when the STPU item = posnr.
   - SL_NO; stpo->create.
5. stko->create with the texts; drad->create.
6. The workflow is started by view V_CHG_INITIATOR.

### 5.35 submit_mass_chg (16182-16610): mass change initiator or reviewer

1. KEY_DATA gives werks and stlan.
2. Data comes from the MASS_ITEM node through get_data:
   - Rows where `select IS INITIAL` are deleted.
   - If tabname = 'STPO', rows where `VBKZ = 'D'` are also deleted (16314-16329).
3. Table name: TABSTRIP1-TABLES, or `wd_this->tabname` if that is empty.
4. `/INOWITS/MASS_CNG=>create_data(iv_app_typ 'MBX', it_tab_det, iv_tabname, [lv_trans = gv_trans if set], it_stpo_del = gt_mbx_del) -> ev_transid` (16365 / 16378), then `COMMIT WORK`.
5. Column layout to /INOWITS/MDM_MMX (16398-16413):
   - One row per node attribute.
   - APP_ID 'MBX'; SNO starting at 2; TRANSID; FIELDNAME = attribute name; ROLLNAME = attribute type name; TAB_NAME = tab; ZTAB_NAME = '/INOWITS/MB_' + tab.
6. Workflow:
   - **No gv_wid (new request):**
     - WI text "Mass BOM change Req. from <uname> plant <werks> has raised with ref. to trans ID <id> is waiting for review".
     - `cl_wf=>start` app 'MBX', gen_type werks, gen_field stlan; simulate first (16431), then real (16454).
     - An 'E' message stops with `lv_error = 'X'`.
   - **gv_wid set (resubmit or reviewer):**
     - Text for gv_c_level 'I': "...has raised ... is waiting for review".
     - Text for gv_c_level 'R': "...has reviewed with ref. to trans ID <id> is waiting for approval".
     - `cl_wf=>complete` (16501).
7. If there was no error: create_comm and attach with the transid.
8. Alert through CREATE_ALERT, template '/INOWITS/MDM_MASS':
   - Subject "Mass BOM change req. ref. to trans id <id>".
   - Level I, receivers = et_mail_id:
     - LV_BODY "Mass BOM change request has been raised from <uname> with trans id <id>"
     - LV_BODY1 "and it is waiting at reviewer process"
   - Level R, receivers = initiator mail + et_mail_id:
     - LV_BODY "Mass BOM change request has been reviewed by <uname>  with trans id <id>"
     - LV_BODY1 "and it is waiting for approval"

### 5.36 update(iv_status, iv_process) (16612-16956): reviewer and resubmit for create and change

1. VISIBLE: VISI_COM_TC = false, VISI_COM_UWL = true. `lv_trans = gv_trans`.
2. If iv_status is SUBMIT or SENDBACK:
   - If iv_process = 'CREATION': save_mlb_ztable (16727).
   - mast->update; stko->update.
   - `DELETE FROM /inowits/mb_stpo WHERE transid` and COMMIT WORK (16777).
   - For each valid STPO row:
     - MOVE-CORRESPONDING.
     - **`stlnr = postp`** (16793). This bug writes the item category into STLNR.
     - **`stlkn = posnr`**; transid; `sl_no = count`.
     - IDNRK goes through ALPHA_OUTPUT (16800), so the staging table holds the external format.
     - stpo->update.
   - STPU: the node table, replaced by `CREATE_UI->stpu( )` when that is not empty. Rows with UPMNG -> stpu->update.
3. SUBMIT:
   - WI text CREATION: "BOM Creation Request for Material <mat> ,Plant <werks> and Usage <stlan> with reference to transcation ID <trans> is waiting for Approval".
   - WI text CHANGE: "BOM Change Request ... is waiting for Approval".
   - ev_subject "Bill of Material(transid <trans> )".
   - ev_msg "Bill of Material(BOM) Creation Request has been reviewed. Transaction id- <trans>", or "Change Request" for CHANGE.
   - `cl_wf=>complete(gv_workitem_id)` (16892).
4. SENDBACK:
   - WI text "BOM <Creation|Change> Request for Material ... with Reference to Transcation ID <trans> has been Sentback."
   - ev_msg "...has been Sentback. Transaction id- <trans>".
   - `cl_wf=>sendback` (16926).
5. REJECT:
   - ev_msg "Bill of Material(BOM) Request has been Rejected. Transaction id- <trans>".
   - `cl_wf=>reject` (16945). Staging is not saved.
6. `gt_receivers = et_mail_id`. The caller (the view) sends the mail.

### 5.37 validate_recursive(iv_idnrk, lv_matnr_head) -> ev_err (16958-16992)

1. `CS_RC_INIT refresh_gt_mat = space`.
2. If the header exists in MARA: `CS_RC_NFMAT_CHECK ematnr = head enfmat = component`. Any exception (recursivity_found, material_not_found) sets ev_err.
3. ev_err is also set when component = header.

### 5.38 validation (16994-17107): item checks for the main grid

For each STPO row (errors are attached to the IDNRK / MENGE / DOKNR / DOKAR / POTX1 attribute):

| Item category | Check | Message |
|---|---|---|
| C or L | IDNRK empty | 'Material is a required entry for item category C and L' |
| C or L | IDNRK set, MENGE empty | 'Please Fill the Quantity' (also defaults MEINS from MARA) |
| D | DOKNR empty | 'Please Fill the Document' |
| D | DOKNR and DOKAR both set | 'Please Fill the Document type' (inverted condition: a bug, it should fire when DOKAR is empty) |
| T | POTX1 empty | 'Please Fill the Item text1' |
| N, R | none | |

### 5.39 validation_mbx (17109-18677): mass change row validation

**Preloads** (17373-17418, full-table reads, slow):

- T418T postp (sy-langu)
- MAKT
- MARA matnr, mtart, lvorm
- T006A msehi
- T416T stlan
- T001W werks
- MARC matnr, werks, beskz, sobsl, lvorm, mmsta, schgt
- `/INOWITS/MDM_KEY key_value WHERE app_id 'MBX' AND field 'STLAL'`
- MAST matnr, werks, stlan, stlnr, stlal
- `/INOWITS/UOM_QTY` (max quantity per UoM)
- `/INOWITS/PNT_MAT` (allowed negative quantity per werks, matnr, lgort, meins)

gv_werks defaults to KEY_DATA-WERKS.

Per selected row, MATNR, IDNRK, STLAL and POSNR are normalised with ALPHA_INPUT. Checks:

| Field | Rule | Message |
|---|---|---|
| STLAN | <> KEY_DATA-STLAN | 'Invalid BOM Usage ' |
| MATNR | MARC-LVORM for the plant | 'Material number <m> is blocked for plant <w>' |
| IDNRK | empty | 'Please enter component' |
| POSNR | empty | 'Please enter item number' |
| MENGE < 0 | a PNT_MAT row exists for (werks, idnrk, lgort, meins) and MENGE < PNT_MAT-MENGE | 'Max. Allowed Qty. for Part <c> is <q> KG. Please correct (/inowits/pnt_mat)' |
| MENGE < 0 | no PNT_MAT row | 'Negative Quantity is not allowed for this material <c> Please maintain in table /inowits/pnt_mat' |
| POSTP | not in T418T | 'Item Category <p> not defined' |
| POSTP | not 'L' | 'Item Category Only L is allowed' |
| POSTP L/C/R | IDNRK empty | 'Material is a required entry for item category <p>' |
| MATNR | not in MARA | 'The material <m> does not exist or is not activated' |
| MATNR | MARA-LVORM | 'The material <m> has been marked for deletion' |
| IDNRK | not in MARA / LVORM | same two texts |
| IDNRK | not in MARC for gv_werks | 'The material <c> not exist in plant <w>' |
| IDNRK | MARC-LVORM | '...has been marked for deletion' |
| IDNRK | MARC-MMSTA 'BL' | 'The Material <c> material status BL (Block for All Transations) does not allow BOM maintenance' |
| IDNRK | MARC-SCHGT 'X' | 'The Material <c> is marked as bulk material' |
| MEINS | not in T006A | 'Unit <u> is not created in langauge <l>' |
| STLAN | not in T416T | 'BOM usage <s> not defined' |
| STLAN | <> 1 | 'BOM Creation allow for usage 1' |
| MATNR | MTART not FERT and not ROH | 'Material Type <t> is not supported for BOM usage 1' |
| WERKS | not in T001W | 'Please enter valid plant' |
| MATNR | MARC MMSTA 'BL' / SCHGT / missing | 'The Material <m> ... BL ...', '... is marked as bulk material', 'The Material <m> is not exist in plant <w>' |
| MENGE | empty | 'Please enter quantity' |
| MEINS | not the base UoM and not in MARM; CP_CHK_DIMENSION (18226) fails | 'Unit of measure <u> is not supported for material <c>' |
| MEINS | empty | 'Please enter Unit of measure' |
| MENGE > 0 | above /INOWITS/UOM_QTY-MENGE for that UoM | 'Maximum quantity for UOM <u> is <q>' |
| IDNRK | validate_recursive | 'BOM is Recursive for component <c>' |
| LGORT | not in `/INOWITS/PLNT_SL` for (werks, MARC-beskz, MARC-sobsl, lgort) | 'This production storage location <l> is not mapped for this material <v> in table /INOWITS/PLNT_SL' |
| IDNRK duplicate | another selected row (VBKZ <> 'D', not the same STLNR/STLKN/STPOZ) has the same IDNRK + MATNR + STLAL | 'Component <c> already exist' |
| POSNR duplicate | same check on POSNR | 'Item <p> already exist' |

### 5.40 val_change_bapi -> lv_err (18679-18916): change-request pre-check

1. Inputs:
   - MAST gives material, plant, usage and alternative.
   - STKO-DATUV goes through `HRGPBS_HESA_DATE_FORMAT`, with non-alphanumerics stripped, to give valid_from.
   - STKO-AENNR is the change number.
2. STKO_API01:

   | Target | Source |
   |---|---|
   | base_quan | BMENG |
   | base_unit | BMEIN |
   | bom_status | STLST |
   | alt_text | STKTX |
   | laboratory | LABOR |
   | delete_ind | LOEKZ |
   | cad_ind | CADKZ |

3. STPO_API03 mapping, one row per STPO node row (18773-18853):

   | STPO_API03 | Source | STPO_API03 | Source |
   |---|---|---|---|
   | item_categ | postp | item_no | posnr |
   | component | idnrk | comp_qty | menge |
   | fixed_qty | fmeng | item_text1/2 | potx1/potx2 |
   | sortstring | sortf | rel_cost | sanka |
   | rel_engin | sanko | rel_pmaint | sanin |
   | rel_sales | rvrel | spare_part | erskz |
   | mat_provis | beikz | bulk_mat | schgt |
   | rec_allowd | rekrs | comp_scrap | ausch |
   | op_scrap | avoau | op_net_ind | netau |
   | distr_key | verti | expl_type | dspst |
   | spproctype | itsob | supplyarea | prvbe |
   | issue_loc | lgort | lead_time | nlfzt |
   | op_lead_tm | nlfzv | op_lt_unit | nlfmv |
   | co_product | kzkup | discon_grp | nfeag |
   | follow_grp | nfgrp | ai_group/strateg/prio | alpgr/alpst/alprf |
   | usage_prob | ewahr | refpoint | rfpnt |
   | pm_assmbly | stkkz | cost_elem | sakto |
   | deliv_time | lifzt | grp_time | webaz |
   | mat_group | matkl | price / price_unit / currency | preis / peinh / waers |
   | purch_grp / purch_org / vendor | ekgrp / ekorg / lifnr | vsi_no / vsi_qty | roanz / romen |
   | vsi_size1..3 / vsi_szunit / vsi_formul | roms1..3 / romei / rform | document / doc_type / doc_part / doc_vers | doknr / dokar / doktl / dokvr |
   | class / class_type | class / klart | res_itm_ct | potpr |
   | sel_cond / reqd_comp / mult_selec | kzclb / clobk / clmul | rel_hlconf / cad_ind | sanvs / cadpo |
   | itm_ident / item_guid | itmid / guidx | valid_from / change_no | datuv / aennr |
   | cufactor | cufactor | bom_no / item_node / item_count | stlnr / stlkn / stpoz |
   | recursive / dep_link / ale_ind | rekri / knobj / alekz | valid_to | datub |
   | created_on / created_by | andat / annam | changed_on / changed_by | aedat / **aedat** (bug: it should be aenam) |

4. `CSAP_MAT_BOM_MAINTAIN` (18859):
   - fl_commit_and_wait ' '
   - fl_default_values 'X'
   - fl_bom_create ' '
   - fl_new_item ' '
   - fl_complete ' '
   - Returns fl_warning, o_stko; TABLES t_stpo.
5. On an exception with sy-msgty <> 'S': lv_err = 'X', and the text comes from `BAPI_MESSAGE_GETDETAIL` (18896) and is reported.
6. **Risk:** this is a real maintain call used as a check. There is no ROLLBACK WORK, so any later COMMIT WORK in the same LUW (for example in submit_chg's CRUD path) could persist the change before approval. A rebuild should run this as a simulation in a separate task, or roll back explicitly.

### 5.41 varient_bom_validation -> ev_err (18918-19063): copy-from-variant checks

| Check | Message |
|---|---|
| VAR_MATNR-MATNR empty | 'Please enter varient BOM' |
| not in MARA | 'Please enter valid Material Number' |
| no MAST for the source material | 'BOM not found for this material/plant/usage' |
| source not in MARC for the target plant | 'Material <src> not maintained in plant <werks>' |
| target material already has more than one MAST row in the plant | 'Multi-level BOM already exists for material <matnr>' |
| MARA-MEINS differs between source and target | 'Base unit of measure ( <tgt> / <src> ) for the materials are different' |

---

## 6. Posting to SAP: field mapping (create, change, plant assignment)

There is no BDC in the live posting path. All three approvers call the CAD interface function modules:

| Path | Function modules |
|---|---|
| Create | `CAD_CREATE_BOM_WITH_SUB_ITEMS` |
| Change | `CSAP_MAT_BOM_OPEN` + `CSAP_BOM_ITEM_MAINTAIN` (delete all items) + `CSAP_MAT_BOM_CLOSE`, then `CAD_CHANGE_BOM_WITH_SUB_ITEMS` |
| Plant deactivation | `CAD_DISPLAY_BOM_WITH_SUB_ITEMS` + `CAD_CHANGE_BOM_WITH_SUB_ITEMS` with STLST '02' |

Call signature, as used at 4957:

```abap
CALL FUNCTION 'CAD_CREATE_BOM_WITH_SUB_ITEMS'   " or CAD_CHANGE_BOM_WITH_SUB_ITEMS
  EXPORTING i_bom_header   = ls_header          " CAD_BICSK
  IMPORTING e_return       = ls_return          " 0 = OK
            e_message      = ls_message
  TABLES    bom_item       = lt_bom_item        " CAD_BOM_ITEM
            bom_sub_item   = lt_sub_item        " CSSUBITEM
            dms_class_data = lt_dms_class       " CLS_CHARAC (always empty)
            sap_field_data = lt_sap_field.      " RFCDMSDATA (always empty)
CALL FUNCTION 'BAPI_TRANSACTION_COMMIT' EXPORTING wait = 'X'.
```

### 6.1 Header: CAD_BICSK

All fields of CAD_BICSK: STYPE TCODE AENNR BMEIN BMENG CADKZ DATUB DATUV EMENG EQUNR EXSTL LABOR LOEKZ LOSBS LOSVN MATNR SELAL SERGE STKTX STLAL STLAN STLBE STLST VMTNR WERKS ZTEXT REVLV TPLNR DOKAR DOKNR DOKTL DOKVR VBELN VBPOS STOBJ VDKNR VDKAR VDKTL VDKVR VEQNR VTPNR PSPNR OITXT MATNR_LONG.

| CAD_BICSK | Create (bapi_update 4909-4953) | Change (bapi_chg_update) | MLB (bapi_update_mlb) | Plant assign (plnt_bapi_update) |
|---|---|---|---|---|
| TCODE | 'CS01' | 'CS02' | 'CS01' | 'CS01' |
| MATNR | MB_MAST-MATNR | MB_MAST-MATNR | MB_HEAD-HEAD_ID | MB_MAST-MATNR |
| WERKS | MB_MAST-WERKS | MB_MAST-WERKS | MB_MAST-WERKS | MB_MAST-WERKS (target plant) |
| STLAN | MB_MAST-STLAN | MB_MAST-STLAN | MB_MAST-STLAN | MB_MAST-STLAN |
| STLAL | MB_MAST-STLAL | MB_MAST-STLAL | '01' (top: MAST-STLAL) | MB_MAST-STLAL |
| EXSTL | MB_MAST-EXSTL | MB_MAST-EXSTL | MB_MAST-EXSTL | MB_MAST-EXSTL |
| LOSVN / LOSBS | MB_MAST | MB_STKO | MB_STKO | MB_MAST / MB_STKO |
| DATUV | sy-datum as DDMMYYYY | sy-datum as DDMMYYYY | today - 60 if STLAN='1' else today | today - 60 if STLAN='1' else today |
| ZTEXT, STLBE, AENNR, LOEKZ, BMENG, LABOR, STKTX | MB_STKO | MB_STKO | MB_STKO (top only) | MB_STKO |
| CADKZ | space | space | space | space |
| STLST | '01' (hard-coded) | MB_STKO-STLST | top: MB_STKO-STLST, else '01' | MB_STKO-STLST, default '01' |
| BMEIN | not set (SAP takes the material base unit) | not set | not set | not set |

### 6.2 Items: CAD_BOM_ITEM, from the STPO context row / MB_STPO (MOVE-CORRESPONDING)

All fields of CAD_BOM_ITEM: UPSKZ AUSKZ ALPOS AUSCH AVOAU BEIKZ CADPO EKGRP ERSKZ FMENG IDNRK LIFNR LIFZT MATKL MEINS MENGE NETAU NFMAT NLFZT PEINH POSNR POSTP PREIS POTX1 POTX2 PSWRK REKRS RFORM ROANZ ROAME ROKME ROMEI ROMEN ROMS1 ROMS2 ROMS3 RVREL SAKTO SANFE SANIN SANKA SANKO SANVS SCHGT SELAL SELID SELPO SELSB SORTF STKKZ STKTX STLAL STLKZ VERTI WEBAZ WAERS DOKAR DOKNR DOKVR DOKTL EWAHR EKORG LGORT CLASS KLART POTPR ALPGR ALPST ALPRF DSPST PRVBE NFEAG NFGRP KZKUP INTRM KZCLB NLFZV NLFMV RFPNT MATNR_LONG ITSOB.

- **Copied by name from MB_STPO (same field name, 1:1):** UPSKZ AUSKZ ALPOS AUSCH AVOAU BEIKZ CADPO EKGRP ERSKZ FMENG IDNRK LIFNR LIFZT MATKL MEINS MENGE NETAU NFMAT NLFZT PEINH POSNR POSTP PREIS POTX1 POTX2 PSWRK REKRS RFORM ROANZ ROAME ROKME ROMEI ROMEN ROMS1 ROMS2 ROMS3 RVREL SAKTO SANFE SANIN SANKA SANKO SANVS SCHGT SORTF STKKZ STLKZ VERTI WEBAZ WAERS DOKAR DOKNR DOKVR DOKTL EWAHR EKORG LGORT CLASS KLART POTPR ALPGR ALPST ALPRF DSPST PRVBE NFEAG NFGRP KZKUP INTRM KZCLB NLFZV NLFMV RFPNT ITSOB.
- **Never filled** (no source field): SELAL, SELID, SELPO, SELSB, STKTX, STLAL, MATNR_LONG.

Corrections applied after the copy (bapi_update 4778-4822; the same block appears in bapi_chg_update and plnt_bapi_update, but not in mlb):

| Field | Rule |
|---|---|
| IDNRK | ALPHA_INPUT before the copy (4702) |
| MEINS | 'ST' -> 'PC' |
| UPSKZ | cleared when POSTP = 'D' or 'T' |
| AVOAU | ' 0.00' -> blank |
| AUSCH | ' 0.00' -> blank |
| NLFZT | ' 0' -> blank |
| NLFZV | '  0' -> blank |
| ROAME | always blank |
| SANFE | 'X' -> blank (never relevant to production) |
| SANIN | always blank (17.07.2017) |
| (DOKAR set and POSTP <> 'D') | also copied into STPO_API03; that table is never used |

Only valid item rows are sent.

### 6.3 Sub-items: CSSUBITEM, from MB_STPU

| CSSUBITEM | Source |
|---|---|
| POSID | Create: row index of the parent STPO row (4712/4888). Change: item 10/20/30 -> 0001/0002/0003 |
| EBORT | MB_STPU-EBORT (installation point) |
| UPMNG | MB_STPU-UPMNG (sub-item quantity) |
| UPOSZ | MB_STPU-UPOSZ (sub-item number) |
| UPTXT | MB_STPU-UPTXT |

Sub-items are sent only for items with UPSKZ = 'X', and only STPU rows with UPMNG are included. They are matched by `STPU-ITEM = STPO-ITEM`.

**Bug:** POSID is the index in the STPO node, but empty rows are skipped in lt_bom_item, so the indexes drift whenever an empty row comes before an item that has sub-items. A rebuild should use the position in lt_bom_item.

### 6.4 Long texts (after a successful post)

| Text | TDOBJECT / TDID | TDNAME | Lines | Function |
|---|---|---|---|---|
| BOM header | BOM / MZU | sy-mandt + 'M' + STLNR | MB_STKO-BOM_LTEXT (1 line, tdformat '/') | CREATE_TEXT + SAVE_TEXT |
| Alternative | BOM / MKO | MANDT+STLTY+STLNR+STLAL+STKOZ of `MAX(stkoz)` for the STLNR | MB_STKO-BOM_ALTEXT | CREATE_TEXT |
| Item | BOM / MPO | MANDT+STLTY+STLNR+STLKN+STPOZ of `MAX(stpoz)` for the STLNR | **all items' ITEM_TEXT concatenated** (lt_tline3) | CREATE_TEXT |

Language is 'EN' throughout.

Before each text the code writes **directly to SAP tables**:

- `UPDATE stzu SET ltxsp = 'EN' WHERE stlnr = lv_bom`
- `UPDATE stko SET ltxsp = 'EN' WHERE stlnr = lv_bom`
- `UPDATE stpo SET ltxsp = 'EN' WHERE stlnr = lv_bom`

Lines 4984 / 5027 / 5073, and similarly in change (3537 / 3595 / 3667) and mlb (5775 / 5819 / 5866). Each is followed by a COMMIT.

**Bug:** every item text lands on the single last item (max STPOZ) instead of on each item. A rebuild should pass texts per item, for example through CSAP_MAT_BOM_MAINTAIN T_LTX_LINE, or through SAVE_TEXT per STLKN/STPOZ, and should drop the direct UPDATEs.

### 6.5 BDC paths (not used by the live flow)

- **`/INOWITS/BOM_BDC`** (function group /INOWITS/MDM_B, program /INOWITS/SAPLMDM_B): used only by `simulate` with iv_simulate 'X'. Input is table type /INOWITS/BOM_YPP_TEMP; output et_return is /INOWITS/MAT_STS (MSGTYP, LOG).
- **`/INOWITS/MB_BDC_CREATE`** (`abap/fm_bdc_create.abap`, function group /INOWITS/MB_GET_NUM, package /INOWITS/MDM_B): a generated SHDB recording of CS01 that is **not called anywhere** in the component.
  - Screens: SAPLCSDI 0100, then 0110, 0111, 0140 (=KALL), 2110 (=KDOC document item DRAW-DOKAR/DOKNR), 2110 (=FCBU save).
  - Parameters: MATNR_001, WERKS_002, STLAN_003, DATUV_004, ZTEXT_005, BMENG_006, STLST_007, EXSTL_008, LABOR_009, ... DOKAR_01_015 'TST', DOKNR_01_016 'ZNG-10000000005'. These are test defaults.
  - It is a leftover and should not be ported.

---

## 7. Message and mail text catalogue

| Where | Kind | Text |
|---|---|---|
| bapi_update final | MESSAGE-MSGTY | Bill of Material Creation Request has been Approved successfully.Reference Transaction ID is <trans> |
| bapi_update not final | MSGTY | Bill of Material Creation Request with reference to Transcation ID <trans> has been raised succesfully. |
| bapi_update | WI text | BOM Creation Request for Material <mat> ,Plant <werks> and Usage <stlan> with reference to transcation ID <trans> is pending for Approval |
| bapi_update | subject / body | Bill of Material(Transid-) <trans> / Bill of Material(BOM) Creation request has been Approved. Transaction id- <trans> |
| bapi_update SENDBACK | MSGTY / body | BOM Creation Request for Material with reference to transcation ID <trans> has been Sentback / ...Sentback from approver... |
| bapi_update REJECT | MSGTY / body | ...has been Rejected successfully. / ...Rejected by Approver... |
| bapi_chg_update | MSGTY / subject | Bill of Material Change Request has been Approved successfully.Reference transcation ID is <trans> / Bill of Material(BOM) Change request has been Approved. Transaction id- <trans> |
| bapi_update_mlb | MSGTY | Multilevel BOM for the material <matnr> has been Approved and created successfully. Reference Transaction ID is <trans> |
| update SUBMIT | WI / subject / body | BOM Creation\|Change Request for Material <mat> ,Plant <w> and Usage <u> with reference to transcation ID <t> is waiting for Approval / Bill of Material(transid <t> ) / Bill of Material(BOM) Creation\|Change Request has been reviewed. Transaction id- <t> |
| update SENDBACK | WI / body | ...with Reference to Transcation ID <t> has been Sentback. / ...has been Sentback. Transaction id- <t> |
| update REJECT | body | Bill of Material(BOM) Request has been Rejected. Transaction id- <t> |
| change_update | WI / subject / body | BOM Change Request for Material<mat>,Plant<w>and Usage<u>with reference to transcation ID<t> (no spaces) / Bill of Material(transid- <t> ) / Bill of Material(BOM) Change request has been raised\|Sentback from Reviewer\|Rejected from Reviewer. Transaction id- <t> |
| plnt_submit | WI / MSGTY | BOM Plant Assignment Request for Material ... with Ref to Trans ID <t> / Bill of Material Plant Assignment request has been raised successfully.Reference Transaction ID is <t> |
| plnt_update | WI | ...has been reviewed successfully... |
| plnt_bapi_update | MSGTY | Bill of Material Plant Assignment Request has been Approved successfully.Reference Transaction ID is <t> |
| submit_mass_chg | WI | Mass BOM change Req. from <user> plant <w> has raised with ref. to trans ID <t> is waiting for review |
| submit_mass_chg / approve_mass_chg | WI | ...has reviewed with ref. to trans ID <t> is waiting for approval |
| mass alerts | subject / LV_BODY / LV_BODY1 | Mass BOM change req. ref. to trans id <t> / Mass BOM change request has been raised from <user> with trans id <t> / and it is waiting at reviewer process; or ...reviewed by <user>  with trans id <t> / and it is waiting for approval |
| simulate | error | " Artwork not present for <idnrk> " |

---

## 8. CRUD classes (abap/cl_*_crud.abap)

There are five generated classes with an identical pattern:

| Class | Table | Input structure | Output table type |
|---|---|---|---|
| /INOWITS/MB_CL_MAST_CRUD | /INOWITS/MB_MAST | I_MAST /INOWITS/MB_MAST_ST | ET_MAST |
| /INOWITS/MB_CL_STKO_CRUD | /INOWITS/MB_STKO | I_STKO /INOWITS/MB_STKO_ST | ET_STKO |
| /INOWITS/MB_CL_STPO_CRUD | /INOWITS/MB_STPO | I_STPO /INOWITS/MB_STPO_ST | ET_STPO /INOWITS/MB_STPO_TT |
| /INOWITS/MB_CL_STPU_CRUD | /INOWITS/MB_STPU | I_STPU /INOWITS/MB_STPU_ST | ET_STPU |
| /INOWITS/MB_CL_DRAD_CRUD | /INOWITS/MB_DRAD | I_DRAD /INOWITS/MB_DRAD_ST | ET_DRAD |

Methods are all instance methods, and each one returns `E_RETURN TYPE BAPIRET2`:

| Method | DB statement | E_RETURN on success | E_RETURN on failure |
|---|---|---|---|
| CREATE(value i_x) | `INSERT <table> FROM i_x` (STPO/STPU go through MOVE-CORRESPONDING first) | type ' S ' (with spaces), number ' 001 ', 'Creation successful' | 'E', 'Creation failed due to duplicate or invalid data' |
| UPDATE(value i_x) | `MODIFY <table> FROM i_x` (upsert) | 'Data has been updated successfully' | 'Data updation fails, please check all mandatory fields.' |
| DELETE(value i_x) | `DELETE <table> FROM i_x` (by key) | 'Data has been deleted successfully' | 'Data deletion failed, please check all mandatory fields.' |
| READ(i_x) -> et_x | `DD_TABL_GET` on the table, then a dynamic WHERE built from every non-initial field of i_x as `<field> LIKE '<value>%'` (with '*' -> '%'), joined by AND; `SELECT * FROM (table) INTO TABLE et_x WHERE (lv_sql)` | | 'E', 'No record found for the selection' |

Notes for the rebuild:

- **No COMMIT** inside the classes. The caller's LUW commits: the WD round trip, or explicit COMMIT WORK in update and submit_mass_chg.
- **READ builds SQL by string concatenation** of field values. This is injectable (a value containing a quote breaks out), and it is a prefix match: transid '12' would also match '120...', but NUMC 10 values are always full-length so that is harmless in practice. A rebuild should use plain `SELECT ... WHERE transid = @iv_transid`.
- **The E_RETURN-TYPE success value is ' S '**, with spaces, so `type = 'S'` checks fail. Callers never check it anyway.
- **INSERT failures are silent.** `create` on an existing key returns 'E', but no caller checks it. This matters for submit_chg / resubmit_chg (which use create) when a row already exists.

---

## 9. What to rebuild (backend checklist derived from the above)

1. **Staging persistence.** Keep the 8 tables in section 3 (or equivalent), keyed by TRANSID. STPO is keyed by TRANSID + SL_NO; the rule is delete and reinsert on every save.
2. **Transaction ids.** /INOWITS/M_TRANSID_GENERATE per app (BC, BX, BP, MBX) and /INOWITS/M_TRANS for status (00-05, see 3.1).
3. **Workflow.** Use /INOWITS/CL_WF start (simulate first), complete, sendback, reject, get_final and read, with the routing keys in section 4.
4. **Posting.** The CAD FMs with the mappings in section 6. Fix these on the way:
   - STLNR lookup by matnr + werks + stlan + stlal
   - per-item long texts
   - sub-item POSID indexing
   - no direct UPDATE of STZU/STKO/STPO
   - no 3-item limit for change sub-items
   - multi-level partial-failure handling
5. **Validations.**
   - header_validation (5.21)
   - validation (5.38)
   - validation_mbx (5.39)
   - emami_validation (5.14, ZEMAMI 521-575)
   - varient_bom_validation (5.41)
   - validate_recursive (5.37)
   - artwork check (5.32)
   - authority object ZBOM_ADD ACTVT 01 for adding components (5.23)
   - Custom configuration tables used by the checks: ZBOMACT, /INOWITS/PNT_MAT, /INOWITS/UOM_QTY, /INOWITS/PLNT_SL, /INOWITS/MDM_KEY.
6. **Plant deactivation on change.** Use /INOWITS/BOM_PNT FLAG and STLST '02' (5.22).
7. **Mass change.** Rebuild as a normal maintain path; the dynamic MDM_MMX layout is UI scaffolding. Posting is inside `/INOWITS/MASS_CNG=>stnd_update`, which is outside this slice and still needs to be read.
8. **Number range /INOWITS/N.** It has no interval on EDS (NRIV empty), so STLKN is never really drawn. Do not depend on it.

---

# B. Search / entry screen (V_SEARCH) and its popups (V_WHERE_USED, V_DUPLICATE, V_BROWSE_INIT, V_BROWSE_MAIN)

Component `/INOWITS/MB_CREATION_PROC`, tcode ZMDM_BOM. Package `/INOWITS/MDM_B`. Last change on V_SEARCH: 2025-07-19 (IT_FCOMMON).

Line numbers point into the downloaded files in
`docs/bom-source/mb_creation_proc/` (`V_SEARCH.abap` unless another file is named).
Lines 1-1157 of V_SEARCH.abap are generated framework code (context types, action getters). User code starts at line 1158.
Most methods also hold large commented-out older versions (lines starting with `*`). **This document covers only the active code**. Commented code is mentioned only where it explains a gap.

---

## B.0 What is actually reachable in the live UI (read this first)

The view has two result tables:

* `TBL_SEARCH` is a classic WD Table with a toolbar full of buttons. Its `VISIBLE` is `01` (none), so the table and every toolbar button on it are hidden (from V_SEARCH.xml).
* `VC_ALV` is a ViewContainer that holds the `SALV_WD_TABLE` component usage `ALV_TABLE`. **This is the table the user sees.** Its toolbar buttons are created in code (`GET_ALV`, l.1358) and routed through `ONBUTTTONCLICK` (l.10841), which handles the ALV event `ON_FUNCTION`.

| Visible control | Where | Action / handler | Live? |
|---|---|---|---|
| Search button `BTN_SEARCH`, ENTER on any input, radio AND/OR change | main area | `SEARCH` → `ONACTIONSEARCH` | yes |
| "Create New Request" `BTN_CREATE` | main area | `CREATE` → `ONACTIONCREATE` | yes |
| "Mass Change" `BUT_MASS_CHG` | main area | `MASS_CHANGE` → `ONACTIONMASS_CHANGE` | yes |
| "My Request" `BTN_REQUEST` | main area | `MYREQUEST` | yes |
| "My Drafts" `BTN_DRFT` | main area | `MY_DRAFT` | yes |
| Help link | page header | `HELP` → `open_help_center( )` | yes |
| ALV button LBTN1 "Change BOM Data" | ALV toolbar | `ONACTIONBOM_CHANGE` | yes |
| ALV button LBTN3 "Extend/Copy to new Plant" | ALV toolbar | `ONACTIONCOPY_TO_NEW_PLANT` | yes |
| ALV button LBTN7 "BOM Mass Creation" | ALV toolbar | `ONACTIONMASS_CREATE` | yes |
| ALV button LBTN8 "Multi-Level BOM" | ALV toolbar | `ONACTIONMLB` | yes |
| LBTN2 Create Alternate BOM, LBTN4 Where Used, LBTN5 Create Variant | ALV toolbar | dispatcher still routes them (l.10851-10858) | **no**: the button objects are created but never added to the toolbar (`button2`/`button4`/`button5` creation commented out, l.1448-1466), so they never fire |
| Toolbar on hidden `TBL_SEARCH`: Change, Create Alternate BoM, Create with ref to, Copy to new plant, Plant view, Where used, Change Documents, BOM Comparison, BOM Browser, Configurable Material, "--More Details--" menu | hidden table | BOM_CHANGE, CREATE_ALTERNATIVE, CREATE_REF_TO, COPY_TO_NEW_PLANT, PLANT_VIEW, WHERE_USED, CHANGE_DOC, BOM_COMPARE, BOM_BROWSER, CONFIGURE | **no** (parent table invisible) |

Handlers with no trigger anywhere in the component: `ONACTIONYES` (l.9626), `ONACTIONCREATE_NEW` (l.5107), `ONACTIONREF_ITEM` (l.5902; the popup that subscribed it is commented out at l.5246-5287), `ONACTIONENTER` (empty).

**Rebuild scope:** the **live** backend surface is Search, Create entry, Change entry (with its in-process check), Copy/extend to plant entry, Mass change entry, plus the URL launchers (mass create, MLB, my request, my drafts). The dormant handlers are still documented below (B.11-B.13) in case the business wants them back.

---

## B.1 Initialisation

### COMPONENTCONTROLLER.WDDOINIT (COMPONENTCONTROLLER.abap l.2415-2460): deep-link parameters
URL parameters are read with `wdr_task=>client_window->get_parameter( )` and written to context node `MAST`, and to globals:

| URL parameter | MAST field | global |
|---|---|---|
| `MATNR` | MATNR | `gv_matnr1` |
| `WERKS` | WERKS | `gv_werks1` |
| `STLAN` | STLAN | (none) |
| `STLAL` | STLAL | (none) |

### V_SEARCH.WDDOINIT (l.1190-1331)
1. `AUTHORITY-CHECK OBJECT 'ZMDM_B2' ID 'ACTVT' FIELD '01'` (l.1210).
   * ZMDM_B2 has fields ACTVT, MTART, STLAN (TOBJ). Only ACTVT is checked here; MTART/STLAN are not passed, so they are not checked.
   * On failure it fires plug `TO_COMPLETE` and exits. The target is `V_COMPLETE.FROM_SEARCH`, which shows the text **"You are not Authorized for MDM: BOM Master"** (V_COMPLETE.abap l.238). This is the app-level gate.
2. If `gv_matnr1` and `gv_werks1` are both filled (deep link), it fires `OUT_MAIN` (→ `V_MAIN.OUT_MAIN`, the create screen) and skips the search screen (l.1217-1222).
3. It sets roadmap step `ROADMAP.STEP = 'RD_SEARCH_CP'`. The roadmap steps are RD_SEARCH_CP, RD_KEY_DATA_CP, RD_CUST_INIT_CP, RD_CUST_REV_CP and RD_CUST_APP_CP.
4. It sets `SEARCH_INP.COUNT_TEXT = 'BOM Search results'`.
5. It calls `wd_comp_controller->get_plant( )` (COMPONENTCONTROLLER l.9639-9664), which derives the user's default plant:
   * `SELECT SINGLE pernr FROM pa0105 WHERE usrid = sy-uname` (any subtype)
   * `SELECT SINGLE kostl FROM pa0001 WHERE pernr = .. AND endda >= sy-datum AND begda <= sy-datum`
   * `SHIFT kostl LEFT DELETING LEADING '0'`, then `gv_werks = kostl+0(4)` (the plant is the first 4 characters of the cost centre without leading zeros).
   * Not used by the search itself. It is a global for later screens.
6. It calls `get_alv( )` to configure the ALV (B.2).

Inbound plugs `FRM_ALT`, `FRM_PLANT`, `FROM_CHANGE` and `SEARCH` (handlers l.1889-1946) only reset the roadmap step to `RD_SEARCH_CP`. `FROM_MASS_CHG` is empty.
`WDDOAFTERACTION` (l.1158): if `wd_comp_controller->sts_flag = 'X'` it fires `CPY_INITIATOR`, otherwise it clears `sts_flag`.
`WDDOMODIFYVIEW` (l.1333): sets the key attribute of the hidden `TBL_SEARCH` to `STLNR` (used for the filter/sort actions only).

## B.2 Result list (ALV) configuration: GET_ALV (l.1358-1883)
* Fixed table layout. The standard Filter button is hidden. PDF is off. View list, count records, dialog settings, quick save and **export (Excel)** are on.
* Toolbar buttons (right side):

| ID | Text | Icon | Handler |
|---|---|---|---|
| LBTN1 | Change BOM Data | ~Icon/Edit | onactionbom_change |
| LBTN3 | Extend/Copy to new Plant | ICON_NEW_TASK | onactioncopy_to_new_plant |
| LBTN7 | BOM Mass Creation | ~Icon/ObjectVariant | onactionmass_create |
| LBTN8 | Multi-Level BOM | ICON_NEW_TASK | onactionmlb |

* Column headers set (DDIC text binding switched off):

| Column (SEARCH_OUT attr) | Header | Tooltip | Width |
|---|---|---|---|
| MATNR | Material Num. | Material Number | 120 |
| STLNR | BOM Number | BOM Number | 100 |
| WERKS | Plant | Plant | 80 |
| STLAN | BOM Usage | BOM Usage | 80 |
| STLAL | Alter. BOM | Alternative BOM | 100 |
| MAKTX | Material Desc. | Material Description | 140 |
| WTEXT | Plant Desc. | Plant Description | 120 |
| ANDAT, ANNAM, EXTWG | DDIC default | | |

* ALV header text: `"<n> : Results found"`. This is set in ONACTIONSEARCH, and is `'0 : Results found'` when nothing is found.
* The ALV DATA node is the component-controller node `SEARCH_OUT` (the V_SEARCH SEARCH_OUT node is mapped to it). Every action reads the **lead selection** of SEARCH_OUT, either with `get_lead_selection( )` or with `get_element( )` (which also returns the lead-selected element).

### Output structure SEARCH_OUT (V_SEARCH.abap l.130-141)
| Field | Type | Source |
|---|---|---|
| MATNR | STRING | MAST-MATNR, ALPHA_OUTPUT |
| MAKTX | MAKTX | MAKT-MAKTX (SPRAS = 'E') |
| WERKS | WERKS_D | MAST-WERKS |
| WTEXT | WTEXT | T001W-NAME1 |
| STLAN | STLAN | MAST-STLAN |
| STLNR | STRING | MAST-STLNR, ALPHA_OUTPUT (leading zeros removed) |
| STLAL | STLAL | MAST-STLAL |
| ANDAT | ANDAT | MAST-ANDAT (BOM-material link created on) |
| ANNAM | ANNAM | MAST-ANNAM |
| EXTWG | EXTWG | MARA-EXTWG (added 19.07.2025) |

---

## B.3 Selection screen (context node SEARCH_INP, mapped to the component controller)

| UI element | Context attr | Type | Visible | Label (DDIC unless given) | Builds clause |
|---|---|---|---|---|---|
| TC_SEARCH_MATNR | MATNR | /INOWITS/MB_MAST-MATNR | yes | Material | `A~MATNR LIKE '<v>'` → lv_query |
| TC_SEARCH_WERKS | WERKS | /INOWITS/MB_MAST-WERKS | yes (tooltip wrongly "My Request") | Plant | `A~WERKS LIKE '<v>'` → lv_query |
| TC_SEARCH_STLAN | STLAN | /INOWITS/MB_MAST-STLAN | yes | BOM usage | `A~STLAN LIKE '<v>'` → lv_query |
| TC_SEARCH_STLAL | STLAL | /INOWITS/MB_MAST-STLAL | **hidden** | Alternative | `A~STLAL LIKE '<v>'` → lv_query |
| TC_SEARCH_ANDAT | ANDAT | /INOWITS/MB_MAST-ANDAT | yes | "Valid From/To" | `A~ANDAT GE '<yyyymmdd>'` → lv_query |
| INP_TO | TODATE | DATUM | yes | (to-date) | `A~ANDAT LE '<yyyymmdd>'` → lv_query |
| TC_SEARCH_ANNAM | ANNAM | /INOWITS/MB_MAST-ANNAM | **hidden** | Created by | **not used in any clause** (only in the empty check) |
| TC_SEARCH_EXSTL | EXSTL | STZU-EXSTL | yes | BOM group | `B~EXSTL LIKE '%<v>%'` → lv_query1 |
| TC_SEARCH_ZTEXT | ZTEXT | STZU-ZTEXT | yes | BOM text | `B~ZTEXT LIKE '%<v>%'` → lv_query1 |
| TC_SEARCH_COMPONENT | COMPONENT | M_MAT1B-MATNR | yes | "Component" | `C~MATNR LIKE '<v>'` → lv_query2 (later rewritten to `IDNRK LIKE '<v>'`) |
| TC_SEARCH_COMP_DESC | COMP_DESC | M_MAT1B-MAKTG | **hidden** | "Component Description" | `C~MAKTG LIKE '<v>%'` → lv_query2 |
| TC_SEARCH_MAKTX | MAKTX | MAKTX | yes | "Material Description" | `D~MAKTG LIKE '<v>%'` → lv_query3 |
| RB_AND / RB_OR | SEARCH_TYPE | STRING | yes | "Search Type :" | connector between clauses, `AND` or `OR`. Default is **AND** (component-controller context default; the view's local default 'OR' is overridden by the mapping) |
| (output) | COUNT_TEXT | STRING | caption | | `'No. of hits found : <n>'` |

Note: the "Valid From/To" label is misleading. The dates filter **MAST-ANDAT (creation date of the material-BOM link)**, not validity.

Table aliases used in the dynamic WHERE strings: **A = MAST, B = STZU, C = STPO (for the component) / C = STAS in some joins, D = MAKT**.

---

## B.4 ONACTIONSEARCH (l.6555-8985): exact algorithm

Optional importing `IV_INITIAL` (only from the commented-out initial call). If it is initial, `table_handle->apply_filter( )` runs on the hidden table. Node `FILTER` is invalidated and `VISIBLE.TABLE_TOOL = false` is set.

### Step 1: normalise (l.6717-6723)
`SEARCH_INP-MATNR` is passed through `CONVERSION_EXIT_ALPHA_INPUT` (a numeric value is left-padded to 18 digits, while a pattern with `*` stays as typed).

### Step 2: validations (in this order)
| # | Condition | Message (report_error_message) | Effect |
|---|---|---|---|
| 1 | All of MATNR, WERKS, STLAL, STLAN, ANDAT, TODATE, ANNAM, MAKTX, EXSTL, ZTEXT, COMP_DESC, COMPONENT are initial (l.6726) | `Please enter atleast one search criteria` | SEARCH_OUT invalidated, COUNT_TEXT = 'BOM Search Results', ALV header '0 : Results found', EXIT |
| 2 | ANDAT and TODATE both filled and ANDAT > TODATE (l.6758) | `Invalid date range` | SEARCH_OUT invalidated, EXIT |
| 3 | Any of MATNR, MAKTX, STLAN, WERKS, COMPONENT, EXSTL, ZTEXT, ANDAT contains any character of `!@#$%^&()+=` (l.7192) | `Please enter a valid search criteria` | EXIT (old results stay). Note: `%` is also rejected, so users must use `*` as the wildcard. |
| (else) | whole SEARCH_INP initial (unreachable after #1) | `Please fill atleast one entry for search` | |

### Step 3: build 4 dynamic WHERE strings (l.6773-7078)
Wildcard rule: every `*` in the value becomes `%`. Values are wrapped in single quotes. All 5 strings are then `TRANSLATE ... TO UPPER CASE` (l.7183-7187), so **ZTEXT/EXSTL searches are effectively upper-case only** (STZU-ZTEXT is stored mixed-case, so lower-case texts never match. This is an existing bug).

* **lv_query (MAST, alias A)**, in this order: MATNR, WERKS, STLAN, STLAL, ANDAT (GE), TODATE (ANDAT LE). Each clause after the first is prefixed with `SEARCH_TYPE` (AND/OR).
  * Quirk: the MATNR clause is always first and has no connector. The STLAN/STLAL/ANDAT/TODATE code uses a global `lv_flag` (set by any earlier clause, including EXSTL/ZTEXT/COMPONENT), but only adds the connector when lv_query is already non-empty. The result is well-formed.
* **lv_query1 (STZU, alias B)**: `B~EXSTL LIKE '%v%'`, then `[search_type] B~ZTEXT LIKE '%v%'` (substring match).
* **lv_query2 (component)**: `C~MATNR LIKE 'v'` (COMPONENT), then `[search_type] C~MAKTG LIKE 'v%'` (COMP_DESC).
* **lv_query3 (MAKT, alias D)**: `D~MAKTG LIKE 'v%'` (prefix match on the upper-case description).

### Step 4: SELECT branches (l.7224-7612)
Let q = lv_query, q1 = lv_query1, q2 = lv_query2, q3 = lv_query3 (each "set" or "-" for empty), and st = SEARCH_TYPE. The result goes to internal table `lt_search_out1` (fields matnr, werks, stlan, stlal, andat, annam, stlnr). Branches are evaluated **sequentially**, and several can fire for the same input (INTO overwrites, APPENDING adds).

| # | Lines | Condition | Statement |
|---|---|---|---|
| S1 | 7224 | q, -q1, -q2, -q3 | `SELECT a~matnr a~werks a~stlan a~stlal a~andat a~annam a~stlnr FROM mast AS a WHERE (q)` INTO |
| S2 | 7233 | q, q1, -q2, q3 | `FROM mast AS a JOIN stzu AS b ON b~stlnr = a~stlnr WHERE (q st q1)` INTO. **q3 is ignored** |
| S3 | 7247 | -q, q1, -q2 | `FROM stzu AS b LEFT JOIN mast AS a ON a~stlnr = b~stlnr WHERE (q1)` INTO. q3 is ignored |
| S4 | 7260 | -q, -q1, -q2, q3 | `SELECT d~matnr d~maktx FROM makt AS d WHERE (q3) AND spras = 'E'` → if found: `SELECT ... FROM mast AS a FOR ALL ENTRIES IN lt_makt2 WHERE matnr = lt_makt2-matnr` INTO |
| S5 | 7282 | q, -q1, q2 | **Component path A** (see below). Then `SELECT ... c~stlnr FROM mast AS a JOIN stas AS c ON c~stlnr = a~stlnr FOR ALL ENTRIES IN lt_bom WHERE a~stlnr = lt_bom-stlnr AND a~stlal = lt_bom-stlal OR a~matnr = str4` INTO. All other q filters are dropped. `str4` = the literal after the first `LIKE` in q, quotes removed, cut at ` OR` (normally the material value; if MATNR was empty it is the plant value, which is a bug). q3 is ignored. |
| S6 | 7343 | -q, -q1, q2 | **Component path A**, then `SELECT * FROM mast FOR ALL ENTRIES IN lt_bom WHERE stlnr = lt_bom-stlnr AND stlal = lt_bom-stlal`. Rows are mapped manually (matnr, werks, stlnr, stlan, stlal, andat; **ANNAM not copied**). Uses `CHECK`: if nothing is found the method **ends silently** (no "No Records Found", old ALV content stays). q3 is ignored. |
| S7 | 7404 | q, q1, -q2, q3 | Inner `IF lv_query2 IS NOT INITIAL` can never be true: **dead branch** |
| S8 | 7456 | q, -q1, -q2, q3 | `SELECT ... a~matnr d~maktg FROM mast AS a JOIN makt AS d ON d~matnr = a~matnr WHERE (q st q3)` INTO (no SPRAS filter) |
| S9 | 7472 | q, q1 (any q2/q3) | `SELECT ... b~stlnr b~exstl b~ztext FROM mast AS a JOIN stzu AS b ON b~stlnr = a~stlnr WHERE (q st q1)` **APPENDING** |
| S10 | 7488 | q, q1, q2, -q3 | q2 rewritten to `IDNRK LIKE ...`. Then `FROM mast AS a JOIN stzu AS b ON b~stlnr = a~stlnr INNER JOIN stpo AS c ON c~stlnr = a~stlnr WHERE (q) AND (q1) AND (q2)` APPENDING (always AND, ignores st) |
| S11 | 7511 | q, q1, q2, q3 | st = 'OR': (a) `mast JOIN stzu WHERE (q OR q1)` **INTO** (wipes S9), (b) component path A on the rewritten q2, then `mast JOIN stas FAE lt_bom WHERE a~stlnr = lt_bom-stlnr AND a~stlal = lt_bom-stlal` APPENDING, (c) `mast JOIN makt WHERE (q OR q3)` APPENDING. Otherwise (AND): `mast INNER JOIN stzu JOIN stpo ON c~stlnr = a~stlnr JOIN makt ON d~matnr = a~matnr WHERE (q) AND (q1) AND (q2) AND (q3)` APPENDING |

Uncovered combinations return nothing and show "No Records Found": `-q, q1, q2` (any q3).

**Component path A** (the "where is component X used" logic):
1. q2 is split at the first blank: `str1` (= `C~MATNR` or `C~MAKTG`) is replaced by `IDNRK`, giving `IDNRK LIKE '<v>' [st C~MAKTG LIKE ...]`. **A COMP_DESC-only search therefore becomes an IDNRK search on the description text (bug, but the field is hidden).**
2. `SELECT * FROM stpo INTO CORRESPONDING FIELDS OF lt_mat1b WHERE (q2)`.
3. `DELETE lt_mat1b WHERE stlty <> 'M'` (material BOMs only).
4. `SELECT * FROM stas INTO CORRESPONDING FIELDS OF lt_bom FOR ALL ENTRIES IN lt_mat1b WHERE stlty = lt_mat1b-stlty AND stlnr = lt_mat1b-stlnr AND stlkn = lt_mat1b-stlkn`. lt_bom = (stlty, stlnr, stlal), giving the alternatives that contain that item node.
5. `SORT lt_bom`, then `DELETE ADJACENT DUPLICATES`.
6. MAST is read by (stlnr, stlal).

No date/validity/deletion-flag (LKENZ) filter is applied on STPO/STAS in this path. The final validity filter (step 6) removes BOMs without items valid today.

### Step 5: enrich (l.7614-7669)
* `DELETE ADJACENT DUPLICATES FROM lt_search_out1 COMPARING ALL FIELDS` (unsorted).
* `SELECT werks name1 FROM t001w FAE WHERE werks = lt_search_out1-werks`, giving WTEXT.
* `SELECT matnr maktx FROM makt FAE WHERE matnr = .. AND spras = 'E'`, giving MAKTX (hard-coded English).
* `SELECT matnr, extwg FROM mara FAE WHERE matnr = ..`, giving EXTWG.
* STLNR gets `CONVERSION_EXIT_ALPHA_OUTPUT`.
* Bug: `ls_search_out` is not cleared between rows, so a row with no MAKT/T001W/MARA hit inherits the previous row's MAKTX/WTEXT/EXTWG.
* Result: `SORT`, `DELETE ADJACENT DUPLICATES COMPARING ALL FIELDS`, then MATNR gets `CONVERSION_EXIT_ALPHA_OUTPUT`.

### Step 6: validity filter (l.7694-7734)
`CONVERT_DATE_TO_EXTERNAL( sy-datum )` gives `lv_from` (CSAP_MBOM-DATUV, external format), and `lv_to = lv_from`. For every row:

```
CALL FUNCTION 'CSAP_MAT_BOM_ITEM_SELECT'
  EXPORTING material = row-matnr   (external/no zeros)
            plant = row-werks  bom_usage = row-stlan  alternative = row-stlal
            valid_from = today  valid_to = today
  TABLES    t_stpo = lt_stpo   (STPO_API02)
  EXCEPTIONS error = 1 others = 2.
IF lt_stpo IS INITIAL → DELETE row (same matnr/werks/stlan/stlal).
```
=> **Only BOMs that have at least one item valid today are listed.** A BOM header without items, or whose items are all future/expired, is hidden.

### Step 7: output
* `SEARCH_OUT` is bound with the table. The ALV header becomes `"<n> : Results found"` and COUNT_TEXT becomes `'No. of hits found : <n>'`.
* If nothing is found: message `No Records Found`, SEARCH_OUT invalidated, header `'0 : Results found'`, COUNT_TEXT `'No. of hits found : 0'`.
* **No authority check in the search.** Every plant/usage is visible to anyone who passed ZMDM_B2.

### Backend-rebuild recommendation for Search (same semantics, sane SQL)
Inputs: matnr, werks, stlan, stlal, andat_from, andat_to, exstl, ztext, component, maktx, search_type (AND|OR).
Base: `MAST a` LEFT JOIN `STZU b ON b.stlnr = a.stlnr` LEFT JOIN `MAKT d ON d.matnr = a.matnr AND d.spras = 'E'` LEFT JOIN `T001W ON werks` LEFT JOIN `MARA ON matnr`.
Component filter: `EXISTS (SELECT 1 FROM STPO p JOIN STAS s ON s.stlty = p.stlty AND s.stlnr = p.stlnr AND s.stlkn = p.stlkn WHERE p.stlty = 'M' AND p.stlnr = a.stlnr AND s.stlal = a.stlal AND p.idnrk LIKE :comp)`.
Combine the clauses with AND or OR per search_type, apply the `*`→`%` and upper-case rules as above, then apply the "has an item valid today" filter (CSAP_MAT_BOM_ITEM_SELECT or a STPO/STAS DATUV/LKENZ check). Fix the bugs listed above rather than copying them, and flag this to the business.

---

## B.5 Create New Request: ONACTIONCREATE (l.3837-3948), YES_CREATE (l.10787)
* Copies `SEARCH_INP` → node `MAST` (`MOVE-CORRESPONDING`: MATNR, WERKS, STLAN, STLNR, STLAL, ANDAT, ANNAM, AEDAT, AENAM; EXSTL also matches). So whatever the user typed in the selection screen pre-fills the create screen.
* Confirmation popup: title `Create:  Confirmation`, text lines ` `, `Do you want to create new Bill Of Material ?`, `Please click Yes to Continue No to Cancel`. Buttons yes/no (`button_kind = 4`), Yes → action `YES_CREATE`. No is unsubscribed (it just closes).
* `ONACTIONYES_CREATE` fires `OUT_MAIN`, going to **V_MAIN** (create key-data screen, inbound OUT_MAIN). No DB access here.
* **The request/transaction is NOT created here.** The TRANSID is allocated later, in COMPONENTCONTROLLER.SUBMIT (l.15349): `CALL FUNCTION '/INOWITS/M_TRANSID_GENERATE' EXPORTING iv_app_id = 'BC' iv_draft = lv_draft IMPORTING ev_trans_id`. See the V_MAIN/initiator section. V_MAIN l.1680ff also checks the workflow role table `/INOWITS/WF_ROLE` (app_id 'BC', gen_type = MARA-MTART, gen_field = STLAN) and shows "Workflow not maintained for this combination".

## B.6 Change BOM: ONACTIONBOM_CHANGE (l.2102-3139) → YES_CHANGE (l.9648-10595)

### B.6.1 Entry checks (ONACTIONBOM_CHANGE)
1. Lead selection of SEARCH_OUT. If none: `Please select a record`.
2. `wd_comp_controller->header_validation( IMPORTING ev_err )` (COMPONENTCONTROLLER l.10318-10542). It reads the SEARCH_OUT lead row, applies ALPHA_INPUT to MATNR, and reports attribute errors on SEARCH_OUT:

| # | Check (exact SQL) | Message |
|---|---|---|
| 1 | if WERKS <> space: `SELECT matnr werks FROM mard WHERE matnr = :m` (any plant) and `SELECT matnr werks FROM marc WHERE matnr = :m AND werks = :w`. **Error if either result is empty** (i.e. no MARD storage-location record at all, or no MARC for that plant) | `Material : <matnr> not maintained in plant : <werks>` |
| 2 | MATNR initial | `Please fill the Material number` |
| 3 | `SELECT SINGLE lvorm FROM mara WHERE matnr = :m AND lvorm = 'X'`; if not found, `SELECT SINGLE lvorm FROM marc WHERE matnr = :m AND werks = :w AND lvorm = 'X'` | `Material <matnr> has been marked for deletion` |
| 4 | `SELECT SINGLE mmsta FROM marc WHERE werks = :w AND matnr = :m AND mmsta = 'BL'` | `For Material <matnr> material status BL (Block for All Transations) does not allow BOM maintenance` |
| 5 | STLAN initial | `Please fill the Usage` |
| 6 | `SELECT SINGLE schgt FROM marc WHERE werks = :w AND matnr = :m AND schgt = 'X'` | `Material <matnr> is marked as bulk material` |
| (7) | STLAN = '1': reads MARA-MTART, but the type check (only ZALB/ZERT allowed) is commented out (l.10524-10540). The "raw material (BESKZ='F' and SOBSL<>'30') can't have BOM" check is also commented out. | none |

   If ev_err = 'X', the method stops (messages already shown).
3. **In-process check** (l.2142-2215):
   ```
   matnr := ALPHA_INPUT(row.matnr) ; lv_stlnr := ALPHA_INPUT(row.stlnr)  (STNUM, 8)
   SELECT MAX( transid ) FROM /inowits/mb_mast INTO lv_transid
     WHERE matnr = :matnr AND werks = :werks AND stlan = :stlan AND stlnr = :lv_stlnr AND stlal = :stlal.
   SELECT SINGLE transid FROM /inowits/m_trans INTO lv_transid
     WHERE ( status = '02' OR status = '04' OR status = '01' ) AND app_id = 'BX' AND transid = :lv_transid.
   ```
   * If sy-subrc = 4 (no open BX request), the confirmation popup opens.
   * Otherwise: error `BOM No <stlnr> is already in process to change` (stlnr as displayed, no leading zeros).
   * Status domain `/INOWITS/TRNAS_STATUS`: 00 Saved as draft, **01 Requested, 02 Inprogress, 04 Sendback** (these block), 03 Completed, 05 Reject (allowed).
   * Only the **latest** TRANSID for that BOM key is examined, and only change requests (APP_ID 'BX') block. Open create (BC), plant-extension (BP) or mass-change (MBX) requests do NOT block a change.
4. Confirmation popup: title `BOM Change:Confirmation`, text `This will change the selected BOM Details` / `Do you want to continue ?`, Yes → `YES_CHANGE` (default), No → `NO` (empty handler).

### B.6.2 ONACTIONYES_CHANGE: load the current SAP BOM into the change buffer
1. SEARCH_OUT lead row → ALPHA_INPUT(MATNR). If there is no element: `No records has been selected`.
2. `MOVE-CORRESPONDING` SEARCH_OUT → `ls_mast1` (/INOWITS/MB_MAST structure).
3. **Authority:** `AUTHORITY-CHECK OBJECT 'ZMDM_B1' ID 'ACTVT' FIELD '01' ID 'WERKS' FIELD ls_mast1-werks`. If it fails: `You are not authorized.` (stop). (ZMDM_B1 fields: ACTVT, WERKS. ACTVT is 01 even for a change.)
4. ALPHA_INPUT(STLNR). `SELECT SINGLE * FROM mast WHERE matnr, stlan, stlnr, stlal, werks` (the result `ls_mast` is not used afterwards).
5. Read the BOM:
   ```
   CALL FUNCTION 'CSAP_MAT_BOM_READ'
     EXPORTING material = ls_mast1-matnr  plant = ls_mast1-werks
               bom_usage = ls_mast1-stlan alternative = ls_mast1-stlal
               (no valid_from/valid_to/change_no: today's state)
     TABLES    t_stpo = lt_stpo1 (STPO_API02)  t_stko = lt_stko1 (STKO_API02)  t_stpu = lt_stpu1 (STPU_API01)
     EXCEPTIONS error = 1 others = 2.   "errors ignored
   ```
6. Builds a THEAD (TDOBJECT 'BOM', TDID 'MZU', TDSPRAS 'E', TDNAME = sy-mandt && 'M' && STLNR), the BOM long-text key. **It is never used** (no READ_TEXT call).
7. STKO mapping (STKO_API02 → node STKO / /INOWITS/MB_STKO fields), with `MOVE-CORRESPONDING` first:

| STKO_API02 | → STKO field | Note |
|---|---|---|
| BASE_QUAN | BMENG | commas removed, CONDENSE |
| BASE_UNIT | BMEIN | |
| BOM_STATUS | STLST | |
| ALT_TEXT | STKTX | |
| LABORATORY | LABOR | |
| DELETE_IND | LKENZ | |
| BOM_TEXT | ZTEXT | |
| AUTH_GROUP | STLBE | |
| CAD_IND | CADKZ | |
| ID_GUID | GUIDX | |
| BOM_NO | STLNR | |
| ALE_IND | ALEKZ | |
| CREATED_ON / CREATED_BY | ANDAT / ANNAM | |
| CHANGED_ON / CHANGED_BY | AEDAT / AENAM | |
| VALID_FROM | DATUV | external format, not converted |
| BOM_GROUP | → **MAST**-EXSTL (ls_mast1) | |

   The rows are appended to `wd_comp_controller->gt_stko` and bound to node STKO.
8. STPO mapping (STPO_API02 → node STPO / /INOWITS/MB_STPO). `MOVE-CORRESPONDING` first, then:

| STPO_API02 | → STPO | | STPO_API02 | → STPO |
|---|---|---|---|---|
| ITEM_CATEG | POSTP | | COST_ELEM | SAKTO |
| ITEM_NO | POSNR | | DELIV_TIME | LIFZT |
| COMPONENT (ALPHA_INPUT) | IDNRK | | GRP_TIME | WEBAZ |
| COMP_QTY (MOVE_CHAR_TO_NUM) | MENGE | | MAT_GROUP | MATKL |
| COMP_UNIT | MEINS | | PRICE | (PREIS **not** mapped, commented 14.07.2017) |
| FIXED_QTY | FMENG | | PRICE_UNIT | PEINH |
| ITEM_TEXT1 / ITEM_TEXT2 | POTX1 / POTX2 | | CURRENCY | WAERS |
| SORTSTRING | SORTF | | PURCH_GRP / PURCH_ORG | EKGRP / EKORG |
| REL_COST | SANKA | | VENDOR | LIFNR |
| REL_ENGIN | SANKO | | VSI_NO / VSI_QTY | ROANZ / ROMEN |
| REL_PMAINT | SANIN | | VSI_SIZE1..3 | (ROMS1..3 **not** mapped) |
| REL_PROD | SANFE | | VSI_SZUNIT / VSI_FORMUL | ROMEI / RFORM |
| REL_SALES | RVREL | | DOCUMENT / DOC_TYPE / DOC_PART / DOC_VERS | DOKNR / DOKAR / DOKTL / DOKVR |
| SPARE_PART | ERSKZ | | CLASS / CLASS_TYPE | CLASS / KLART |
| MAT_PROVIS | BEIKZ | | RES_ITM_CT | POTPR |
| BULK_MAT | SCHGT | | SEL_COND | KZCLB |
| REC_ALLOWD | REKRS | | REQD_COMP / MULT_SELEC | CLOBK / CLMUL |
| COMP_SCRAP | AUSCH | | REL_HLCONF | SANVS |
| OP_SCRAP | (AVOAU **not** mapped) | | CAD_IND | CADPO |
| OP_NET_IND | NETAU | | ITM_IDENT / ITEM_GUID | ITMID / GUID |
| DISTR_KEY | VERTI | | VALID_FROM (CONVERT_DATE_TO_INTERNAL) | DATUV |
| EXPL_TYPE | DSPST | | CHANGE_NO | AENNR |
| SPPROCTYPE | ITSOB | | IDENTIFIER | IDENT |
| SUPPLYAREA | PRVBE | | BOM_NO / ITEM_NODE / ITEM_COUNT | STLNR / STLKN / STPOZ |
| ISSUE_LOC | LGORT | | RECURSIVE | REKRI |
| LEAD_TIME | NLFZT | | DEP_LINK | KNOBJ |
| OP_LEAD_TM / OP_LT_UNIT | NLFZV / NLFMV | | ALE_IND | ALEKZ |
| CO_PRODUCT | KZKUP | | VALID_TO (→internal) | DATUB, then overwritten with '99991231' (see below) |
| DISCON_GRP / FOLLOW_GRP | NFEAG / NFGRP | | CHG_NO_TO | AENRA |
| AI_GROUP / AI_STRATEG / AI_PRIO | ALPGR / ALPST / ALPRF | | CREATED_ON(→int)/CREATED_BY | ANDAT / ANNAM |
| USAGE_PROB | EWAHR | | CHANGED_ON(→int)/CHANGED_BY | AEDAT / AENAM |
| REFPOINT | RFPNT | | FLDELETE | LKENZ |
| PM_ASSMBLY | STKKZ | | | |

   Post-processing:
   * `SELECT matnr maktx FROM makt FAE lt_stpo WHERE matnr = lt_stpo-idnrk AND spras = sy-langu` gives `KTEXT`. In the same loop **DATUB = '99991231' for every item** (only executed if the MAKT select found at least one row).
   * Text items (`POSTP = 'T'`): KTEXT = POTX1.
   * `SORT BY posnr`, bind node STPO, append to `wd_comp_controller->gt_stpo`.
9. STPU (sub-items): `MOVE-CORRESPONDING` STPU_API01 → STPU element (STLTY, STLNR, STLKN, STPOZ, UPOSZ, UPMNG, EBORT, UPTXT). Collected in lt_stpu, **but never bound** to node STPU (only built). `CREATE_UI` interface method `get_stpu( lt_st_stpu )` is called with an **empty** table (its fill SELECT is commented out, l.10056-10064).
10. Node MAST is bound with `ls_mast1` (incl. EXSTL) and copied into `wd_comp_controller->gs_mast`. Node STKO is bound with lt_stko.
11. `wd_comp_controller->gv_appid = 'BX'` and `APP_ID.APP_ID = 'BX'`, then plug `CHANGE` fires, going to **V_CHG_INITIATOR** (inbound CHANGE). The BX transaction is generated later in COMPONENTCONTROLLER.SUBMIT_CHG (l.15776 `/INOWITS/M_TRANSID_GENERATE iv_app_id = 'BX'`).

## B.7 Extend / Copy to new plant: ONACTIONCOPY_TO_NEW_PLANT (l.3598) → YES_COPY_PLNT (l.10656)
* Lead row of SEARCH_OUT; if empty: `Please select a record`.
* Popup `BOM Copy: Confirmation`: `This will copy the BOM to selected Plant` / `Do you want to continue ?`. Yes → `YES_COPY_PLNT`, No → `NO`.
* YES_COPY_PLNT: ALPHA_INPUT(MATNR). MAST node ← MATNR, WERKS (source plant), STLAN, STLNR (as displayed, no leading zeros), STLAL. Fires `CREATE_PLANT`, going to **V_PLANT_MAIN** (plant selection and the BP request flow, other section). If there is no element: `No Records Selected`.
* No header_validation, no in-process check and no authority check here (they live in V_PLANT_MAIN/plnt_validation).

## B.8 Mass change entry: ONACTIONMASS_CHANGE (l.5471) → YES_PROCEED (l.10793) → YES_CHG (l.10597)
1. Popup `BOM Mass Change`: `Do you want to go for Mass Change of BOM's, Please Click 'YES' to Continue or 'No' to Cancel?`. Yes → `YES_PROCEED`.
2. YES_PROCEED: `gv_c_level = 'I'` (initiator). It opens window `W_MASS_CHG_POPUP` (title `Mass Maintainance: BOM`, yes/no buttons, `close_in_any_case = false`). Yes → `YES_CHG`, No → `NO_CHG` (closes the window). The window is stored in `wd_comp_controller->close_window`.
3. YES_CHG: reads node TABSTRIP2 (field list: SELECT, DESC, FIELDNAME, FIELD, ROLLNAME, DOMNAME) and TABSTRIP1 (SHORT_DESC, TABLES).
   * If no row has `SELECT = 'X'`: `Please select atleast one field ` (popup stays open).
   * Otherwise: `wd_comp_controller->tabname = TABSTRIP1-TABLES`, close the popup, `create_dyn_node_alv( )`, `create_dyn_node_haeder( )`, then fire `TO_MASS_CNG`, going to **V_KEYDATA_MASS_CHG** (inbound FROM_SEARCH; app id 'MBX'). The details belong to the mass-change section.

## B.9 URL launchers (no backend logic in this view)
| Action | Target WD application | URL parameters | Window title |
|---|---|---|---|
| MASS_CREATE (LBTN7) | `/INOWITS/MDM_BOM_CREATE` | none | external window |
| MLB (LBTN8) | `/INOWITS/MLB_INITIAL` | none | external window |
| MYREQUEST | `/INOWITS/MDM_DB` (MDM dashboard) | `my_req=BC` | `DashBoard` |
| MY_DRAFT | `/INOWITS/MDM_DB` | `IV_APPID=BC` | `My Drafts` |

Both use `cl_wd_utilities=>construct_wd_url` and `cl_http_server=>append_field_url`. Drafts and requests are therefore listed by the separate dashboard app from `/INOWITS/M_TRANS` (APP_ID BC, status 00 = draft). Note: both pass 'BC' only, so change (BX) requests are not filtered here.

## B.10 Navigation map (outbound plug → target; targets inferred from matching inbound plug names, since the window XML has no link list)
| Plug | Fired by | Target view / inbound |
|---|---|---|
| OUT_MAIN | WDDOINIT deep link, YES_CREATE, YES_VARIANT, ONACTIONYES, CREATE_NEW | V_MAIN.OUT_MAIN (create) |
| CHANGE | YES_CHANGE | V_CHG_INITIATOR.CHANGE |
| CREATE_PLANT | YES_COPY_PLNT | V_PLANT_MAIN.CREATE_PLANT |
| TO_MASS_CNG | YES_CHG | V_KEYDATA_MASS_CHG.FROM_SEARCH |
| TO_COMPLETE | WDDOINIT auth failure | V_COMPLETE.FROM_SEARCH |
| ALT_NEW | CREATE_ALT_NEW | V_INITIATOR.FROM_ALT_NEW |
| ALTERNATIVE | CREATE_REF_TO | V_STKO_ALT.ALTERNATIVE |
| CPY_INITIATOR | REF_ITEM, WDDOAFTERACTION (sts_flag) | V_CPY_INITIATOR.CPY_INITIATOR |
| TO_BROWSE_MAIN | never fired | V_BROWSE_MAIN.FROM_SEARCH |

---

## B.11 Dormant: Create alternative BOM (CREATE_ALTERNATIVE l.3950, CREATE_ALT_NEW l.4240)
* CREATE_ALTERNATIVE: ALPHA_INPUT on MATNR and STLNR. `SELECT SINGLE varst FROM stzu WHERE stlnr = :stlnr`.
  * If VARST = 'X': error popup `Variant BOM already exists for this material/plant/usage`.
  * Otherwise: `SELECT SINGLE MAX( stlal ) FROM mast WHERE matnr, werks, stlan`, +1, then popup `Are you sure you want to create an alternative BOM : <n> ?`. Yes → CREATE_ALT_NEW.
  * No row: `No records has been selected`.
* CREATE_ALT_NEW: ALPHA_INPUT(MATNR). MOVE-CORRESPONDING SEARCH_OUT → MAST (note: the **existing** STLAL and STLNR are passed, not the incremented number). Fires ALT_NEW, going to V_INITIATOR.
* Rule to keep if revived: **the next alternative = MAX(MAST-STLAL for matnr/werks/stlan) + 1**, and it is blocked when STZU-VARST = 'X'.

## B.12 Dormant: Create with reference (CREATE_REF_TO l.5167, REF_ITEM l.5902)
* CREATE_REF_TO: node MAT ← (MATNR, WERKS, STLAN). ALPHA_INPUT(STLNR). `SELECT * FROM stko WHERE stlnr = :stlnr` → all alternatives into node STKO_PRE. Fires ALTERNATIVE, going to V_STKO_ALT (the user picks a reference alternative). If there is no row: `No records has been selected`.
* REF_ITEM: `CSAP_MAT_BOM_READ( material = MAT-matnr, plant = MAT-werks, bom_usage = MAT-stlan, alternative = STKO_PRE-stlal )`. New alternative = `MAX(stlal) FROM mast WHERE matnr AND werks` (or matnr only when werks is empty) + 1, placed in MAST-STLAL.
  * STPO mapping as in B.6.2, but **PREIS, AVOAU, ROMS1-3 ARE mapped** and there are no date conversions.
  * STPU: POINTER 1..8 → ITEM '0010'..'0080'.
  * Binds MAST/STPO/STKO_PRE/STPU, then fires CPY_INITIATOR. If there is no element: `Please select an item to proceed`.

## B.13 Dormant: Where-used, Variant, Plant view, external SAP GUI links
* **WHERE_USED** (l.9290). The popup window `W_WHERE_USED` / view `V_WHERE_USED` table `TBL_WHERE` is bound to node STPOV_ALV:
  ```
  CALL FUNCTION 'CS_WHERE_USED_MAT'
    EXPORTING datub = sy-datum datuv = sy-datum matnr = ALPHA_INPUT(row.matnr) werks = row.werks
    TABLES wultb = lt_wultb (STPOV) equicat kndcat matcat stdcat tplcat
    EXCEPTIONS call_invalid=1 material_not_found=2 no_where_used_rec_found=3
               no_where_used_rec_selected=4 no_where_used_rec_valid=5 others=6.  "errors ignored
  ```
  Mapping STPOV → STPOV_ALV:

  | STPOV | STPOV_ALV | V_WHERE_USED column visible |
  |---|---|---|
  | LEVEL | LEVEL | yes |
  | STLAN | STLAN | yes |
  | WERKS | WERKS | yes |
  | MATNR (ALPHA_OUTPUT) | DOBJT (parent material) | yes |
  | VWALT | DSTAL (alternative) | yes |
  | POSNR | DPOSN | yes |
  | MENGE | DIMNG (component qty) | yes |
  | MEINS | MEOPO | yes |
  | BMENG | DRMNG (base qty) | yes |
  | BMEIN | BMEIN | yes |

  The window opens even when there are no hits. If no row is selected: `No Record Selected`. V_WHERE_USED.abap has no user code (l.274-302, all methods empty).
* **VARIANT** (l.9045): `SELECT COUNT(*) FROM mast WHERE matnr AND werks`. If > 1: `Multi-level BOM already exists for material <matnr>` (sic, a misnomer for "more than one alternative"). Otherwise it sets VAR_VISI-VARIENT = true and VISI_CREATE = false, VAR_MATNR-MATNR and MAST-WERKS, then popup `Variant BOM:  Confirmation` / `This will create a variant BOM`. Yes → YES_VARIANT: `gv_varient_flag = true`, then OUT_MAIN.
* **PLANT_VIEW** (l.5770): `SELECT * FROM usrobjects WHERE object_type = 'EXPLMAT'` (last materials used by... note: **not restricted to sy-uname**), then MAKT-MAKTX per material (any language). Shown in window W_PLANT_VIEW (V_PLANT_VIEW table "Previous Materials": MATNR, MAKTX, WERKS, STLAL).
* **ONACTIONYES** (l.9626, no trigger): `gv_copy_b = 'X'`, gv_copy_mat/werks/stlan ← MAST, then OUT_MAIN (copy-from-BOM create).
* **SAP GUI for HTML links** (hard-coded host `http://iwsred1.inowits.corp:8000/sap/bc/gui/sap/its/webgui/`, the vendor's dev system, so they would not work at Emami anyway):

  | Action | tcode | Prefilled fields |
  |---|---|---|
  | BOM_BROWSER | CSMB | RC29L-MATNR, RC29L-WERKS, RC29L-STLAL |
  | BOM_COMPARE | CS14 | MATNR1, WERKS1, STLAL1, STLAN1 |
  | CHANGE_DOC | CS80 | RC29N-MATNR, RC29N-WERKS, RC29N-STLAN (`~OKCODE=ENT1`) |
  | CONFIGURE | CS40 | RC29N-MATNR/WERKS/STLAL/STLAN |

  All of them use `get_element( )` of SEARCH_OUT; if there is no element: `No Records Selected`.
* **BOM compare logic**: there is none in ABAP. "BOM Comparison" only launches standard CS14 (above).

## B.14 V_DUPLICATE (duplicate-component popup): orphaned
* The view shows the text **"Note : System has identified following Component(s) as potential duplicate(s), Please proceed accordingly"** and an ALV (usage `DUPLICATE_ALV`) on mapped node `DUPLICATE` (STLAL, IDNRK, MENGE KMPMG, MEINS KMPME, DATUV, DATUB, POSTP, LGORT, TRANSID). WDDOINIT (V_DUPLICATE.abap l.173-214) only configures the ALV (filter hidden, Excel export visible).
* **Nothing in the component fills node DUPLICATE or opens window W_DUPLICATE** (grep over all sources: there is no reference outside the definitions). The "Duplicate" block in COMPONENTCONTROLLER.VALIDATION (l.~17672-17684) is an empty shell. `/INOWITS/M_TRANS-DUPLICATE` (/INOWITS/MDM_DUPLICATE, CHAR1) exists but is not set by this slice.
* **No duplicate-BOM check exists in the search/entry flow.** The only "duplicate" protections are the in-process check (B.6.1 step 3) and the MAX(STLAL)+1 logic. If the rebuild wants a duplicate check, the intended semantics (from the node structure) are: for the BOM being created, list existing alternatives/requests (TRANSID) that already carry the same component (IDNRK) with the same qty/unit/validity/item category/storage location.

## B.15 V_BROWSE_MAIN / V_BROWSE_INIT (BOM browser): orphaned
* V_BROWSE_MAIN: page "Material BOM Browser Initial Screen", inputs BOM_BROWSE-MATNR/WERKS/STLAL/CAPID, button "Start the Material BOM Browser" → DISPLAY → fires TO_BROWSE_INIT (V_BROWSE_MAIN.abap l.213-217). HELP opens the help centre.
* V_BROWSE_INIT: table on node BROWSE_STR (MATST string, TEXT OBJECT_TEXT1, WORKBENCH). **No code fills BROWSE_STR**, and V_SEARCH never fires TO_BROWSE_MAIN, so this is unreachable. Nothing to rebuild.

---

## B.16 Tables and FMs touched by this slice (all read-only; nothing is written to the DB here)
| Object | Access | Key/fields used |
|---|---|---|
| MAST | read | MATNR, WERKS, STLAN, STLNR, STLAL, ANDAT, ANNAM; MAX(STLAL); COUNT(*) |
| STZU | read | STLNR, EXSTL, ZTEXT, VARST |
| STPO | read | IDNRK (LIKE), STLTY='M', STLNR, STLKN |
| STAS | read | STLTY, STLNR, STLKN → STLAL |
| STKO | read | STLNR (dormant ref-to) |
| MAKT | read | MATNR, MAKTX, MAKTG, SPRAS 'E' / sy-langu |
| MARA | read | EXTWG; LVORM; MTART |
| MARC | read | MATNR+WERKS existence, LVORM, MMSTA='BL', SCHGT |
| MARD | read | MATNR existence (any plant) |
| T001W | read | WERKS → NAME1 |
| PA0105 / PA0001 | read | USRID=sy-uname → PERNR → KOSTL → default plant |
| USROBJECTS | read | OBJECT_TYPE='EXPLMAT' (dormant) |
| /INOWITS/MB_MAST | read | key MANDT, TRANSID(NUMC10), MATNR, WERKS, STLAN, STLNR(STNUM), STLAL; MAX(TRANSID) |
| /INOWITS/M_TRANS | read | key MANDT, TRANSID, APP_ID(CHAR6); STATUS NUMC2 (00 draft, 01 requested, 02 in progress, 03 completed, 04 send back, 05 reject) |
| CSAP_MAT_BOM_ITEM_SELECT | FM | search validity filter |
| CSAP_MAT_BOM_READ | FM | change load (B.6.2), ref-item (B.12) |
| CS_WHERE_USED_MAT | FM | dormant where-used |
| CONVERSION_EXIT_ALPHA_INPUT/OUTPUT, CONVERT_DATE_TO_INTERNAL/EXTERNAL, MOVE_CHAR_TO_NUM | FM | formatting |
| Auth objects | | ZMDM_B2 (ACTVT 01) app entry; ZMDM_B1 (ACTVT 01, WERKS) change entry |

App IDs seen: BC = BOM create, BX = BOM change, BP = plant extension/copy, MBX = mass change.
Live counts in EDS /INOWITS/M_TRANS (for orientation): BC 00:1, 01:49, 03:84, 04:2, 05:31; BX 01:18, 03:38, 04:2, 05:18; BP 01:18, 03:30, 05:9.

## B.17 Known bugs/quirks to decide on during the rebuild
1. Upper-casing the whole WHERE string breaks ZTEXT matching for lower-case BOM texts.
2. `%` is rejected by the special-character check; only `*` works as a wildcard.
3. S2/S3/S5/S6 silently ignore the material-description (q3) filter. S5 drops all MAST filters except MATNR and uses odd OR precedence. The component-only search (S6) exits without a message when there is no hit.
4. COMP_DESC (hidden) is searched as a component number.
5. Enrichment carries MAKTX/WTEXT/EXTWG over from the previous row when there is no hit.
6. The in-process check only considers the latest TRANSID and only APP_ID 'BX'.
7. In the change load, PREIS/AVOAU/ROMS1-3 are deliberately not copied, all item DATUB become 99991231, and STPU is read but never bound.
8. ANNAM is not a search filter even though it is in the empty-check.
9. The where-used/variant/alternative/browser/duplicate features are coded but unreachable.

---

# C. Initiator / creation side of `/INOWITS/MB_CREATION_PROC` (ZMDM_BOM "BOM Master")

Scope: views `V_MAIN`, `V_INITIATOR`, `V_INITI_RESUB`, `V_CPY_INITIATOR`, `V_CHG_INITIATOR`,
`V_BOM_GP_MAIN`, `V_BOM_GP_INIT`, `V_ALTTEXT`, `STZU_TEXT`, `V_STKO_ALT`, `V_COMPLETE`, `EMPTYVIEW`,
plus the component-controller methods these views call (`submit`, `simulate`, `emami_validation`,
`save_mlb_ztable`, `update`, `submit_chg`, `create_comm`, `get_plant`, `copy_sel_varient`,
`varient_bom_validation`, `get_var_bom_details`, `get_transaction`) because the staging-table writes
live there.

Source files (line numbers below refer to these exact files):
`docs/bom-source/mb_creation_proc/<VIEW>.abap` and
`.../wd/src/COMPONENTCONTROLLER.abap` (abbreviated **CC**). External objects were read with
`adt.sh`: `/INOWITS/CL_WF` (`bom-source/shared_fm/cl_wf.abap`), `/INOWITS/M_TRANSID_GENERATE`,
`/INOWITS/BOM_BDC`, `/INOWITS/P_ALERT` (`bom-source/shared_fm/`), CRUD classes (`bom-source/abap/cl_*_crud.abap`).
Only active code is described; large commented-out blocks are called out where they matter.

---

## 0. TL;DR for the rebuild

1. **Key-data screen (`V_MAIN`)**: user enters MATNR, WERKS (defaulted from HR cost centre), STLAN,
   optional EXTWG. On *Create* it runs: authority check `ZMDM_B2` -> description lookup -> validations
   (material/plant exists, not deletion-flagged, MMSTA <> 'BL', not bulk (SCHGT), workflow role exists
   in `/INOWITS/WF_ROLE` for app `BC`, MTART, STLAN) -> computes **next alternative** = max(STLAL in MAST,
   STLAL in open staging request) + 1 -> blocks if a variant BOM exists (STZU-VARST='X') or if the
   configured max alternative count (`/INOWITS/MDM_KEY` app `BC` field `STLAL`) is reached -> confirm popup -> `V_INITIATOR`.
2. **Item entry (`V_INITIATOR`)**: header shown read-only; editable header fields are EXSTL, STKO-ZTEXT
   (BOM text), STKO-STKTX (alt text), long texts via popups. **Items, sub-items, documents, MLB buffer are
   rendered and validated by the embedded component `/INOWITS/MB_CREATE_UI`** (usage `CREATE_UI`),
   not by this component. 17 blank item rows (POSNR 0010..0170) pre-created; 5 blank DRAD rows.
3. **Submit**: `CREATE_UI->validation_all()` + `simulate()` (CS01 BDC dry run + "artwork present" check for
   PKGN components) + `emami_validation()` (Emami FERT/WIP/FRT2 consumer-scheme rules, STLAN=1 only)
   -> confirm -> `/INOWITS/CL_WF=>start( iv_simulate='X')` -> `submit()` (new TRANSID; writes
   `/INOWITS/MB_MAST`, `MB_HEAD`, `MB_STPO`, `MB_STPU`, `MB_STKO`, `MB_DRAD`) -> `/INOWITS/CL_WF=>start` for
   real (app `BC`, gen_type=MARA-MTART, gen_field=STLAN, gen_field2=EXTWG) -> comments + DMS attachments
   keyed by TRANSID -> `/INOWITS/P_ALERT` mail (template `/INOWITS/P_MDM_B`) -> completion view.
4. **Save as draft**: same `submit()` (new TRANSID each time!), then `UPDATE /INOWITS/M_TRANS SET status=' '`;
   no workflow; mail to a hard-coded address.
5. **Resubmit (`V_INITI_RESUB`)** after send-back: reload staging data by TRANSID via CRUD `read`, user edits,
   Submit -> `update( iv_status='SUBMIT', iv_process='CREATION')` (rewrites staging, `CL_WF=>complete` on
   the workitem) -> mail.
6. **Change (`V_CHG_INITIATOR`)**: app id `BX`, `submit_chg()` (own TRANSID, plant list to `/INOWITS/BOM_PNT`,
   NUMBER_GET_NEXT `/INOWITS/N` for STLKN), WF start app `BX`.
7. **No CREATE_TEXT/SAVE_TEXT, CAD_CREATE_BOM_WITH_SUB_ITEMS, CSAP_* (except a read), CP_CHK_DIMENSION or
   CS_RC_* call exists in the initiator views.** Those run at final approval/posting in CC
   (`bapi_update`, `BAPI_OLD`, `bapi_update_mlb`, `bapi_chg_update`) - see section 13 for pointers.
8. No config adapter / personalization / dynamic visibility API is used in these views; visibility is
   driven purely by context attributes (`BTN_VISI`, `VISIBILITY`, `VAR_VISI`, `VISIBLE`).

---

## 1. Navigation / roadmap

| View | Inbound plugs | Outbound plugs (fired in code) | Roadmap STEP set |
|---|---|---|---|
| V_MAIN | FROM_INITIATOR, MAIN_INIT, OUT_MAIN (all just set STEP) | MAIN_OUT (on YES of create confirm, V_MAIN.abap 3087-3089), SEARCH (YES_CANCEL, 3110), TO_VARIENT (COPY_SEL_VARIENT, 1990) | `RD_KEY_DATA_CP` (415, 1729, 1741, 1753) |
| V_INITIATOR | MAIN_OUT, OUT, FROM_ALT_NEW, FROM_VARIENT | BACK (YES_BACK 3086), COMPLETE (YES 2757, YES_SAVE 3199) | `RD_EQUI_INIT_CP` (786-789, 1829, 1980, 1992) |
| V_INITI_RESUB | MAIN_OUT (empty) | COMPLETE_REV (YES 3691, YES_REJECT 4048, YES_SENT 4219, TIMER 3265) | `RD_EQUI_INIT_CP` (870) |
| V_CPY_INITIATOR | CHANGE, CPY_INITIATOR (both empty) | COMPLETE (declared; never fired - popups only) | `RD_EQUI_INIT_CP_CP` (698) |
| V_CHG_INITIATOR | CHANGE | BACK (2810), COMPLETE (2480, 2914) | `RD_EQUI_INIT_CP_CP` (761, 1520) |
| V_STKO_ALT | ALTERNATIVE (empty) | TO_SEARCH (BACK 523), CPY_INITIATOR (REFERENCE_ITMS 854) | - |
| V_BOM_GP_MAIN | - | TO_BOM_GP_INIT (DISPLAY 334) | - |
| V_COMPLETE | COMPLETE, FROM_MASS_CHG, FROM_SEARCH | - | - |

Roadmap step ids in V_MAIN XML: `RD_SEARCH_CP`, `RD_KEY_DATA_CP`, `RD_CUST_INIT_CP`, `RD_CUST_REV_CP`, `RD_CUST_APP_CP`.
In V_INITIATOR XML: `RD_EQUI_INIT_CP_CP`, `RD_EQUI_INIT_CP_CP_1`, `RD_EQUI_INIT_CP`, `RD_EQUI_REV_CP`, `RD_EQUI_APP_CP`. Pure UI.

`V_INITIATOR.wddoinit` sets `wd_comp_controller->gv_level = 'I'` (V_INITIATOR.abap 778) - "I"nitiator level flag used elsewhere.

---

## 2. Screen fields

### 2.1 V_MAIN (key data / "Create BOM" entry)  - context node `MAST` type `/INOWITS/MB_MAST`

| UI element | Bound to | Editable | Notes |
|---|---|---|---|
| TC_INIT_MATNR | MAST.MATNR | yes, ON_ENTER->ENTER | required (STATE=01) |
| INP_MATTEXT | TEXT.MAKTX | RO | from MAKT, SPRAS='EN' |
| TC_INIT_WERKS | MAST.WERKS | yes, ON_ENTER | required; default = `gv_werks` (see 2.1.1) |
| INP_PLTEXT | TEXT.WTEXT | RO | T001W-NAME1 |
| TC_INIT_STLAN | MAST.STLAN | yes, ON_ENTER | required |
| INP_BOMTEXT | TEXT.ANTXT | RO | T416T-ANTXT, SPRAS='EN' |
| TC_INIT_STLAL | ALT.STLAL | RO, invisible (VISIBLE=01) | |
| TC_INT_EXTWG | MAST.EXTWG | yes, ON_ENTER | optional; drives WF gen_field2 |
| INP_EXMGTEXT | TEXT.EWBEZ | RO | TWEWT-EWBEZ, SPRAS='EN' |
| BTN_CANCEL | action CANCEL | | |
| BTN_CREATE | action GOTO | visible = VAR_VISI.VISI_CREATE | main entry |
| BTN_VAR ("Create Variant of..") | VAR_ENABLE | invisible (VISIBLE=01) | variant BOM path |
| GRP_VAR / IP_VAR_MATNR | VAR_MATNR.MATNR | | variant source material; BTN_YES->YES_VARIENT, BTN_NO->NO_VARIENT |
| BTN_COPY / VC_STPO | COPY_SEL_VARIENT | visible = VAR_VISI.VISI_TABLE | item table of variant source (embedded) |

#### 2.1.1 Default plant (`V_MAIN.wddoinit`, 400-427 -> CC `get_plant` 9639-9664)
```
SELECT SINGLE pernr FROM pa0105 WHERE usrid = sy-uname.
SELECT SINGLE kostl FROM pa0001 WHERE pernr = <pernr> AND endda >= sy-datum AND begda <= sy-datum.
SHIFT kostl LEFT DELETING LEADING '0'.  gv_werks = kostl+0(4).
```
Set into MAST-WERKS only if `gv_copy_b = false` AND `gv_varient_flag = false` (421-427).

#### 2.1.2 Copy mode (`V_MAIN.wddomodifyview` 514-569)
If `gv_copy_b = 'X'` (set by the search screen, other slice) and first_time: reads node `SEARCH_OUT`
(fields MATNR, MAKTX, WERKS, WTEXT, STLAN, STLNR, STLAL, ANDAT, ANNAM, EXTWG). If >1 row selected ->
error **'Select Only Single Line for BOM Copy'** (533). Otherwise the selected (or last) row is
MOVE-CORRESPONDING into MAST (MATNR alpha-input) and texts are filled. Else branch (630-711) just sets
`gv_flag='X'` and fills descriptions.

### 2.2 V_INITIATOR (create item screen) and its clones

Header block (all read-only except where noted). Same layout in V_INITI_RESUB, V_CPY_INITIATOR, V_CHG_INITIATOR.

| UI element | Bound to | Editable |
|---|---|---|
| TC_MAST_MATNR / INP_MATTEXT | MAST.MATNR / TEXT.MAKTX | RO |
| TC_MAST_WERKS / INP_PLTEXT | MAST.WERKS / TEXT.WTEXT | RO |
| TC_MAST_STLAL | MAST.STLAL | RO |
| TC_MAST_STLAN / INP_USAGE | MAST.STLAN / TEXT.ANTXT | RO |
| TC_MAST_TETYP / INP_TETYP_T | MAST.TETYP / TEXT.TETYP_T | RO ('' Simple, 'M' Multiple, 'V' Variant) |
| TC_MAST_EXSTL | MAST.EXSTL (BOM group) | **editable** |
| TC_TEXT_ZTEXT + link LTA_BOM | STKO.ZTEXT (BOM text, 1st line) + popup W_BOMTEXT | **editable** |
| TC_TEXT_STKTX ("Alt text") + link LTA_ABOM | STKO.STKTX + popup W_ALTTEXT | **editable** |
| TC_MAST_EXTWG / INP_EXTWGTEXT | MAST.EXTWG / TEXT.EWBEZ | RO (not in RESUB/CPY) |
| VI_ADD, VI_HEADER (visible=VISIBILITY.HEADER), VI_STPO, VC_MLB, VI_ATTACH, VI_COMMENT | view containers | embedded component views (CREATE_UI items/MLB, attachment, comments) |
| LTA_DETAILS "Show Document and Quantity View" / HIDE | DETAILED_VIEW / COLLAPSE | toggles |
| Buttons | BACK, SAVE ("Save as Draft"), SUBMIT | |

V_INITI_RESUB extras: TC_TRANSID_TRANS_ID (TRANSACTION.TRANS_ID, ON_ENTER->GET_DATA), buttons SAVE/SEND_BACK/REJECT
(all VISIBLE=01 = invisible), SUBMIT, a TIMED_TRIGGER `TIMER` (enabled=VISIBLE.TIMER).
V_CHG_INITIATOR extras: PNT_SEL "Plant Selection" (PLANT_SELECTION), SAVE invisible.

Context node `STPO` (V_INITIATOR.abap 136-288) = all `/INOWITS/MB_STPO` fields + UI helpers
`TABLE_POPIN, FLAG, UPOSZ, UPMNG, EBORT, UPTXT, ITEM, ITEM_TEXT, AUSKZ, READ_QTY, ITEM_READ, ICON, TOOLTIP, OLD_MATNR`.
Node `STPU` (295-309) = `/INOWITS/MB_STPU` + `ITEM, SITEM, READ_ITEM`. Node `STKO` (90-128) = `/INOWITS/MB_STKO`.
Node `BOMTEXT` = `BOM_TEXT`, `ALTER_TEXT` (strings). Node `DRAD` = `/INOWITS/MB_DRAD`. Node `MESSAGE-MSGTY` = completion text.

### 2.3 Long-text popups
| Popup | View | Bound | Write-back on modify |
|---|---|---|---|
| W_BOMTEXT | STZU_TEXT | TE_TEXT = BOMTEXT.BOM_TEXT (TEXT_EDIT, multi-line) | `STZU_TEXT.wddomodifyview` 204-241: split BOM_TEXT at newline, **first line -> STKO-ZTEXT** |
| W_ALTTEXT | V_ALTTEXT | TE_TEXT_CP = BOMTEXT.ALTER_TEXT | `V_ALTTEXT.wddomodifyview` 201-239: first line -> **STKO-STKTX** |

Before opening, if BOMTEXT is empty it is prefilled from STKO-ZTEXT / STKO-STKTX (V_INITIATOR.abap 2163-2173, 2031-2041).
Full text is persisted in staging as `MB_STKO-BOM_LTEXT` (= BOMTEXT-BOM_TEXT) and `MB_STKO-BOM_ALTEXT` (= BOMTEXT-ALTER_TEXT) (CC 15696-15697).

---

## 3. V_MAIN validations (exact messages)

Order on **Create (GOTO)** (`V_MAIN.onactiongoto` 2014-2227):
1. `auth_check` (911-964) - exit if error.
2. `description` (966-1492) - fills texts, sets `gv_flag`.
3. `validation` (1498-1714) - sets `ev_err`.
4. If no error and `gv_flag='X'`: alternative determination + popups.

### 3.1 `auth_check` (V_MAIN.abap 911-964)
Only if WERKS not initial: `SELECT SINGLE mtart FROM mara WHERE matnr = MAST-MATNR`, then
```
AUTHORITY-CHECK OBJECT 'ZMDM_B2' ID 'ACTVT' FIELD '01' ID 'MTART' FIELD lv_mtart ID 'STLAN' FIELD MAST-STLAN.
```
Fail -> attribute error on MTART: `'You are not Authorized for the given material type' <MTART> 'and BOM usage' <STLAN>` (space separated).

### 3.2 `description` (966-1492) - field messages (attribute errors), `gv_flag` cleared on error
| Condition | Message | Attr |
|---|---|---|
| MATNR given, MAKT(SPRAS 'EN') not found | `Please enter the correct Material number` | MATNR |
| WERKS given, T001W not found | `Please enter the correct plant` | WERKS |
| WERKS empty | `Please enter Plant` | WERKS |
| STLAN given, T416T(EN) not found | `Please enter the correct BOM usage` | STLAN |
| STLAN empty | `Please enter the BOM usage` | STLAN |
| MAST element missing | `Please enter Mandatory fields` (report_error_message) | - |
| MATNR+WERKS, no MARC row | `'Material ' <MATNR> 'does not maintained in plant ' <WERKS>` then EXIT | MATNR |
| EXTWG given and MARA-EXTWG of the material is initial | `Ext. Matl Group Not Mantained For This Material number` (clears EWBEZ, gv_flag) | EXTWG |
| EXTWG given and MARA-EXTWG filled | EWBEZ = TWEWT-EWBEZ (EXTWG = entered value, SPRAS 'EN'); note: the entered EXTWG is **not** compared to MARA-EXTWG | - |

### 3.3 `validation` (1498-1714)
| # | Check | Message | Attr |
|---|---|---|---|
| a | WERKS<>' ': `SELECT matnr werks FROM mard WHERE matnr` (any plant!) and `FROM marc WHERE matnr AND werks`; if either empty | `'Material : ' <MATNR(alpha out)> ' not maintained in plant : ' <WERKS>` | MATNR |
| b | MATNR initial | `Please fill the Material number` | MATNR |
| c | MARA-LVORM='X' or MARC-LVORM='X' (matnr,werks) | `'Material' <MATNR> 'has been marked for deletion'` | MATNR |
| d | MARC-MMSTA = 'BL' | `'For Material' <MATNR> 'material status BL (Block for All Transations) does not allow BOM maintenance'` | MATNR |
| e | STLAN initial | `Please fill the Usage` | STLAN |
| f | MARC-SCHGT = 'X' | `'Material' <MATNR> 'is marked as bulk material'` | MATNR |
| g | `SELECT SINGLE * FROM /inowits/wf_role WHERE app_id='BC' AND gen_type=<MARA-MTART> AND gen_field=<STLAN>` not found | `Workflow not maintained for this combination` | MATNR |

(MARC-BESKZ/SOBSL is read at 1584-1592 but the IF body is empty - no check.)

### 3.4 Alternative determination / duplicate BOM (onactiongoto 2087-2223)
```
SELECT SINGLE stlnr stlal FROM mast INTO (lv_stlnr, lv_stlal)
  WHERE matnr=MAST-MATNR AND werks=MAST-WERKS AND stlan=MAST-STLAN
    AND stlal = ( SELECT MAX( stlal ) FROM mast WHERE matnr/werks/stlan same ).
SELECT MAX( transid ) FROM /inowits/m_trans INTO lv_transid
  WHERE app_id = 'BC' AND ( status <> '03' AND status <> '05' ).     "03 Completed, 05 Reject
SELECT MAX( stlal ) FROM /inowits/mb_mast INTO lv_stlal1
  WHERE transid = lv_transid AND matnr/werks/stlan same.
IF numc2(lv_stlal1) > numc2(lv_stlal) -> lv_stlal = lv_stlal1.
```
(Caveat for rebuild: only the single newest open BC transaction is inspected, not all open ones - a bug; a correct rebuild should check all open requests in `/INOWITS/MB_MAST` joined to `/INOWITS/M_TRANS` status NOT IN ('03','05').)

Max alternative count: `SELECT SINGLE key_value FROM /inowits/mdm_key WHERE app_id='BC' AND field='STLAL'`.
If found and current max >= key_value: error `'Alternative BOM maximum version count is' <n> '. can`t create new version'` and EXIT.
(On EDS client 900 there is **no** `/INOWITS/MDM_KEY` row for BC, so this check is inactive there.)

Variant BOM block: if current max STLAL = 1: `SELECT SINGLE varst FROM stzu WHERE stlnr = lv_stlnr`; if `'X'` popup
error (title `Error`) `Variant BOM already exists for this Material/Plant/Usage` and EXIT (V_MAIN.abap 2154-2179).

Then `ADD 1 TO lv_stlal`; `gv_stlal = lv_stlal` (component attribute, later read by V_INITIATOR.wddoinit 1032). Confirm popup:
- STLAL > 1: `BoM already exist for this Material/Plant/Usage. Are you sure you want to create Alternative <n> ?`
- else: `Are you sure you want to create BOM for the Alternative <n> ?`
Title `BOM: Confirmation`; YES -> `onactionyes` -> fire MAIN_OUT -> V_INITIATOR.

So a **duplicate BOM is never rejected**; an existing BOM leads to a new alternative.

### 3.5 Other V_MAIN actions
- **ENTER** -> `description()` only.
- **CANCEL** -> confirm "This will navigate to search screen / Do you want to continue ?" -> YES_CANCEL (3091-3267): `gv_varient_flag=false`, VAR_VISI-VISI_CREATE='X', fire SEARCH, invalidate MAST and set MAST-STLAN = '1' (default usage), invalidate TEXT.
- **Variant BOM** (VAR_ENABLE -> VAR_VISI-VARIENT='X'; YES_VARIENT 3269-3313): `varient_bom_validation` (CC 18918-19063):
  | Check | Message |
  |---|---|
  | VAR_MATNR initial | `Please enter varient BOM` |
  | not in MARA | `Please enter valid Material Number` |
  | no MAST row for VAR_MATNR (any plant) | `BOM not found for this material/plant/usage` |
  | VAR_MATNR not in MARC for MAST-WERKS | `Material <var> not maintained in plant <werks>` |
  | target MATNR already has >1 MAST row in WERKS | `Multi-level BOM already exists for material <matnr>` |
  | MARA-MEINS differ | `Base unit of measure ( <target> / <source> ) for the materials are different` |
  Then STPO_ROW_SLE-SELMODE = 04 (multi), VAR_BOM_BTN='X', VAR_VISI VARIENT/VISI_TABLE='X', `get_var_bom_details` (CC 10133-10316): reads MAST of VAR_MATNR (same STLAN/WERKS), all STKO, STPO where STLKN in STAS (all alternatives!), MAKT texts into KTEXT, STPU; pushes STPU to `CREATE_UI->get_stpu`, binds STPO.
  **COPY_SEL_VARIENT** (CC `copy_sel_varient` 7574-7613): selected STPO rows -> `gt_stpo_var` (type `/INOWITS/MB_STPO`), rebind, `CREATE_UI->copy_disp_to_buffer( iv_matnr )`; fire TO_VARIENT. In V_INITIATOR `handlefrom_varient` (1941-1969): MAST-TETYP='V', TEXT 'Variant BOM', STPO := gt_stpo_var.
- **NO_VARIENT**: hides variant group.

---

## 4. V_INITIATOR.wddoinit (709-1664) - initial data

| Step | Code | Detail |
|---|---|---|
| 1 | 778 | `gv_level = 'I'` |
| 2 | 786-799 | STEP='RD_EQUI_INIT_CP'; BTN_VISI SHOW='X', HIDE='' |
| 3 | 802-806 | 5 blank rows appended to DRAD |
| 4a (copy) | 808-880 | if `gv_copy_b='X'` and MAST-STLAL filled: `SELECT SINGLE * FROM mast WHERE matnr=gv_copy_mat AND werks=gv_copy_werks AND stlan=gv_copy_stlan AND stlal=MAST-STLAL`; if found: `SELECT * FROM zbomact WHERE matnr/werks/stlan/stlal = mast`; then `SELECT * FROM stpo INTO CORRESPONDING FIELDS WHERE stlty='M' AND stlnr=bomact-stlnr AND stlkn=bomact-stlkn`, SORT BY stlkn. If no MAST row: same, but key from node SEARCH_OUT (MATNR alpha-input, WERKS, STLAN, STLAL). ZBOMACT = DB view joining MAST/STKO/STAS/STPO/MARA/MAKT (active items of an alternative). |
| 4b (new) | 882-906 | 17 rows: POSNR = 0010,0020,...0170 (numc4 then ALPHA_OUTPUT), ITEM = ITMID = 1..17. (POSTP not defaulted.) |
| 5 | 925-927 | bind DRAD, STPO, STPU (STPU empty) |
| 6 | 930-985 | TEXT: MAKTX (MAKT, **no language filter**), WTEXT (T001W-NAME1), ANTXT (T416T SPRAS 'EN') |
| 7 | 988-1014 | BOM group default: `SELECT SINGLE stlnr FROM mast WHERE matnr, werks` then `SELECT SINGLE exstl FROM stzu WHERE stlnr AND wrkan = werks` -> MAST-EXSTL |
| 8 | 1016-1018 | MAST-TRANSID = gv_trans |
| 9 | 1032-1067 | STLAL = `gv_stlal` (from V_MAIN). If STLAL <> '1' -> TETYP='M', TETYP_T 'Multiple BOM'; else TETYP=' ', 'Simple BOM' |
| 10 | 1203-1227 | comment component `call_init( iv_app_name='BC', iv_object_id=' ', iv_width='768')`; attachment `call_init( 'BC', '', sy-uname, '800')` |

`wddomodifyview` first_time (1666-1758) re-inits both with **iv_app_name = 'BOM'** (this is the value that wins; all later update/attach calls use 'BOM').

`wddobeforeaction` (684-704): for actions SUBMIT and SAVE, `CREATE_UI->copy_disp_to_buffer( )` - flushes the item UI of the used component into its buffer before the action handler runs.

`handlefrom_alt_new` (1767-1939) - entry "create a new alternative with reference to previous": takes MAST, `stlal - 1`, STLNR alpha-input; reads MAST, `STKO WHERE stlnr AND stlal`, `STPO WHERE stlnr AND stlkn IN (SELECT stlkn FROM stas WHERE stlnr AND stlal)`, MAKT texts (SPRAS sy-langu) into STPO-KTEXT, STPU same way; `CREATE_UI->get_stpu( lt_st_stpu )`; binds STPO. (STKO is selected into a table but `ls_stko` is never filled, so the header is not copied - bug.) Error `No records has been selected` if no MAST element.

---

## 5. Submit path (create) - V_INITIATOR

### 5.1 `onactionsubmit` (2343-2447)
```
lv_gv_flag1 = CREATE_UI->validation_all( ).                       "item/sub-item/document validations (other component)
wd_comp_controller->simulate(          IMPORTING lv_error ).      "CC 15162-15306
wd_comp_controller->emami_validation(  IMPORTING lv_error = lv_errors ). "CC 8358-8585
IF lv_gv_flag1 = 'X' AND lv_error IS INITIAL AND lv_errors IS INITIAL.
  gv_m_comm->is_filled( ) - result ignored (mandatory-comment check is commented out)
  popup 'Do you want to Submit the Request,Please click YES to Continue No to Cancel?' title 'Submit:  Confirmation'
  YES -> ONACTIONYES, NO -> ONACTIONNO (empty)
```

### 5.2 `simulate` (CC 15162-15306)
1. **Artwork check** for packaging components:
   `SELECT idnrk FROM zbomact FOR ALL ENTRIES IN stpo WHERE idnrk = stpo-idnrk AND matkl <> '311' AND matkl <> '214' AND mtart = 'PKGN'`
   (i.e. component already used in some BOM, MTART PKGN, MATKL not 311/214).
   For these, `SELECT instid_a, instid_b FROM srgbtbrel WHERE instid_a = <idnrk>` (GOS links of the material),
   take the **last 17 chars** of INSTID_B, then `SELECT FROM sood WHERE objtp = b+0(3) AND objyr = b+3(2) AND objno = b+6(12) AND objdes = 'SPEC'`.
   If no SRGBTBREL link or no SOOD 'SPEC' document -> error `| Artwork not present for <IDNRK> |`, lv_error='X'.
   (Note the READ uses `objno = b+5(12)` while the SELECT uses `+6(12)` - offset bug; rebuild with one consistent offset: SOOD key is OBJTP(3) OBJYR(2) OBJNO(12) = INSTID_B+0(3), +3(2), +5(12).)
2. **CS01 dry run**: for each STPO row with IDNRK: MOVE-CORRESPONDING to `/INOWITS/BOM_YPP_TEMP` + MATNR/WERKS/STLAN/STLAL from MAST;
   `CALL FUNCTION '/INOWITS/BOM_BDC' EXPORTING iv_simulate='X' TABLES lt_tab, et_return`.
   Every `et_return` row with MSGTYP='E' -> `report_error_message( ls_return-log )`, lv_error='X'.

   `/INOWITS/BOM_BDC` (ext/bom_bdc.abap): BDC on **CS01** mode 'N' update 'L': screen SAPLCSDI 0100 (RC29N-MATNR/WERKS/STLAN/STLAL/AENNR), 0110 (RC29K-STLST='3'), 0111, then per item on 0140 rows (`RC29P-IDNRK(n)`, `MENGE(n)` (condensed), `MEINS(n)`, `POSTP(n)`, `SORTF(n)`; page down `=FCNP` every 15 rows), item detail screens 0130/0131 (L/R: RC29P-SANKA='X'; D: MENGE='1', SANFE='X'); at end `=KALL` -> 2110; with iv_simulate='X' no `=FCBU` (save) is sent. Messages collected (C9/009 -> 'Material not found in specified Plant'), E-type returned in `/INOWITS/MAT_STS` (MATNR, WERKS, MSGTYP, LOG).
   `/INOWITS/BOM_YPP_TEMP` fields: MATNR, WERKS, PLANT, STLAN, STLAL, DATUV, STLBE, AETXT, EXSTL, MEINS, AENNR, POSTP, IDNRK, MENGE, BMENG, SORTF.

### 5.3 `emami_validation` (CC 8358-8585) - only when MAST-STLAN = 1
Messages are from class ZEMAMI (texts read from T100):
| Msg | Text |
|---|---|
| E575 | Emami Msg! 'FERT' Material cannot be included in BOM! |
| E572 | Emami Msg! Only 1 'WIP' Material allowed in Consumer Scheme! |
| E573 | Emami Msg! Only 1 'FRT2' Material allowed in Consumer Scheme! |
| E522 | Emami Msg! Material with 'A' indicator not present in Consumer Scheme! |
| E521 | Emami Msg! Material with 'C' indicator not present in Consumer Scheme! |
| E574 | Emami Msg! More than 2 'FRT2' Material allowed in Consumer Scheme! |
| E566 | Emami Msg! Material with 'A' indicator not in FRT2 Consumer Scheme! |

Logic:
- `lt_mara` = MARA (MATNR, MTART, ZBUSINESS) of all STPO-IDNRK.
- Company codes of plant: `SELECT bukrs FROM t001k WHERE bwkey = WERKS`. If any is 9000/9020/1020/1030 -> **skip everything**.
- `lv_andat` = STKO-ANDAT of (STLNR from STPO rows, STLAL of MAST), else sy-datum. All rules only if `lv_andat > '20181219'`.
- If any component MTART='FERT': header MARA-ZBUSINESS read; if WERKS+0(2) <> 'DP' and ZBUSINESS <> '03' -> E575.
- If ZBUSINESS <> '03' (and andat cond.):
  - WIP and FRT2 both present: count WIP > 1 -> E572; count FRT2 > 1 -> E573; WIP component must be on an item with ERSKZ='A' else E522; FRT2 component must have ERSKZ='C' else E521.
  - WERKS+0(2) <> 'DP' and no WIP but FRT2 present: count FRT2 < 2 -> E574 (message text says "More than 2 ... allowed" but the rule is "at least 2 FRT2 required"); at least one FRT2 item with ERSKZ='A' else E566.
- If ZBUSINESS = '03' (export): WIP count > 1 -> E572.
(ERSKZ = spare-part indicator field reused as Emami "scheme indicator".)

### 5.4 `onactionyes` (2449-3056) - create submit
| Step | Line | Detail |
|---|---|---|
| read MAST | 2514-2531 | WERKS, MATNR, full MAST |
| STKTX | 2537-2543 | STKO-STKTX |
| WF keys | 2545-2576 | `lv_gen_type = MARA-MTART(matnr)`; `lv_gen_field = MAST-STLAN`; `lv_gen_field2 = MAST-EXTWG` |
| WF simulate | 2578-2588 | `/INOWITS/CL_WF=>start( iv_app_id='BC', iv_gen_type, iv_gen_field, iv_gen_field2, iv_trans_id = lv_trans (still EMPTY here), iv_workitem_text (empty), iv_simulate='X' ) IMPORTING et_message` |
| on WF error | 2759-2786 | popup title `Error`, lines = et_message-line where msg_type='E'. Nothing is saved. Possible texts from CL_WF: 'Application ID is required', 'Workflow ID does not exist', 'Please maintain Approver role', 'Workflow not maintained for this combination', 'Please maintain Role Assignment details' (text symbols 002/003/008/009/010) |
| save staging | 2596 | `wd_comp_controller->submit( )` (section 6) |
| trans id | 2598-2612 | lv_trans = gv_trans; leading zeros stripped |
| WI text | 2614-2619 | `'BOM Creation - Material' <matnr alpha-out> ',Plant' <werks> ', Usage' <stlan> ', alternate' <stlal> ': Trans ID' <trans> 'is waiting for review'` (SEPARATED BY space) |
| WF start | 2630-2641 | `/INOWITS/CL_WF=>start( iv_app_id='BC', same gen keys, iv_trans_id=lv_trans, iv_workitem_text, iv_simulate=' ' ) IMPORTING ev_initiator_mail_id, et_mail_id` |
| receivers | 2643-2650 | every et_mail_id + initiator mail -> `/INOWITS/P_ALERT_AGENT-RECIEVER` |
| comments | 2656-2668 | `comment->read( IMPORTING comments = lv_comm )`; `gv_m_comm->update( iv_app_name='BOM', obj_id = lv_trans )` |
| attachments | 2670-2677 | `gv_m_attach->attach_dms( iv_app_name='BOM', iv_key=' ', iv_is_final=' ', iv_object_id=lv_trans, iv_username=sy-uname )`; `invalidate()`; `set_read( iv_read='-' )` |
| mail | 2679-2731 | see 5.5 |
| completion | 2736-2757 | MESSAGE-MSGTY = `Bill of Material Creation Request has been raised successfully.Reference Transcation ID is <trans>`; gv_trans = lv_trans; fire COMPLETE -> V_COMPLETE shows it + "Please close the window  and proceed" |

### 5.5 Mail `/INOWITS/P_ALERT` (create submit)
`CALL FUNCTION '/INOWITS/P_ALERT' EXPORTING iv_alert_template='/INOWITS/P_MDM_B' iv_subject='Bill of Material Creation' TABLES it_reciever_detail (field RECIEVER) it_key_value (OBJECT_KEY, OBJECT_VALUE)`

| OBJECT_KEY | OBJECT_VALUE |
|---|---|
| LV_SUBJECT | `BOM Creation req with ref Trans ID: <trans>` |
| LV_MSG | `BOM creation request is raised with trans ID <trans> is waiting for Reviewer` |
| STKTX | STKO-STKTX |
| MATNR | MAST-MATNR (internal format) |
| WERKS | MAST-WERKS |
| STLAN | MAST-STLAN |
| STLAL | MAST-STLAL |
| COMMENTS | comment text read from comment component |

Receivers: WF agents' mails of the first level (`et_mail_id`, from `/INOWITS/CL_WF=>get_mail_id` per agent / `/INOWITS/WF_ROLE-MAIL_ID`) + initiator's mail.

---

## 6. CC `submit` (15312-15737) - staging-table build (create)

| Step | Line | Detail |
|---|---|---|
| UI flags | 15337-15347 | VISIBLE-VISI_COM_TC='X', VISI_COM_UWL='' |
| TRANSID | 15349-15357 | `CALL FUNCTION '/INOWITS/M_TRANSID_GENERATE' EXPORTING iv_app_id='BC' iv_draft = lv_draft (type i, never set -> 0) IMPORTING ev_trans_id`. `wd_this->gv_trans = lv_trans` |
| MB_MAST | 15364-15380 | MAST context -> `/INOWITS/MB_MAST_ST` (MOVE-CORRESPONDING), TRANSID set; `/INOWITS/MB_CL_MAST_CRUD->update` = `MODIFY /INOWITS/MB_MAST` |
| MB_HEAD | 15384 | `save_mlb_ztable` (14053-14153): `CREATE_UI->get_mlb_buffer( IMPORTING et_bufer )` (type `/INOWITS/MB_HEAD` table), TRANSID = gv_trans on all rows, `DELETE WHERE idnrk IS INITIAL`, `MODIFY /inowits/mb_head FROM TABLE`; sy-subrc<>0 -> ev_error (ignored by caller) |
| sub-items source | 15418-15436 | `lt_stpu = CREATE_UI->stpu( )` (type `/INOWITS/MB_STPU_TT`) if not initial, else context STPU |
| item text | 15443-15448 | node ITEM_TEXT-ITEM (string) |
| MB_STPO / MB_STPU | 15453-15611 | see table below |
| MB_STKO | 15673-15708 | STKO context + BOM_LTEXT = BOMTEXT-BOM_TEXT, BOM_ALTEXT = BOMTEXT-ALTER_TEXT, TRANSID; CRUD `update` (MODIFY) |
| MB_DRAD | 15710-15735 | **only the lead element** of DRAD node -> `/INOWITS/MB_DRAD_ST`, TRANSID; CRUD `update` |

Item loop (15453-15611):
```
LOOP AT lt_stpo (context STPO, i.e. what CREATE_UI wrote back) INTO ls_stpo.
  CHECK ls_stpo-idnrk IS NOT INITIAL OR ls_stpo-doknr IS NOT INITIAL OR ls_stpo-postp = 'T' OR ls_stpo-postp = 'K'.
  lv_count += 1.
  IF ITEM_TEXT not initial: ls_stpo-item_text = ITEM_TEXT-ITEM.            "same text on every item
  STPO_IN lead element: IF dokar not initial -> ls_stpo-dokar/doknr/doktl/dokvr = STPO_IN values  "same doc on every item
  MOVE-CORRESPONDING ls_stpo TO /INOWITS/MB_STPO_ST.
  stpo_st-stlkn   = ls_stpo-posnr.        "item number stored in STLKN
  stpo_st-transid = lv_trans.
  stpo_st-sl_no   = lv_count.            "table key part
  LOOP AT lt_stpu INTO stpu_st WHERE stlkn = ls_stpo-itmid.   "sub-items linked by parent ITMID
    IF stpu_st-upmng IS NOT INITIAL.
      stpu_st-transid = lv_trans.
      stpu_st-sitem   = sy-tabix (index in the whole lt_stpu), ALPHA_OUTPUT.
      /INOWITS/MB_CL_STPU_CRUD->update( stpu_st ).   "MODIFY /INOWITS/MB_STPU
  ENDLOOP.
  /INOWITS/MB_CL_STPO_CRUD->update( stpo_st ).        "MODIFY /INOWITS/MB_STPO
ENDLOOP.
```
No commit is coded; the WD request commits at end of round trip. CRUD `update` returns BAPIRET2 (type ' S ' / 'E', message ' Data has been updated successfully ') which is ignored.

### 6.1 Staging tables (DDIC, EDS client 900, read via DD03L)
| Table | Key | Non-key fields |
|---|---|---|
| `/INOWITS/MB_MAST` | MANDT, TRANSID(NUMC10), MATNR, WERKS, STLAN, STLNR, STLAL | LOSVN, LOSBS, ANDAT, ANNAM, AEDAT, AENAM, CSLTY, TETYP, EXSTL, LOSME, EXTWG |
| `/INOWITS/MB_STKO` | MANDT, TRANSID, STLTY, STLNR, STLAL, STKOZ | DATUV, TECHV, AENNR, LKENZ, LOEKZ, VGKZL, ANDAT, ANNAM, AEDAT, AENAM, BMEIN, BMENG, CADKZ, LABOR, LTXSP, STKTX, STLST, WRKAN, DVDAT, DVNAM, AEHLP, ALEKZ, GUIDX, STLBE, GROES, ZTEXT, LOSVN, LOSBS, LOSME, BOM_LTEXT(/INOWITS/TEXT), BOM_ALTEXT(/INOWITS/TEXT), AUSKZ |
| `/INOWITS/MB_STPO` | MANDT, TRANSID, SL_NO(INT4) | all STPO fields listed in context (V_INITIATOR.abap 137-272: STLTY, STLNR, STLKN, STPOZ, DATUV ... KZAUS, SCHKZ) + ITEM, ITEM_TEXT, AUSKZ (full list in `bom-source/ddic/mb_stpo_st.txt`) |
| `/INOWITS/MB_STPU` | MANDT, TRANSID, STLTY, STLNR, STLKN, STPOZ, UPOSZ | UPMNG, EBORT, UPTXT, ITEM(POSNR), SITEM(CS_ITMID) |
| `/INOWITS/MB_DRAD` | MANDT, TRANSID, DOKAR, DOKNR, DOKVR, DOKTL, DOKOB, OBZAE, OBJKY | VRKSTAT, VRKSTAT1, VOBJ, VKEY, VDIR, VIEWFLAG, DELFLAG, LONGTEXT_ID, CAD_POS, CM_FIXED |
| `/INOWITS/MB_HEAD` (MLB buffer) | MANDT, TRANSID, HEAD_ID(MATNR), IDNRK, POSNR, POTX1, POSTP | - |
| `/INOWITS/M_TRANS` | MANDT, TRANSID, APP_ID | OBJ_VALUE, STATUS, START_DATE, END_DATE, START_TIME, END_TIME, USER_ID, TOP_WI_ID, DUPLICATE, GEN_TYPE, GEN_FIELD, GEN_FIELD2, GEN_FIELD3 |

`/INOWITS/M_TRANS-STATUS` domain `/INOWITS/TRNAS_STATUS`: 00 Saved as draft, 01 Requested, 02 Inprogress, 03 Completed, 04 Sendback, 05 Reject.

### 6.2 Transaction-ID generation (`/INOWITS/M_TRANSID_GENERATE`, ext/m_transid_generate.abap)
```
WAIT UP TO 1 SECONDS. SELECT MAX( sub_trans ) FROM /inowits/mass_t.
WAIT UP TO 1 SECONDS. SELECT MAX( transid ) FROM /inowits/m_trans.
lv_transid = greater of the two;
IF lv_transid exists in M_TRANS -> +1;  IF exists in MASS_T (transid or sub_trans) -> +1.
INSERT /inowits/m_trans: transid, app_id = iv_app_id, obj_value, status = '00' if iv_draft = 1 else '01',
       user_id = iv_user or sy-uname, end_date = sy-datum, end_time = sy-uzeit, gen_type/field/field2 = inputs (empty here).
```
Not a number range - race-prone; a rebuild should use a number range object. TRANSID is global across all MDM apps (app_id is a separate key column).

### 6.3 Workflow start `/INOWITS/CL_WF=>start` (ext/cl_wf.abap 7104-7990)
- Task: `SELECT SINGLE value FROM /inowits/wf_key WHERE app_id=<app> AND key_name='WF_ID' AND active='X'` -> for BC on EDS = `WS90000021`.
- Levels: `SELECT * FROM /inowits/wf_def WHERE app_id, gen_type, gen_field, gen_field2, active='X'` (gen_field3 filtering). Needs a type_lvl 'A' (approver) row; 'R' (reviewer) optional (`LV_REVIEWER_SKIP`).
- Roles: `/INOWITS/WF_ROLE` same keys, active='X', end_date >= sy-datum.
- Container: LV_INIT, AGENT ('US'+agent), ROLE, LEVEL, TRANS_ID, APP_ID, WF_TYPE (01 sequential / 02 parallel), GEN_TYPE, GEN_FIELD, GEN_FIELD2, GEN_FIELD3, WORKITEM_TEXT_INIT/REVIEW/APPR (all = iv_workitem_text), Remind_Mailid, LV_REVIEWER_SKIP, LV_APPR_SKIP, LEVEL_FLOW (I, R, A levels), LEVEL_DEFINITION, ROLE_DETAILS.
- `SAP_WAPI_START_WORKFLOW( task, user=sy-uname )`; on success `/INOWITS/M_TRANSID_UPDATE( iv_trans_id, iv_app_id, iv_role_id = uname, iv_level='L0', iv_top_wi_id, iv_uname, iv_status='I' )`.
- With iv_simulate='X' only the checks run (no WF, no mail list).
- EDS `/INOWITS/WF_DEF` for BC (gen_type / gen_field / gen_field2 -> levels): VERP/1 (L1 R, L2 A), ROH/5, ROH/1, FERT/1 (+ FERT/1/SP001, L2 type 02 parallel), FERT/5 (L1 inactive), PKGN/1, WIP/1 (L1 inactive). So EXTWG only matters for FERT/1/SP001.
- Note V_MAIN's pre-check (3.3g) does not include gen_field2, so a material whose EXTWG has no WF_DEF/ROLE passes V_MAIN but fails at submit simulate.

---

## 7. Save as draft - V_INITIATOR

`onactionsave` (2303-2341): popup `Do you want to Save the Request,Please click YES to Continue NO to cancel ?`, title `Save:  Confirmation`, YES -> YES_SAVE.
**No validations at all** (validation_all/simulate/emami not called) - only `copy_disp_to_buffer` in wddobeforeaction.

`onactionyes_save` (3090-3220):
1. `wd_comp_controller->submit( )` -> new TRANSID (status '01') + staging rows (section 6).
2. `UPDATE /inowits/m_trans SET status = ' ' WHERE transid = gv_trans` (comment says '00' but code writes blank; a rebuild should use '00').
3. Attachments: `attach_dms( 'BOM', iv_key=' ', iv_is_final=' ', iv_object_id = trans, sy-uname )`, then `call_init( 'BOM', trans, sy-uname, '800')`.
4. Comments: `create_comm( trans )` -> CC 7633-7653 `comment->update( iv_app_name='BOM', obj_id = trans )`.
5. Mail: `/INOWITS/P_ALERT( '/INOWITS/P_MDM_B', 'Bill of Material Creation' )`, receiver hard-coded `basuvaraj.p@inowits.com`, key TRANS_ID = trans. (Dev leftover - drop or replace in rebuild.)
6. MESSAGE-MSGTY = `Bill of Material Creation Request has been Saved as draft successfully.Reference Transcation ID is <trans(alpha out)>`; fire COMPLETE.

There is **no "reopen draft"** in this slice: a second Save creates a new TRANSID (submit always generates one). Drafts are later re-opened by the resubmit/UWL logic (other slice, `get_data_db`).

Back (`onactionback` 2060-2125): popup `You will be navigated to keydata screen. Do you want to continue ?` title `Back: Confirmation `; YES_BACK invalidates STKO, STPU, DRAD, STPO and fires BACK.

---

## 8. Resubmission - V_INITI_RESUB (after Reviewer/Approver send-back)

`wddoinit` (858-1419): STEP, BTN_VISI, texts (MAKT no language filter), MAST-TRANSID = gv_trans, TETYP recomputed from **MAX(STLAL) over MAST for matnr+werks (+1)**, ignoring STLAN (1 -> Simple, else Multiple). `wddomodifyview` (1421-1829, first_time) re-validates MATNR/WERKS/STLAN texts with the same messages as V_MAIN description, and if MAST-TETYP='V' shows 'Variant BOM'.
`wddobeforeaction` (838-853): SUBMIT -> `CREATE_UI->copy_disp_to_buffer( )`.

`onactionget_data` (2107-2755) - ENTER on TRANS_ID field (or called on start):
- `get_transaction` (CC 10114-10131) then `wd_comp_controller->lv_transid = TRANS_ID`; gv_trans = TRANS_ID.
- CRUD `read` per table with key TRANSID -> bind:
  | Table | Bound to | Extra |
  |---|---|---|
  | MB_STPO (`/INOWITS/MB_CL_STPO_CRUD->read` -> et_stpo) | STPO and STPO_IN | first row ITEM_TEXT -> ITEM_TEXT-ITEM |
  | MB_STPU | STPU | |
  | MB_STKO | STKO | BOM_LTEXT -> BOMTEXT-BOM_TEXT, BOM_ALTEXT -> BOMTEXT-ALTER_TEXT |
  | MB_MAST | MAST | any row TETYP='M' -> TEXT-TETYP_T 'Multiple BOM' |
  | MB_DRAD | DRAD | |
- `init_obj( trans )` (CC 10662) and attachment `call_init( 'BOM', trans, sy-uname, '800')`.

`onactionsubmit` (3086-3247): `CREATE_UI->validation_all( gv_transid = gv_trans )`; if 'X' popup `Do you want to Submit the Changes,Please click YES to Continue No to Cancel?` -> YES. (simulate / emami_validation are NOT called on resubmit.)

`onactionyes` (3288-3963):
1. `wd_comp_controller->update( iv_status='SUBMIT', iv_process='CREATION' )` (CC 16612-16956):
   - VISI_COM_TC='', VISI_COM_UWL='X'; `save_mlb_ztable`;
   - MAST -> MB_MAST (MODIFY), STKO -> MB_STKO (MODIFY; BOM_LTEXT/ALTEXT not refreshed from BOMTEXT here),
   - `DELETE FROM /inowits/mb_stpo WHERE transid = trans. COMMIT WORK.` then for each STPO row with IDNRK/DOKNR/POSTP T|K: `stlnr = postp` (sic), `stlkn = posnr`, `sl_no = counter`, IDNRK ALPHA_OUTPUT, MODIFY MB_STPO,
   - STPU = `CREATE_UI->stpu( )` (or context); rows with UPMNG -> MODIFY MB_STPU (old MB_STPU rows are NOT deleted),
   - WI text `'BOM Creation Request for Material' <mat> ',Plant' <werks> 'and Usage' <stlan> 'with reference to transcation ID' <trans> 'is waiting for Approval'`,
   - `/INOWITS/CL_WF=>complete( iv_workitem_id = gv_workitem_id, iv_workitem_text ) IMPORTING ev_initiator_mail_id, et_mail_id`; `gt_receivers = et_mail_id`.
2. comment `read` -> lv_comm; `gv_m_comm->update('BOM', trans)`; `attach_dms('BOM',' ',trans,uname)`, invalidate, set_read('-'); `create_comm(trans)`.
3. A second `/INOWITS/CL_WF=>start( 'BC', gen_type/field/field2 = EMPTY, trans, empty text, ' ')` (3570-3581) - with empty keys CL_WF finds no `/INOWITS/WF_DEF` and only returns an error message (not evaluated), so effectively a no-op; drop it.
4. `/INOWITS/P_ALERT('/INOWITS/P_MDM_B','Bill of Material Creation')`, receivers = gt_receivers (+ empty mail ids from step 3), keys: LV_SUBJECT `BOM Creation - Material <matnr> ,Plant <werks> , Usage <stlan>`, LV_MSG `BOM creation request with trans ID <trans> is waiting for reviewer`, then again LV_SUBJECT `BOM Creation req with ref Trans ID: <trans>`, LV_MSG `BOM creation request is raised with trans ID <trans> is waiting for Reviewer`, STKTX, MATNR, WERKS, STLAN, STLAL, COMMENTS.
5. MESSAGE-MSGTY `Bill of Material Creation Request has been raised successfully.Reference Transcation ID is <trans>`; fire COMPLETE_REV.

Reject / SendBack buttons are invisible but coded: YES_REJECT -> `update('REJECT','CREATION')` -> `CL_WF=>reject`; YES_SENT -> `update('SENDBACK','CREATION')` -> `CL_WF=>sendback` (WI text `... has been Sentback.`); both mail hard-coded `basuvaraj.p@inowits.com` with key TRANS_ID. Popup texts: `Do you want to Reject the Request,Please click YES to Continue No to Cancel?` (`Reject:  Confirmation`), `Do you want to Sendback the Request,...` (`Sendback:  Confirmation`).
`ONACTIONTIMER` (3249-3286): if VISIBLE-TIMER='X' fire COMPLETE_REV.

---

## 9. Copy initiator - V_CPY_INITIATOR (+ V_STKO_ALT)

`V_STKO_ALT` lists existing alternatives (node STKO_PRE: STLAL, DATUV, LOEKZ, BMEIN, BMENG, STKTX, STLST, LOSVN, LOSBS) for MAT (MATNR/WERKS/STLAN, filled by search screen). **Create** (`onactionreference_itms` 538-1192):
- no lead selection -> `Please select an item to proceed`.
- `CSAP_MAT_BOM_READ( material, plant, bom_usage, alternative = selected STKO-STLAL ) TABLES t_stpo, t_stko, t_stpu`.
- Target MAST: MATNR/WERKS/STLAN from MAT; STLAL = MAX(STLAL) FROM MAST WHERE matnr AND werks (or matnr only) + 1.
- STPO mapping (CSAP `STPO_API02` -> context STPO):

| CSAP field | STPO | CSAP field | STPO | CSAP field | STPO |
|---|---|---|---|---|---|
| ITEM_CATEG | POSTP | ITEM_NO | POSNR | COMPONENT | IDNRK |
| COMP_QTY | MENGE | COMP_UNIT | MEINS | FIXED_QTY | FMENG |
| ITEM_TEXT1 | POTX1 | ITEM_TEXT2 | POTX2 | SORTSTRING | SORTF |
| REL_COST | SANKA | REL_ENGIN | SANKO | REL_PMAINT | SANIN |
| REL_PROD | SANFE | REL_SALES | RVREL | SPARE_PART | ERSKZ |
| MAT_PROVIS | BEIKZ | BULK_MAT | SCHGT | REC_ALLOWD | REKRS |
| COMP_SCRAP | AUSCH | OP_SCRAP | AVOAU | OP_NET_IND | NETAU |
| DISTR_KEY | VERTI | EXPL_TYPE | DSPST | SPPROCTYPE | ITSOB |
| SUPPLYAREA | PRVBE | ISSUE_LOC | LGORT | LEAD_TIME | NLFZT |
| OP_LEAD_TM | NLFZV | OP_LT_UNIT | NLFMV | CO_PRODUCT | KZKUP |
| DISCON_GRP | NFEAG | FOLLOW_GRP | NFGRP | AI_GROUP | ALPGR |
| AI_STRATEG | ALPST | AI_PRIO | ALPRF | USAGE_PROB | EWAHR |
| REFPOINT | RFPNT | PM_ASSMBLY | STKKZ | COST_ELEM | SAKTO |
| DELIV_TIME | LIFZT | GRP_TIME | WEBAZ | MAT_GROUP | MATKL |
| PRICE | PREIS | PRICE_UNIT | PEINH | CURRENCY | WAERS |
| PURCH_GRP | EKGRP | PURCH_ORG | EKORG | VENDOR | LIFNR |
| VSI_NO | ROANZ | VSI_QTY | ROMEN | VSI_SIZE1/2/3 | ROMS1/2/3 |
| VSI_SZUNIT | ROMEI | VSI_FORMUL | RFORM | DOCUMENT | DOKNR |
| DOC_TYPE | DOKAR | DOC_PART | DOKTL | DOC_VERS | DOKVR |
| CLASS | CLASS | CLASS_TYPE | KLART | RES_ITM_CT | POTPR |
| SEL_COND | KZCLB | REQD_COMP | CLOBK | MULT_SELEC | CLMUL |
| REL_HLCONF | SANVS | CAD_IND | CADPO | ITM_IDENT | ITMID |
| ITEM_GUID | GUID | VALID_FROM | DATUV | CHANGE_NO | AENNR |
| IDENTIFIER | IDENT | BOM_NO | STLNR | ITEM_NODE | STLKN |
| ITEM_COUNT | STPOZ | RECURSIVE | REKRI | DEP_LINK | KNOBJ |
| ALE_IND | ALEKZ | VALID_TO | DATUB | CHG_NO_TO | AENRA |
| CREATED_ON/BY | ANDAT/ANNAM | CHANGED_ON/BY | AEDAT/AENAM | FLDELETE | LKENZ |

- STKO mapping: BASE_QUAN->BMENG, BASE_UNIT->BMEIN, BOM_STATUS->STLST, ALT_TEXT->STKTX, LABORATORY->LABOR, DELETE_IND->LKENZ, BOM_TEXT->ZTEXT, AUTH_GROUP->STLBE, CAD_IND->CADKZ, ID_GUID->GUIDX, BOM_NO->STLNR, ALE_IND->ALEKZ, CREATED_ON/BY->ANDAT/ANNAM, CHANGED_ON/BY->AEDAT/AENAM, VALID_FROM->DATUV.
- STPU: POINTER 1..8 -> ITEM '0010'..'0080' (only first 8 items supported!), STLTY, STLNR, STLKN, STPOZ, UPOSZ, UPMNG, EBORT, UPTXT.
- bind MAST/STPO/STKO/STPU, fire CPY_INITIATOR.

`V_CPY_INITIATOR.wddoinit` (625-938): rebinds STKO; if STPU empty creates 10 rows UPOSZ 1..10 ITEM '000010'; texts; TETYP: MAX(STLAL) for matnr/werks/stlan +1 <> 1 -> 'M' 'Multiple BOM'; if TETYP<>'M' and STLAL=1 -> 'V' 'Variant BOM'; comment/attachment init with 'BOM'.
`onactionsubmit` (1193-1279): `validation_all( )` called but **result ignored**, popup -> YES.
`onactionyes` (1281-1386): `submit( )`, attachments + `create_comm`, mail to hard-coded `basuvaraj.p@inowits.com` (TRANS_ID), popup `Your Request has been submitted Successfully and Transaction ID is<trans>`. **No workflow is started** in this view - a copy request created here stays at status '01' with no workitem. The productive copy path is V_MAIN (gv_copy_b) -> V_INITIATOR (section 4 step 4a), which does start WF.
`onactionyes_save` (1388-1492): `submit( )`, `UPDATE /inowits/m_trans SET status='00' WHERE transid = wd_comp_controller->lv_transid` (lv_transid is not the new id -> update hits nothing), attachments, comments, mail (no receivers), popup `The Request has been Saved Successfully with Transaction ID :<trans>`.

---

## 10. Change initiator - V_CHG_INITIATOR (app id `BX`)

`wddoinit` (686-1457): rebinds STKO; STEP `RD_EQUI_INIT_CP_CP`; texts (MAKT with SPRAS = sy-langu); TETYP: STZU-VARST for STKO-STLNR (alpha-in) = 'X' -> 'V' Variant; else MAX(STLAL) for matnr/werks/stlan <> 1 -> 'M' Multiple, else ' ' Simple; if MAST-TETYP initial afterwards -> 'M'. Comments/attachments init 'BOM'.

`onactionplant_selection` (1735-1771): popup window `W_PLANT_SEL` (plant list node PLANTS, other slice); OK -> PLANT_SEL closes it.

`onactionsubmit` (1811-2145):
1. `lt_stpo1` = context STPO + `gt_stpo` (original BOM items).
2. Artwork check identical to 5.2 but MTART IN ('PKGN','VERP') -> `| Artwork not present for <IDNRK> |`.
3. IDNRK/POSNR alpha-input, sort, DELETE ADJACENT DUPLICATES COMPARING idnrk posnr menge meins lgort postp (result unused - "No changes made" check commented out).
4. `validation_all( gv_app = gv_appid )`; if 'X' and no artwork error -> popup `Do you want to Submit the Request,...` -> YES. (No simulate / emami_validation in change.)

`onactionyes` (2147-2780):
- gen_type = MARA-MTART, gen_field = STLAN, gen_field2 = EXTWG.
- `CL_WF=>start( iv_app_id='BX', ..., iv_simulate='X')`; errors -> popup `Error`.
- `submit_chg( )` (CC 15739-16180):
  - TRANSID via `/INOWITS/M_TRANSID_GENERATE( iv_app_id='BX' )`.
  - MB_MAST via CRUD **create** (INSERT).
  - Plants: node PLANTS (WERKS, WTEXT, FLAG) -> `MODIFY /inowits/bom_pnt` (TRANSID, WERKS, WTEXT, FLAG).
  - `save_mlb_ztable`.
  - STPU from `CREATE_UI->stpu( )` (else context, DELETE ADJACENT DUPLICATES).
  - `DELETE FROM /inowits/mb_stpo WHERE transid`; item loop (IDNRK/DOKNR/POSTP T|K): ITEM_TEXT, STPO_IN doc fields, `NUMBER_GET_NEXT( nr_range_nr='01', object='/INOWITS/N' )` -> STLKN, TRANSID; sub-items `LOOP AT lt_stpu FROM sy-tabix` with ITEM = parent POSNR, UPMNG filled -> SITEM '0001'/'0002'/'0003' by sy-tabix 1..3, CRUD **create** (INSERT); UPSKZ='X' if last sub-item ITEM = POSNR; SL_NO = counter; MB_STPO CRUD create.
  - MB_STKO (BOM_LTEXT/ALTEXT from BOMTEXT) CRUD create; MB_DRAD lead element CRUD create.
- WI text `'BOM Change - Material' <mat> ',Plant' <STLAN (bug: gen_field)> ', Usage' <stlan> ', alternate' <stlal> ':trans ID' <trans> 'is pending for reviewer'`.
- `CL_WF=>start( 'BX', ..., iv_simulate=' ')`, comments/attachments as create.
- Mail `/INOWITS/P_ALERT( '/INOWITS/P_MDM_B', iv_subject='Bill of Material Change')`, keys LV_SUBJECT `BOM Change req with ref Trans ID:  <trans>`, LV_MSG `BOM change request is raised with Transaction ID <trans> is waiting for reviewer`, STKTX, MATNR, WERKS, STLAN, STLAL, COMMENTS.
- MSGTY `Bill of Material Change Request has been raised successfully.Reference Transcation ID is <trans>`; fire COMPLETE.

`onactionyes_save` (2814-2933): `submit_chg( )`, `UPDATE m_trans SET status='00' WHERE transid = lv_transid` (same bug as 9), attachments, comments, mail (subject 'Bill of Material Creation', no receivers), MSGTY `Bill of Material Change Request has been Saved successfully.Reference Transcation ID is <trans>`.
`onactionyes_back`: invalidates MAST, TEXT, STKO, STPU, STPO; fire BACK.

---

## 11. Group BOM display - V_BOM_GP_MAIN / V_BOM_GP_INIT (read-only)

`V_BOM_GP_MAIN` (node BOM_GP_MAST: MATNR, MAKTX, WERKS, WTEXT, STLAN, ANTXT, EXSTL, ZTEXT): `description` on every modify/ENTER with messages `Please enter the correct Material number` / `Please enter the correct plant` / `Please enter the correct BOM usage`. DISPLAY -> fire TO_BOM_GP_INIT.
`V_BOM_GP_INIT.wddoinit` (220-301): `SELECT SINGLE stlnr FROM mast WHERE matnr, werks, stlan`; `SELECT SINGLE exstl ztext FROM stzu WHERE stlnr AND stlan` -> EXSTL, ZTEXT; `SELECT * FROM stpo WHERE stlnr` -> BOM_GP_STPO (MOVE-CORRESPONDING, ITMID = STVKN). Table columns POSNR, POSTP, IDNRK, KTEXT, MENGE, MEINS, ITMID, SORTF, ALPGR, SANFE, SANKO. ALTERNATIVES opens interface view `W_BOM_GP_ALTER` of usage `EXT_CREATE_PROC1`. ITEM/SUBITEMS actions are empty. No writes. (CC `bom_gp_init` 6728-6754 is the plug handler.)

---

## 12. Comments / attachments / completion

- Comment component usage `COMMENT_OBJECT` (`/INOWITS/IWCI_P_COMMENTS_OBJ`): `call_init(iv_app_name, iv_object_id, iv_width)`, `is_filled(ex_is_empty)`, `read(comments)`, `update(iv_app_name='BOM', obj_id=<TRANSID>)`. Object key = TRANSID (string, leading zeros as held in gv_trans).
- Attachment usage `ATTACHMENT` (`/INOWITS/IWCI_P_UPLOAD_ATTACH`): `call_init(app,'BOM', object_id, username, width)`, `attach_dms(iv_app_name='BOM', iv_key=' ', iv_is_final=' ', iv_object_id=<TRANSID>, iv_username=sy-uname)`, `invalidate()`, `set_read('-')`. Attachments are buffered with empty object id during entry and moved to the TRANSID at submit/save.
- Comments are **not mandatory** (all `IF lv_com_status EQ 'X' ... 'Please enter comments'` blocks commented out).
- `V_COMPLETE`: TV_TEXT shows MESSAGE.MSGTY, static "Please close the window  and proceed". `handlefrom_search` (226-243) sets `You are not Authorized for MDM: BOM Master` (used when the search screen denies access).
- `EMPTYVIEW`: no code.

---

## 13. Things that are NOT in the initiator slice (pointers)

| Topic | Where |
|---|---|
| Item / sub-item / document field validations, unit & quantity checks, item-category logic, MLB (multi-level) buffer | component `/INOWITS/MB_CREATE_UI` (interface `/INOWITS/IWCI_MB_CREATE_UI`: `validation_all( gv_transid, gv_app )`, `copy_disp_to_buffer( iv_matnr )`, `stpu( )`, `get_stpu( )`, `get_mlb_buffer( et_bufer )`) - separate component, not in this download |
| Posting to SAP: `CAD_CREATE_BOM_WITH_SUB_ITEMS` (5x), `CAD_CHANGE_BOM_WITH_SUB_ITEMS`, `CSAP_MAT_BOM_OPEN/MAINTAIN/CLOSE`, `CSAP_BOM_ITEM_MAINTAIN`, `CP_CHK_DIMENSION`, `CS_RC_INIT`, `CS_RC_NFMAT_CHECK`, `CREATE_TEXT` (15x) / `SAVE_TEXT` (6x) | CC `bapi_update` (4507-5262), `BAPI_OLD` (3830-4505), `bapi_update_mlb` (5264-6058), `BAPI_UPDATE_TEMP` (6060-6726), `bapi_chg_update` (2968-3828), `plnt_bapi_update` (11588-12128) - approver slice. Example (BAPI_OLD 4202-4395): header TCODE 'CS01', DATUV = sy-datum as DDMMYYYY, STLST='01'; texts object `BOM`, ID `MZU` name = MANDT+'M'+STLNR (from BOM_LTEXT), ID `MKO` name = MANDT+STLTY+STLNR+STLAL+STKOZ (from BOM_ALTEXT), ID `MPO` name = MANDT+STLTY+STLNR+STLKN+STPOZ, language 'EN'; afterwards `UPDATE stzu/stko/stpo SET ltxsp='EN'` |
| Search, copy-flag setup (`gv_copy_b`, `gv_copy_mat/werks/stlan`), duplicate screen, where-used, mass change, plant extension | other views (V_SEARCH, V_DUPLICATE, V_MASS_CHG*, V_PLANT_*) |
| Reviewer / Approver complete, final posting, M_TRANS status 02/03 | V_REVIEWER, V_APPROVER, CC `update`, `/INOWITS/CL_WF=>complete/get_final` |

---

## 14. Known defects to fix (not replicate) in the rebuild

1. V_MAIN in-flight alternative check reads only the newest open BC TRANSID (V_MAIN.abap 2101-2112).
2. `submit()` generates a new TRANSID on every save -> drafts duplicate; draft status written as ' ' instead of '00' (V_INITIATOR 3094-3096); CPY/CHG drafts update wrong TRANSID (`lv_transid`, V_CPY_INITIATOR 1392-1394, V_CHG_INITIATOR 2818-2820).
3. WF simulate is called with an empty TRANSID (V_INITIATOR 2584).
4. Same ITEM_TEXT and same STPO_IN document copied onto every item (CC 15462-15479); only one DRAD row saved (CC 15718-15735).
5. `update()` stores POSTP in MB_STPO-STLNR (CC 16793) and never deletes old MB_STPU rows.
6. Artwork check SOOD offset mismatch (+6 vs +5) (CC 15245 vs 15268; V_CHG_INITIATOR 1901 vs 1922).
7. Hard-coded mail receiver `basuvaraj.p@inowits.com` on draft/reject/sendback/copy paths.
8. V_CPY_INITIATOR submit ignores `validation_all` result and never starts a workflow.
9. Change WI text puts STLAN where the plant should be (V_CHG_INITIATOR 2305).
10. `handlefrom_alt_new` does not copy the STKO header (V_INITIATOR 1933-1937).
11. `emami_validation` E574 text contradicts the rule (rule = fewer than 2 FRT2 is an error).
12. `/INOWITS/M_TRANSID_GENERATE` uses MAX+1 with `WAIT UP TO 1 SECONDS` - not concurrency safe.
13. CSAP-based copy (V_STKO_ALT) maps sub-items only for the first 8 items (POINTER 1..8).

---

# Section D: Review, Approve, Post (plant extension, mass change, display/resubmit)

Component: /INOWITS/MB_CREATION_PROC (tcode ZMDM_BOM, "BOM Master"). Workflow: Initiator -> Reviewer(s) -> Approver.
Views covered: V_REVIEWER, V_APPROVER, V_CHG_REVIEWER, V_CHG_APPROVER, V_PLANT_MAIN, V_PLANT_APPROVER, V_PLANT_REVIEWER, V_PLANT_SELECT, V_PLANT_SELECT_2, V_PLANT_VIEW, PLNT_SELECTION, V_MASS_CHG, V_MASS_CHG_POPUP, V_KEYDATA_MASS_CHG, V_DISPLAY.

Source references:
- `CC` = `wd/src/COMPONENTCONTROLLER.abap`. View files are `wd/src/<VIEW>.abap`.
- External objects were fetched read-only into `ext/`:
  - `ext/_INOWITS_CL_WF.abap`
  - `ext/_INOWITS_MASS_CNG.abap`
  - `ext/MDM_MB_MASS_CHG.abap`
  - `ext/M_TRANSID_GENERATE.abap`
  - `ext/BOM_CHANGE_LOG.abap`
  - `ext/_INOWITS_MB_CL_*_CRUD.abap`

All line numbers are absolute line numbers in those files.

---

## D.0 Answers in one place (read this first)

| Question | Answer |
|---|---|
| Posting FM for creation | `CAD_CREATE_BOM_WITH_SUB_ITEMS` (header `CAD_BICSK` with `TCODE='CS01'`, tables `CAD_BOM_ITEM`, `CSSUBITEM`). Not a BAPI or BDC. |
| Posting FM for change | `CSAP_MAT_BOM_OPEN` / `CSAP_BOM_ITEM_MAINTAIN` (fldelete='X' on every existing item) / `CSAP_MAT_BOM_CLOSE`, **committed**, then `CAD_CHANGE_BOM_WITH_SUB_ITEMS` (`TCODE='CS02'`) |
| Posting FM for plant extension | `CAD_CREATE_BOM_WITH_SUB_ITEMS` (`CS01`), with the target plant and the new alternative |
| Posting FM for mass change | `/INOWITS/MDM_MB_MASS_CHG`, which calls `CAD_CHANGE_BOM_WITH_SUB_ITEMS` once per BOM (`CS02`) |
| Commit | `BAPI_TRANSACTION_COMMIT` with `WAIT='X'` after a successful CAD call, again after each long-text step, and once more at the end. **No ROLLBACK anywhere.** |
| Return handling | CAD FMs return `E_RETURN` (numeric; 0 = OK) and `E_MESSAGE`. If not 0: message goes to `gv_return`, the view shows the popup `'Error In BOM: '<msg>`, and the workflow is **not** completed (the work item stays with the approver). No automatic sendback. |
| Status write-back | Only through `/INOWITS/CL_WF` (`UPDATE /INOWITS/M_TRANS SET STATUS`): 02 in progress, 03 completed, 04 sentback, 05 rejected. V_DISPLAY resubmit sets '01' directly. |
| /INOWITS/MB_LOG | **Not written by the WD.** It is filled only by report `/INOWITS/BOM_CHANGE_LOG` from CDHDR/CDPOS. |
| /INOWITS/MB_SUCCESS_ST | **Not used by the WD.** It is used only in FM `/INOWITS/MDM_MB_MASS_CREATE` (include `/INOWITS/LMDMU18`, the mass-create upload). |
| Long texts | After commit: direct `UPDATE stzu/stko/stpo SET ltxsp='EN'`, then `CREATE_TEXT` (+`SAVE_TEXT`) for TDOBJECT 'BOM', TDID MZU / MKO / MPO (D.4) |
| Documents | DMS link fields `DOKAR/DOKNR/DOKVR/DOKTL` are passed on the item (item category D). Attachments go to the app's own attachment component (`attach_dms`), not to the BOM. `dms_class_data` and `sap_field_data` are passed empty. |
| Change number / valid-from | `AENNR` comes from staging STKO (normally empty). `DATUV`: creation uses DDMMYYYY of today, or today-60 for usage 1 (multilevel path). Change uses DD.MM.YYYY of today. Mass uses DDMMYYYY of today. |

---

## D.1 Shared building blocks

### D.1.1 Staging tables (all keyed by TRANSID)

| Table | Keys | Main non-key fields |
|---|---|---|
| /INOWITS/MB_MAST | MANDT, TRANSID, MATNR, WERKS, STLAN, STLNR, STLAL | LOSVN, LOSBS, ANDAT, ANNAM, AEDAT, AENAM, CSLTY, TETYP, EXSTL, LOSME, EXTWG |
| /INOWITS/MB_STKO | MANDT, TRANSID, STLTY, STLNR, STLAL, STKOZ | the STKO fields (BMENG, BMEIN, STLST, STKTX, ZTEXT, STLBE, AENNR, LOEKZ, LABOR, LOSVN, LOSBS, DATUV …), plus BOM_LTEXT (STRG), BOM_ALTEXT (STRG), AUSKZ |
| /INOWITS/MB_STPO | MANDT, TRANSID, SL_NO (INT4) | about 140 STPO fields (STLTY, STLNR, STLKN, STPOZ, DATUV, IDNRK, POSTP, POSNR, MEINS, MENGE, …), plus KTEXT, ITEM_TEXT (STRG), AUSKZ, ITEM (NUMC6). The `_ST` structure has different key flags from the table; do not use it as a key definition. |
| /INOWITS/MB_STPU | MANDT, TRANSID, STLTY, STLNR, STLKN, STPOZ, UPOSZ | UPMNG, EBORT, UPTXT, ITEM, SITEM |
| /INOWITS/MB_HEAD | MANDT, TRANSID, HEAD_ID, IDNRK, POSNR, POTX1, POSTP (all key) | Multilevel BOM buffer: one row per (head material, component) |
| /INOWITS/MLB_ALL | TRANSID, HEAD_ID, ITEM_ID | POSNR, BMENG, STLST, TETYP, POSTP, IDNRK, KTEXT, MENGE, MEINS … |
| /INOWITS/MASS_T | TRANSID, SUB_TRANS | STATUS, CREATED_ON, CREATED_BY, CHANGED_ON, CHANGED_BY, OBJVAL |
| /INOWITS/MDM_MMX | APP_ID, TRANSID, SNO | FIELDNAME, ROLLNAME, TAB_NAME, ZTAB_NAME (fields chosen for a mass change) |
| /INOWITS/MBX_DEL | TRANSID, S_NO | VBKZ ('D'/'I'), MATNR, STLAL, STLTY, STLNR, STLKN, STPOZ |
| /INOWITS/BOM_CFT | MTART, STLAN, CFT_MAIL (all key) | CFT mail list added to the receivers on final approval |
| /INOWITS/M_TRANS | MANDT, TRANSID, APP_ID | OBJ_VALUE, STATUS (NUMC2), START/END_DATE, START/END_TIME, USER_ID, TOP_WI_ID, DUPLICATE, GEN_TYPE, GEN_FIELD, GEN_FIELD2, GEN_FIELD3 |

### D.1.2 CRUD classes (/INOWITS/MB_CL_{MAST,STKO,STPO,STPU,DRAD}_CRUD)

- `update` does a `MODIFY <table> FROM`, with **no COMMIT**.
- `create` does an `INSERT`. It fails silently if the row exists; only `e_return` reports it.
- `read` builds a dynamic WHERE with `LIKE '<value>%'` on every non-initial field of the input structure.
  - This is prefix matching. TRANSID 1 matches 10, 11, and so on, unless the value is padded.
  - Rebuild with exact `=` matching.
- Return messages:
  - Success: TYPE `'S'`, NUMBER `'001'`, `'Data has been updated successfully'`
  - Failure: TYPE `'E'`, `'Data updation fails, please check all mandatory fields.'`

### D.1.3 App IDs, levels, transid

**App IDs:**
- `BC` = BOM creation
- `BX` = BOM change
- `BP` = plant extension (copy to plant)
- `MBX` = mass BOM change

**`/INOWITS/M_TRANSID_GENERATE`** (`ext/M_TRANSID_GENERATE.abap`):
1. `WAIT UP TO 1 SECONDS`.
2. Read `MAX(MASS_T-SUB_TRANS)` and `MAX(M_TRANS-TRANSID)`. The new ID is max+1, but only if the max already exists.
3. `INSERT /inowits/m_trans` with no lock and no sy-subrc check. Fields set:
   - STATUS = '00' (draft) or '01' (requested)
   - USER_ID = iv_user or sy-uname
   - START/END date and time = now
   - GEN_TYPE and GEN_FIELD

**Levels:**
- Single-object flows: `gv_level_new = 'L0'` marks the initiator-level header text. `gv_level = 'R'` for the change reviewer.
- Mass flows: `gv_c_level` is 'I' (initiator) or 'R' (reviewer). `gv_level` is L0 / L1 / L2 / DB and drives button visibility in V_MASS_CHG.

### D.1.4 /INOWITS/CL_WF methods used (ext/_INOWITS_CL_WF.abap)

| Method | Lines | Signature used | What it does |
|---|---|---|---|
| get_final | ~1771 | IV_WORKITEM_ID -> EV_IS_FINAL | Reads the WF container (SAP_WAPI_READ_CONTAINER) and the level definition (LEVEL_DEFINITION / LEVEL_FLOW). 'X' means the current level is the last one. |
| complete | 272-1180 | IV_WORKITEM_ID, IV_WORKITEM_TEXT -> EV_INITIATOR_MAIL_ID, EV_IS_NEXT_LVL, ET_MESSAGE, ET_AGENT, ET_MAIL_ID | Steps: `/INOWITS/M_TRANSID_UPDATE`; `UPDATE m_trans SET status='02'` (next level exists) or '03' (final); SAP_WAPI_WRITE_CONTAINER; BAPI_TRANSACTION_COMMIT; **SAP_WAPI_WORKITEM_COMPLETE with no actual_agent** (runs as sy-uname). Parallel work items from SWWUSERWI are completed with actual_agent = that agent. Maintains /INOWITS/WF_COUN. Mails come from USR21 -> ADR6 (get_mail_id). |
| sendback | ~6212 | same as complete | Status '04' and completes the item with the sendback decision |
| reject | ~4360 | IV_WORKITEM_ID -> EV_INITIATOR_MAIL_ID, ET_MESSAGE, ET_MAIL_ID | Status '05' and SAP_WAPI_ADM_WORKFLOW_CANCEL |
| start | n/a | IV_APP_ID, IV_GEN_TYPE, IV_GEN_FIELD, IV_GEN_FIELD2..4, IV_TRANS_ID, IV_WORKITEM_TEXT, IV_SIMULATE, IV_UNAME -> EV_WORKITEM_ID, ET_MESSAGE, ET_AGENT, ET_MAIL_ID, EV_IS_NEXT_LVL, EV_INITIATOR_MAIL_ID | With IV_SIMULATE='X' it only resolves the agents, so the caller can check that agents exist before saving. |

### D.1.5 Alert FM /INOWITS/P_ALERT (FUGR /INOWITS/SAPLP_COMMON)

Parameters:
- `iv_alert_template`
- `iv_subject`
- `it_reciever_detail`: TABLE OF `/inowits/p_alert_agent`, field `RECIEVER` (mail address)
- `it_key_value`: TABLE OF `/inowits/p_key_values`, fields `OBJECT_KEY` / `OBJECT_VALUE`

| Flow | Template | Subject | Keys |
|---|---|---|---|
| Creation approve / sendback / reject (V_APPROVER 2152-2235) | `/INOWITS/P_MDM_B` | `Bill of Material Creation` | TRANS_ID, LV_SUBJECT, LV_MSG, STKTX, MATNR (leading zeros removed), WERKS, STLAN, STLAL, COMMENTS |
| Change approve / sendback / reject (V_CHG_APPROVER) | `/INOWITS/P_MDM_B` | `Bill of Material Change` | same keys |
| Reviewer actions (V_REVIEWER / V_CHG_REVIEWER) | `/INOWITS/P_MDM_B` | Creation / Change | same keys |
| Plant extension (V_PLANT_SELECT yes, V_PLANT_REVIEWER, V_PLANT_APPROVER) | `/INOWITS/P_MDM_B` | Creation | same keys. In V_PLANT_SELECT the receiver table is passed **empty**. |
| Mass change (submit/approve/sendback/reject) | `/INOWITS/MDM_MASS` | `BOM Mass Change` | TRANS_ID, subject/msg, COMMENTS |

**Receivers on final approval (V_APPROVER 2163-2188):**
- every `et_mail_id` returned by `cl_wf=>complete`
- `ev_initiator_mail_id`
- every `/INOWITS/BOM_CFT-CFT_MAIL` where MTART = MARA-MTART of the header material and STLAN = MAST-STLAN

---

## D.2 Reviewer flows

### D.2.1 V_REVIEWER (creation reviewer)

**wddoinit:**
- Loads staging through CREATE_UI.
- Proposes a new STLAL = MAX(MAST-STLAL for matnr/werks/stlan) + 1, at about lines 972 and 1024.

**Actions:**

| Action | Line | Calls |
|---|---|---|
| Submit -> yes | 3312 | `CC->update( iv_status='SUBMIT', iv_type='CREATION' )`, then comments update, attach_dms, create_comm, P_ALERT, fire the complete plug |
| Reject | 3846 | Comment mandatory (`'Please enter comments'`). Then `update('REJECT','CREATION')`. |
| Send back | 4122 | Comment mandatory. Then `update('SENDBACK','CREATION')`. |

**CC->update (CC 16612-16956):**
1. If SUBMIT or SENDBACK with CREATION: call `save_mlb_ztable`. This does `MODIFY /inowits/mb_head` with TRANSID set and drops rows with empty IDNRK.
2. Update staging MAST and STKO through CRUD.
3. `DELETE FROM /inowits/mb_stpo WHERE transid = lv_trans`, then **`COMMIT WORK`** (explicit).
4. Rewrite STPO rows. Watch these mappings:
   - **`stlnr = POSTP` and `stlkn = POSNR`** (sic). STLNR and STLKN in staging are not real BOM keys at the reviewer stage.
   - `sl_no` = running count
   - `IDNRK` passed through `CONVERSION_EXIT_ALPHA_OUTPUT`
5. Write STPU from `CREATE_UI->stpu()`.
6. Workflow:
   - SUBMIT -> `cl_wf=>complete`, text `BOM Creation Request for Material <m> ... is pending for Approval`
   - SENDBACK -> `cl_wf=>sendback`
   - REJECT -> `cl_wf=>reject`
7. Set `gt_receivers = et_mail_id`, `gv_init_mail`, `ev_subject`, `ev_msg`.

### D.2.2 V_CHG_REVIEWER (change reviewer)

- `gv_level = 'R'`. The header shows L0 texts.
- Submit (line 1808) calls `CC->change_update('SUBMIT')` (CC 7197-7572):
  - Rewrites staging STPO.
  - An initial STLKN gets `NUMBER_GET_NEXT nr_range_nr='01' object='/INOWITS/N'`.
  - Then `cl_wf=>complete`.
- Reject (2348) and Send back (2629) call `CC->update('REJECT'|'SENDBACK','CHANGE')`. Both need a comment.

---

## D.3 Approver flows and the final posting

### D.3.1 V_APPROVER (creation approver)

**Actions:**
- **Submit** (1909): `CREATE_UI->validation_all`, then a confirmation popup `'Do you want to Approve the Request,…'`.
- **Yes** (2011-2328):
  - Calls `CC->bapi_update_mlb( IMPORTING ev_subject ev_msg … )` at line 2095.
  - Success:
    - `gv_m_comm->update('BOM', obj_id)`
    - `gv_m_attach->attach_dms(iv_app_name='BOM', iv_key=' ', iv_is_final=' ', iv_object_id, iv_username)`
    - `invalidate`, `set_read('-')`
    - `create_comm`
    - P_ALERT (D.1.5)
    - Popup:
      - final: `'Bill of Material created successfully : ' <bom> 'and Transaction ID is' <trans>`
      - otherwise: `'Bill of Material Approved successfully '`
    - `fire_complete_app_plg`
  - Failure:
    - Popup `'Error In BOM: ' <gv_return>`, window title `'Submit:  Error'`
    - STPO node rebound from `gt_stpo_temp`
- **OK on the error popup** (1734): `CREATE_UI->del_created_bom( gt_succ )`. This deletes the BOMs of the multilevel set that were already created and committed before the failing one (it is a compensation, not a rollback).
- **Reject** (1744 -> yes_reject 2330): comment mandatory, then `CC->bapi_update('REJECT')`. Text: `BOM creation request has been rejected by <user> with trans ID <t>`.
- **Send back** (yes_sent 2852): `save_mlb_ztable`, then `CC->bapi_update('SENDBACK')`. Text: `…sent back by…`.

### D.3.2 Creation posting: CC->bapi_update_mlb (CC 5264-6058)

**Step by step:**
1. Call `cl_wf=>get_final` (5430). **The result is not used as a gate; the method posts on every approval level.**
2. Update staging MAST and STKO through CRUD (around 5450-5465).
3. Build the buffer:
   - `lt_mlb = CREATE_UI->get_mlb_buffer( )` (/INOWITS/MB_HEAD rows)
   - `SORT BY posnr`
   - `DELETE ADJACENT DUPLICATES COMPARING posnr`
4. `LOOP AT lt_mlb`. Before the loop: `ls_header-stlal = 01` (5487). `ls_header` is never CLEARed between heads.
   - **AT FIRST:** `stlal = MAST-STLAL`, `stlst = STKO-STLST`.
   - **AT NEW head_id:** build the header (table D.3.2a).
   - **Inner loop:** buffer rows with the same head_id. `READ` the context STPO node by POSNR; `le_stpo` takes that row's sy-tabix.
     - Include the row only if `IDNRK` is not initial, or `DOKNR` is not initial, or `POSTP IN ('T','K')`.
     - Take `POTX1` and `ROMS1` from node `STPO_IN` at the same index.
     - `MOVE-CORRESPONDING` into the staging STPO row; `sl_no` = running count; CRUD `update`.
     - Build the CAD item (table D.3.2b).
     - If `UPSKZ='X'`: loop STPU `WHERE item = STPO-item AND upmng IS NOT INITIAL`. For each row: CRUD update, `MOVE-CORRESPONDING` to `CSSUBITEM`, `posid = lv_sub_item` (running index), append.
   - **AT END of head_id:** call `CAD_CREATE_BOM_WITH_SUB_ITEMS` (5733).

```abap
CALL FUNCTION 'CAD_CREATE_BOM_WITH_SUB_ITEMS'
  EXPORTING i_bom_header  = ls_header          " CAD_BICSK
  IMPORTING e_return       = ls_return          " 0 = OK
            e_message      = ls_message
  TABLES    t_bom_item     = lt_item           " CAD_BOM_ITEM
            t_bom_sub_item = lt_sub_item       " CSSUBITEM
            t_dms_class_data = lt_dms   "empty
            t_sap_field_data = lt_sap   "empty
```

5. Result handling (5748-5762):
   - `ls_return <> 0`:
     - Append `gt_succ` (head_id, potx1='F')
     - `gv_return = ls_message`
     - **RETURN**. No rollback and no workflow completion. BOMs created earlier in the same multilevel loop stay; the view's OK button calls `del_created_bom`.
   - OK:
     - Append `gt_succ` (head_id, 'S')
     - `BAPI_TRANSACTION_COMMIT WAIT='X'`
     - `SELECT SINGLE stlnr FROM mast WHERE matnr = header-matnr` into `gv_bom`. **There is no werks, stlan or stlal filter, so if the material already has a BOM the wrong STLNR can come back.**
     - Long texts (D.4), committing after each step.
6. After the loop:
   - Final `BAPI_TRANSACTION_COMMIT` (5921)
   - Work item text: `BOM Creation Request for Material <m> … is pending for Approval`
   - `cl_wf=>complete` (5939)
7. Messages:
   - Multilevel: `Multilevel BOM for the material <m> has been Approved and created successfully. Reference Transaction ID is <t>`
   - Single level: the equivalent single-level text
   - `ev_subject = 'BOM Creation req with ref Trans Id: '<t>`
   - `ev_msg = 'Bill of Material has been Approved successfully. Transaction ID-'<t>`

#### D.3.2a CAD_BICSK header (creation, all fields CHAR)

| CAD_BICSK field | Source | Note |
|---|---|---|
| TCODE | `'CS01'` | |
| MATNR | MB_HEAD-HEAD_ID | each head of the multilevel set |
| WERKS | staging MAST-WERKS | |
| STLAN | MAST-STLAN | |
| EXSTL | MAST-EXSTL | |
| STLAL | MAST-STLAL (AT FIRST); initialised '01' | carried into every later head because ls_header is not cleared |
| STLST | STKO-STLST (AT FIRST) | |
| LOSVN, LOSBS | STKO-LOSVN / LOSBS | MAST values were commented out ("added by vishali") |
| ZTEXT, STLBE, AENNR, LOEKZ, BMENG, LABOR, STKTX | STKO | BMENG is packed in the source and becomes text |
| CADKZ | space | |
| DATUV | if initial: `DDMMYYYY` with no separator. Date = sy-datum − 60 if STLAN='1', else sy-datum (5536-5548) | |
| not set | BMEIN, DATUB, EMENG, SERGE, VMTNR, REVLV, document fields, … | blank, so the FM defaults apply |

The old **CC->bapi_update('SUBMIT')** path (4507-5262) builds the header differently:
- MAST: matnr, werks, stlan, stlal, losvn, losbs
- `datuv` = today DDMMYYYY
- `stlst = '01'`
- Calls CAD_CREATE and then commits **unconditionally**
- This path is still used for REJECT and SENDBACK from V_APPROVER.

#### D.3.2b CAD_BOM_ITEM (all fields CHAR) from the context STPO row

Most fields come from `MOVE-CORRESPONDING ls_stpo TO ls_item`, which fills:

UPSKZ, AUSKZ, ALPOS, AUSCH, AVOAU, BEIKZ, CADPO, EKGRP, ERSKZ, FMENG, IDNRK, LIFNR, LIFZT, MATKL, MEINS, MENGE, NETAU, NFMAT, NLFZT, PEINH, POSNR, POSTP, PREIS, POTX1, POTX2, PSWRK, REKRS, RFORM, ROANZ, ROAME, ROKME, ROMEI, ROMEN, ROMS1, ROMS2, ROMS3, RVREL, SAKTO, SANFE, SANIN, SANKA, SANKO, SANVS, SCHGT, SORTF, STKKZ, STLKZ, VERTI, WEBAZ, WAERS, DOKAR, DOKNR, DOKVR, DOKTL, EWAHR, EKORG, LGORT, CLASS, KLART, POTPR, ALPGR, ALPST, ALPRF, DSPST, PRVBE, NFEAG, NFGRP, KZKUP, INTRM, KZCLB, NLFZV, NLFMV, RFPNT, ITSOB

Not filled: SELAL, SELID, SELPO, SELSB, STKTX, STLAL, MATNR_LONG.

Explicit overrides after the move:

| Field | Rule |
|---|---|
| POTX1, ROMS1 | from node STPO_IN at the same index |
| UPSKZ | cleared if POSTP = 'D' or 'T' |
| AVOAU, AUSCH | cleared if value = `' 0.00'` (packed zero converted to text) |
| NLFZT | cleared if `' 0'` |
| NLFZV | cleared if `'  0'` |
| ROAME | `' '` |
| SANFE | 'X' -> ' ' |
| item long text | `ITEM_TEXT` collected into `tline3`; written after posting as MPO (D.4) |

Staging side (MB_STPO), creation approver:
- MEINS 'ST' -> 'PC' and IDNRK ALPHA_INPUT (bapi_update path)
- `SANIN` cleared
- An initial STLKN gets a number from `NUMBER_GET_NEXT '/INOWITS/N'/'01'`

#### D.3.2c CSSUBITEM (sub-items, from /INOWITS/MB_STPU)

| CSSUBITEM | Source |
|---|---|
| POSID (4) | creation: running index `lv_sub_item`. Change: '0001' for item 10, '0002' for 20, '0003' for 30 via `CONVERSION_EXIT_NUMCV_INPUT` (CC 3300-3318). **ls_sub_item is not cleared, so any other item position reuses the last posid.** |
| UPMNG (CHAR17) | STPU-UPMNG |
| EBORT | STPU-EBORT |
| UPOSZ | STPU-UPOSZ |
| UPTXT | STPU-UPTXT |

Sub-items are taken only when `UPSKZ='X'` and only for rows `WHERE item = STPO-ITEM AND upmng <> 0`.

### D.3.3 V_CHG_APPROVER and change posting CC->bapi_chg_update (CC 2968-3828)

**View:**
- Yes (1953) calls `CC->bapi_chg_update`. **Success is tested as `gv_bom IS NOT INITIAL`.** On a non-final level no posting happens and gv_bom stays initial, so the user sees the error popup even though the work item was completed. Bug; the rebuild should test `ev_is_final` instead.
- yes_reject (2362) calls `CC->bapi_update('REJECT')`.
- yes_send (2736) calls `CC->update('SENDBACK','CHANGE')`.
- Popup W_PLANT_SEL fills the PLANTS node with a per-plant flag, used by `inactive_plants`.

**Method flow:**
1. `cl_wf=>get_final` (3068). This one **does** gate the posting.
2. CRUD update of staging MAST and STKO (3096, 3115).
3. `CAD_DISPLAY_BOM_WITH_SUB_ITEMS` (3126) for the existing BOM. `e_bom_header` pre-fills `ls_header`; existing sub-items are appended to `lt_sub_item`.
4. Items:
   - Built as in D.3.2b.
   - Staging STLKN from `NUMBER_GET_NEXT` (3189).
   - STPO and STPU CRUD update (3222, 3290).
5. If final:
   - **Header** (3367-3413):
     - `matnr`, `werks`, `stlan`, `exstl`, `stlal` from MAST
     - `tcode='CS02'`
     - `datuv`, if initial: `DD.MM.YYYY` with '.' separators
     - `ztext`, `stlbe`, `aennr`, `loekz`, `bmeng`, `cadkz=' '`, `labor`, `stktx`, `losvn`, `losbs`, `stlst` from STKO
   - **Delete all items first** (3429-3473), only if STLNR is known:
     1. `CSAP_MAT_BOM_OPEN` with material, plant, bom_usage, alternative, `valid_from` = today `DD.MM.YYYY`; returns `T_STPO`
     2. For each row: `fldelete='X'`, then `CSAP_BOM_ITEM_MAINTAIN`
     3. **`BAPI_TRANSACTION_COMMIT`**
     4. `CSAP_MAT_BOM_CLOSE`
   - **`CAD_CHANGE_BOM_WITH_SUB_ITEMS`** (3496), same tables as creation, with the full new item list.
     - OK: COMMIT (3513). If `stlst = '02'`, call `inactive_plants( )` (3518). `gv_bom` = STLNR from `SELECT mast WHERE matnr AND stlal AND stlan` (3534). Long texts (3545-3711).
     - Not OK: `gv_return`. **The BOM is now committed with zero items** (the delete in step 2 was committed already).
   - Work item text: `BOM Change Request for Material <m> ,Plant <w> and Usage <u> with reference to transcation ID <t> is pending for Approval`, then `cl_wf=>complete` (3725).
   - `ev_subject`: `'Bill of Material(transid- <t> )'`, then **overwritten** with `'Bill of Material(BOM) Change request has been Approved. Transaction id- <t>'`. **ev_msg is never set** (bug).
   - `lv_msgty`: `'Bill of Material Change Request has been Approved successfully.Reference transcation ID is <t>'`
6. Not final: `cl_wf=>complete` only (3754).
7. SENDBACK (3780): `cl_wf=>sendback`, text `…has Sentback`, subject `…Change request has been Sentback from approver…`.
8. REJECT (3805): `cl_wf=>reject`, subject `…Change request has been rejected from approver…`.

**inactive_plants (CC 10544-10636):**
- Loops PLANTS rows with flag='X' that have a MAST row (matnr, plant, stlan).
- For each: `CAD_DISPLAY_BOM_WITH_SUB_ITEMS`, set header `stlst='02'`, `CAD_CHANGE_BOM_WITH_SUB_ITEMS`, COMMIT if return is 0.
- Errors are ignored.

---

## D.4 Long texts after posting (creation, change, mass none, plant none)

Done only after a successful CAD call and its commit. Language is hardcoded EN.

| Text | DB pre-step | TDOBJECT | TDID | TDNAME | Lines |
|---|---|---|---|---|---|
| BOM header (STZU) = STKO-BOM_LTEXT | `UPDATE stzu SET ltxsp='EN' WHERE stlty='M' AND stlnr=<bom>` | BOM | MZU | `sy-mandt && 'M' && stlnr` | CC 5775-5814 (CREATE_TEXT + SAVE_TEXT), commit |
| Alternative text = STKO-BOM_ALTEXT | `UPDATE stko SET ltxsp='EN'` for the max-STKOZ row | BOM | MKO | `mandt && stlty && stlnr && stlal && stkoz` | CC 5819-5861, commit |
| Item text = STPO-ITEM_TEXT | `UPDATE stpo SET ltxsp='EN'` | BOM | MPO | `mandt && stlty && stlnr && stlkn && stpoz` of the **max STPOZ item only** | CC 5866-5908, commit |

- Each text uses `tdformat='/'` and `tdspras='E'`.
- **Bug:** all item texts collected in `tline3` go onto one item, the highest STPOZ, rather than onto their own items.
- The direct `UPDATE` on standard tables bypasses change documents. Rebuild should prefer `SAVE_TEXT` with `insert='X'` plus the BOM FM's text flag, or keep the same behaviour if parity matters.

---

## D.5 Plant extension (BP): V_PLANT_MAIN / PLNT_SELECTION / V_PLANT_SELECT(_2) / V_PLANT_VIEW / V_PLANT_REVIEWER / V_PLANT_APPROVER

### D.5.1 Initiator (V_PLANT_MAIN, V_PLANT_SELECT)

**V_PLANT_MAIN:**
- Material description.
- Validation of target plants against MARC and MARD. Message: `'Material : <m> not maintained in plant : <w>'`.
- `create_assignment`: reads STKO by STLNR into node PLT_STKO.

**V_PLANT_SELECT:**
- `assign`: assigns alternatives to target plants (ASSI_PLANT / CURR_ASSI).
- Messages:
  - `'Alternative is already allocated in plant'`
  - `'First select alternative(s)'`
  - `'Lot size to cannot be less than lot size from'`
- `details`: `CSAP_MAT_BOM_READ` from the source plant/alternative.
  - Full STPO_API02 -> STPO node mapping at lines 1316-1401: field-for-field the same names (IDNRK=COMPONENT, MENGE=COMP_QTY, MEINS=COMP_UNIT, POSTP=ITEM_CATEG, POSNR=ITEM_NO, plus the remaining item fields).
  - STKO_API02 -> STKO node at lines 1469-1485 (BMENG=BASE_QUAN, BMEIN=BASE_UNIT, STLST=BOM_STATUS, STKTX=ALT_TEXT, LOSVN/LOSBS=LOT_SIZE_FROM/TO, LABOR=LABORATORY, ZTEXT=BOM_TEXT).
- New STLAL = max(MAST-STLAL in the target plant, MB_MAST-STLAL in staging) + 1.
- `yes`: `CC->plnt_submit`, then P_ALERT with an **empty receiver table**.

**CC->plnt_submit (12130-12643):**
1. `cl_wf=>start( iv_simulate='X', iv_app_id='BP', iv_gen_type=MARA-MTART, iv_gen_field=STLAN, iv_gen_field2=MAST-EXTWG )`
2. `/INOWITS/M_TRANSID_GENERATE( 'BP' )`
3. CRUD **create**:
   - MAST: `werks = ASSI_PLANT-WERKS`, `stlal = CURR_ASSI-STLAL` (ALPHA_INPUT)
   - STKO: `stlty='M'`, `stlnr = MAST-STLNR`, `stkoz='1'`
   - STPO and STPU
4. Real `cl_wf=>start`.

### D.5.2 Reviewer / Approver

**plnt_update (12645-12974):**
- Uses CRUD **create** (INSERT), so rows that already exist fail silently and edits are lost.
- Then `cl_wf=>complete`, `sendback` or `reject`.

**plant_get_data (11375-11586):**
- Staging MAST -> CURR_ASSI and MAST, with werks taken from staging.
- STPO sorted and de-duplicated by idnrk + posnr.
- STPU via `CREATE_UI->get_stpu`.
- No caller found in the views; probably the window inbound plug.

**plnt_bapi_update (11588-12128):**
- Header: `CAD_BICSK` from MAST node (matnr, werks, stlan, exstl, stlal, losvn, losbs), `tcode='CS01'`, datuv as in creation. `stlst` from staging STKO, default '01'. Other STKO fields from staging.
- Items: STPO node with an STPO_IN overlay (full MOVE-CORRESPONDING).
- Sub-items: `WHERE item = posnr OR ( stlkn = itmid AND item IS INITIAL )`.
- SORT and DELETE ADJACENT DUPLICATES by idnrk + posnr. **This drops legitimate repeated components on the same position.**
- `CAD_CREATE_BOM_WITH_SUB_ITEMS`. On error: `gv_return`. On success: COMMIT, `gv_bom`, `cl_wf=>complete`.
- **No get_final check and no long texts.**

**plnt_validation (12976):** `'Material <idnrk> is not maintained in plant <werks>'`.

---

## D.6 Mass change (MBX): V_KEYDATA_MASS_CHG, V_MASS_CHG_POPUP, V_MASS_CHG

### D.6.1 Field selection

**V_MASS_CHG_POPUP:**
- Tabs MAST / STKO / STPO.
- Uses the MASS_DDIC_CACHE node.
- The allowed field list is **hardcoded at lines 403-438**. The `DDIF_FIELDINFO_GET`, `CACS_GET_TABLE_FIELDS` and massappexit branches are commented out.
- `CC->mass_chg_read` (10812) does use `CACS_GET_TABLE_FIELDS` to get descriptions.
- Selected fields are stored in `/INOWITS/MDM_MMX`:
  - APP_ID='MBX'
  - FIELDNAME, ROLLNAME
  - TAB_NAME = 'MAST' | 'STKO' | 'STPO'
  - ZTAB_NAME = '/INOWITS/MB_' && TAB_NAME

**V_KEYDATA_MASS_CHG:**
- Select-options MATNR, plus WERKS and STLAN.
- Validations and a "proceed" count of matching BOMs.

### D.6.2 Data read and edit

**CC->mass_chg_read (10812):**
- Selects MAST / STKO / STPO by material range + werks + stlan.
- STLAL comes through STAS.
- Fills MASS_ITEM.

**carry_mass_cng (6756):** copies the MASS_HEAD values (the "set to" row) onto the selected MASS_ITEM rows.

**mbx_delete (11080):** marks a row VBKZ='D' and appends to `gt_mbx_del`.

**mbx_insert (11166):** marks a row VBKZ='I'; new STLKN = MAX(stlkn)+1.

**validation_mbx (17109-18679):**
- Collects all messages and shows them together.
- Reads /INOWITS/MDM_KEY, /INOWITS/PLNT_SL, /INOWITS/PNT_MAT, /INOWITS/UOM_QTY, MARA, MARC, MARM, MAST, T006A, T416T, T418T.
- `CP_CHK_DIMENSION` for unit checks.

### D.6.3 Workflow actions

| Method | Line | Behaviour |
|---|---|---|
| submit_mass_chg | 16182-16610 | Level 'I': transid + `cl_wf=>start('MBX')`. Level 'R': `cl_wf=>complete`. Then alert `/INOWITS/MDM_MASS`. |
| approve_mass_chg | 2468-2789 | See below |
| sendback_mass_chg | 14199 | `cl_wf=>sendback` |
| reject_mass_chg | 13065 | `cl_wf=>reject` |

**approve_mass_chg (2468-2789):**
1. Drop unselected rows. For STPO also drop VBKZ='D' rows from the update list.
2. `/INOWITS/MASS_CNG->create_data( iv_app_typ='MBX', it_tab_det, iv_tabname, iv_transid=lv_trans, it_stpo_del=gt_mbx_del )`, then `COMMIT WORK`.
3. MDM_MMX rows.
4. `stnd_update`, which calls FM `/INOWITS/MDM_MB_MASS_CHG`.
5. On errors: show the messages; the work item is not completed.
6. Otherwise:
   - `cl_wf=>complete( gv_wid )`, then `create_comm` and attachment.
   - Approval mail to the workflow creator: `M_TRANS-TOP_WI_ID` -> `SWWWIHEAD-WI_CREATOR` -> USR21 -> ADR6.
   - `send_appr_mail`.

**/INOWITS/MASS_CNG->create_data (ext/_INOWITS_MASS_CNG.abap 54-878):**
- `DELETE FROM /inowits/mass_t` and `/inowits/mbx_del WHERE transid = iv_transid`.
- For each row:
  - `lv_trans_id` starts at iv_transid and is incremented by 1 per row; this is the `sub_trans`.
  - `DELETE FROM /inowits/mb_mast|mb_stpo|mb_stko WHERE transid = lv_trans_id`, then `MODIFY`.
  - `MASS_T` row: status ' ', created_on = today, created_by = sy-uname.

**FM /INOWITS/MDM_MB_MASS_CHG (ext/MDM_MB_MASS_CHG.abap, FUGR /INOWITS/SAPLMB_GET_NUM):**
- Groups MAST / STKO / STPO per BOM (STLNR/STLAL through STAS).
- Removes VBKZ='D' items. Gives VBKZ='I' items an STLKN from `NUMBER_GET_NEXT`.
- Item mapping as D.3.2b, plus `MEINS` converted to `T006A-MSEH3`.
- Header: `CS02`; `datuv` = today DDMMYYYY; STKO fields as D.3.3.
- `CAD_CHANGE_BOM_WITH_SUB_ITEMS`, then `BAPI_TRANSACTION_COMMIT` **per BOM** on success.
- Messages:
  - S: `Material <m> Plant <w> Usage <u> Alternative BOM <a> is changed successfully`
  - E: `Material <m> Plant <w> Usage <u> Alternative BOM <a> - <e_message>`
- **No delete-all-items step**, unlike the single change flow.
- A partial failure leaves the BOMs that were already changed committed.

**V_MASS_CHG:** button and field visibility by `gv_level` (L0 initiator, L1 reviewer, L2 approver, DB display), plus messages.

---

## D.7 V_DISPLAY (display / resubmit after sendback) (1326-1600)

1. `cl_wf=>start( iv_simulate='X', iv_app_id=gv_appid )`.
2. `CC->resubmit` (BC/BP) or `CC->resubmit_chg` (BX). These rewrite staging from the context.
3. Real `cl_wf=>start`.
4. **`UPDATE /inowits/m_trans SET status = '01' WHERE transid = …`** (direct, outside CL_WF).
5. `gv_m_comm->update('BOM')`, `attach_dms`, `invalidate`, `set_read('-')`, then an info popup.

---

## D.8 Tables read and written by this slice

**Written:**
- Staging: /INOWITS/MB_MAST, MB_STKO, MB_STPO, MB_STPU, MB_HEAD, MASS_T, MDM_MMX, MBX_DEL
- Workflow: /INOWITS/M_TRANS (via CL_WF and V_DISPLAY), /INOWITS/WF_COUN (CL_WF)
- Standard (direct UPDATE): STZU, STKO, STPO, field LTXSP
- Long texts (STXH/STXL via SAVE_TEXT)
- SAP BOM tables via CAD / CSAP FMs
- Number range /INOWITS/N

**Read:**
- Standard: MAST, STKO, STPO, STAS, MARA, MARC, MARD, MARM, T006A, T416T, T418T
- Custom: /INOWITS/BOM_CFT, /INOWITS/MDM_KEY, PLNT_SL, PNT_MAT, UOM_QTY
- Workflow and users: SWWWIHEAD, SWWUSERWI, USR21, ADR6

**Not touched by the WD:** /INOWITS/MB_LOG (report /INOWITS/BOM_CHANGE_LOG only) and /INOWITS/MB_SUCCESS_ST (mass-create FM only).

---

## D.9 Known bugs to replicate or fix (decide explicitly)

1. Creation posts at every approval level, because `get_final` is ignored in bapi_update_mlb.
2. `SELECT SINGLE stlnr FROM mast WHERE matnr` has no plant, usage or alternative filter.
3. All item long texts land on the max-STPOZ item.
4. In the change flow, the committed delete-all runs before CAD_CHANGE, so a failure leaves an empty BOM.
5. The change approver tests success by `gv_bom`, so a non-final approval shows an error popup.
6. Change `ev_msg` is never set, and `ev_subject` is overwritten.
7. `ls_header` and `ls_sub_item` are not cleared, so STLAL and POSID carry over between heads and items.
8. Plant reviewer uses INSERT, so edits are silently lost.
9. Plant approver de-duplicates by idnrk+posnr.
10. Reviewer staging writes `stlnr=POSTP` and `stlkn=POSNR`.
11. CRUD read uses LIKE-prefix matching.
12. Language EN is hardcoded.

---

## D.10 Running the rebuild IN PARALLEL with the Web Dynpro: clash points

| # | Area | Clash | Recommendation |
|---|---|---|---|
| 1 | TRANSID | `/INOWITS/M_TRANSID_GENERATE` = MAX+1 with no enqueue or number range, INSERT without sy-subrc check, `WAIT 1 SECONDS`. Two UIs creating at the same second get duplicate keys (one INSERT fails silently) or a shared TRANSID. | Call the **same FM** (do not re-implement it), then re-read M_TRANS to confirm. If a new FM is allowed, wrap it in an enqueue (e.g. `ENQUEUE_E_TABLE` on /INOWITS/M_TRANS). |
| 2 | Mass sub-transids | `MASS_CNG->create_data` assigns `sub_trans = transid+1, +2…` **after** generation. The generator does take MAX(MASS_T-SUB_TRANS), but between generation and create_data a WD user can generate the same numbers. create_data then **DELETEs MB_MAST/STPO/STKO rows for those IDs**, which belong to another request. | Serialize mass approvals (enqueue), or reserve the sub-range first. Same exposure exists WD-to-WD today. |
| 3 | Item counter | `NUMBER_GET_NEXT '/INOWITS/N' '01'` is shared | Safe (number ranges are locked), as long as you use the same object. |
| 4 | Locks | No enqueue on staging rows or on TRANSID anywhere in the WD. Two users (one per UI) can open the same work item and both post. CAD FMs only lock the BOM during the call. | Before posting, check the work item status with `SAP_WAPI_GET_WORKITEM_DETAIL` (must be READY/STARTED). Do not invent a new lock object that WD does not honour; it will not protect against WD users anyway. |
| 5 | SY-UNAME in workflow | `cl_wf=>complete/sendback/reject` call `SAP_WAPI_WORKITEM_COMPLETE` with no actual_agent. The calling user must be a possible agent of the work item. `start` uses `IV_UNAME` / sy-uname, and M_TRANS-USER_ID = sy-uname. | The new backend must run these calls **as the real end user** (principal propagation / named RFC user), not a technical user. Otherwise completion fails or is recorded against the wrong person, and mails go to the wrong initiator. |
| 6 | M_TRANS status | CL_WF sets 02/03/04/05. V_DISPLAY writes '01' directly. Both UIs list "my requests" from M_TRANS. | Write status only through CL_WF (and the same direct '01' on resubmit) so both UIs agree. |
| 7 | Commits | CRUD MODIFY has no commit; WD relies on the roundtrip commit or a later BAPI commit. `update()` commits explicitly after deleting staging STPO. CL_WF commits internally. CAD paths commit several times. | In an OData/RFC backend, call COMMIT exactly where WD does. Do not wrap everything in one LUW expecting rollback: CL_WF and the posting already commit midway. |
| 8 | Partial posting | Multilevel creation commits each head BOM; on failure WD relies on the user pressing OK to run `del_created_bom`. Change commits the delete-all first. | The rebuild must run the same compensation (CREATE_UI `del_created_bom` logic) automatically on failure. Flag the empty-BOM risk on change. |
| 9 | Staging shape | WD reviewer writes `stlnr=POSTP`, `stlkn=POSNR`, `sl_no` = count; MB_HEAD holds the multilevel structure. A request created in one UI may be reviewed in the other. | The new UI must read and write staging in exactly this shape (including the oddities), or WD screens will show wrong data. |
| 10 | Work item text / app IDs | The WD inbox and UWL depend on app IDs BC/BX/BP/MBX and the gen_type/gen_field mapping (MTART, STLAN, EXTWG) for agent determination. | Use identical values. |
| 11 | Hardcoded EN, DATUV rules | Different valid-from or language would create differences between BOMs posted from the two UIs. | Copy the rules: today-60 for usage 1 in multilevel creation; today otherwise. |

---

# E. `/INOWITS/MB_CREATE_UI` "Bill of Material Views": item entry, item checks, sub-items, documents, texts, multilevel BOM

Scope: the embedded component that `/INOWITS/MB_CREATION_PROC` (ZMDM_BOM) uses to enter BOM header data, items, sub-items, documents and texts, and the multilevel BOM (MLB). The workflow, staging writes and posting are covered in sections A, C and D. This section covers what happens inside the item UI and gives the rules a backend rebuild must reproduce.

Sources:
- `cu/src/*.abap`: one file per controller or view, downloaded with ADT. **All line numbers are file lines**, CRLF stripped.
- `cu/xml/*.xml`: view layouts (fetched read-only with ADT `GET /sap/bc/adt/wdy/views/%2finowits%2fmb_create_ui/<view>`). The read-only, visible and binding facts in section 3 come from these files.
- `cu/xml/component.xml`: component usages.
- `ext/mdmcfg/cc.abap`: the rules engine `/INOWITS/MDM_CONFIG`.
- Read-only SQL on EDS client 900: `/INOWITS/RULE_*`, `/INOWITS/FLD_DEF`, `/INOWITS/MASS_F`/`MASS_IN`, `/INOWITS/UOM_QTY`, `/INOWITS/PLNT_SL`, and DD03L.

Where no file is named, the line number refers to `COMPONENTCONTROLLER.abap` of MB_CREATE_UI. That is **not** the MB_CREATION_PROC controller that section A numbers.

About two thirds of the controller is commented-out code. For example, `validation` runs from 6441 to 11362, but 6442-8416 is an older copy that is fully commented out. This section describes **live code only**. Where a block is dead or does nothing, it says so explicitly.

---

## 0. TL;DR for the rebuild

1. **One central item check, `validation( )` (8417-11362).** It runs for a single STPO row. It runs on ENTER in the grid, on the Detail button, on OK in the item popup, for every non-empty row in `validation_all` (the creation proc calls this on Submit/Simulate), and, in MLB mode, for every row on **every round trip** (`STPO_MAT_MLB.wddomodifyview` → `stpo_enter`, 1301 / 3189-3192).
2. `validation_all` (11364-11602) checks, in this order:
   1. `validate_stko` (header): status, lab/office, base quantity, alternative text, BOM group characters.
   2. "L item without material".
   3. `validation` for every row with a component (IDNRK).
   4. "at least one item".
   5. `validate_item_basic`: check-table checks on the detail fields and documents.
   6. Renumbering of items to 10, 20, 30 …
3. Errors are reported with WD message-manager texts, not T100 messages. All texts are listed below. Error state is kept in `gv_error_item` / `gv_err_item` / `gv_flag` / return `gv_flag1`. The return value is `'X'` = OK.
4. Item categories that are actually used: **L** (the default, forced, see 2.3), **T** (text), **D** (document), **K** (class, only for a configurable header), **R** (variable size). Any POSTP must exist in T418.
5. Defaults applied by the UI:
   - All categories: DATUV = today, DATUB = 99991231.
   - L: MEINS = MARA-MEINS. STLKZ = 'X' when the component has its own BOM (a MAST row exists).
   - D: MENGE = 1, MEINS = ST.
   - T: FMENG = 'X' and KTEXT = POTX1.
   - K: MEINS/POTPR/CLOBK/CLMUL/CVIEW from KLAH.
   - R: MENGE = ROANZ, ROMEN = ROANZ, ROKME = ROMEI, ROAME = 'ST'.
   - Header: STLST = '01', BMENG = existing STKO-BMENG or 1, BMEIN = MARA-MEINS, LABOR and GROES from MARA, DATUV = today.
6. Sub-items (STPU) are kept in controller attribute `lt_stpu`. The rules: UPOSZ required and unique, UPMNG > 0. The sum of UPMNG overwrites the item MENGE, and the item then gets UPSKZ = 'X' and a read-only quantity.
7. MLB buffer:
   - `gt_bom_ztable` (rows of `/INOWITS/MB_HEAD`: TRANSID, HEAD_ID, IDNRK, POSNR, POTX1, POSTP) holds the tree.
   - `gt_stpo_item` (full STPO rows) holds the item data.
   - The `BOM_STACK` / `ROAD_MAP` nodes hold the drill-down path.
   - The interface methods `get_mlb_buffer` / `get_mlb_ztable` / `copy_disp_to_buffer` / `del_created_bom` are what MB_CREATION_PROC uses.

---

## 1. Component structure

### 1.1 Component usages (`cu/xml/component.xml`)

| Usage | Component | Purpose |
|---|---|---|
| PROCESS_UI, MB_PROC | /INOWITS/MB_CREATION_PROC | Parent process. `validation` gets its interface at 8464, but the reference is not used further |
| RULES_ENGINE | /INOWITS/MDM_CONFIG | `set_rules` → `set_init`, with lv_app = 'B' (3388-3422) |
| DUPLICATE_ALV | SALV_WD_TABLE | "Duplicate Check" popup (W_DUPLICATE) |
| OVS_MATNR, OVS_DRAD, OVS_DRAD_ITEM, OVS_ITSOB, OVS_STPOBAS, OVS_STPOBAS1 | WDR_OVS | Value helps (section 6.2) |
| DASHBOARD | /INOWITS/MDM_DB | Not used in the item logic |

### 1.2 Views (windows `W_*` only embed them)

| View | Content | Window / popup |
|---|---|---|
| V_MAIN | Tabstrip Material / Document / General, plus header/item/sub-item containers | W_MAIN |
| STPO_MAT | **Single-level item grid** (node STPO), 17 rows | in V_MAIN |
| STPO_MAT_MLB | **Multilevel grid**: road map, tab General (TBL_MAT_CP), tab Class (K items), Excel download and upload, "Add component" | W_MLB |
| STPO_MLB | Older MLB grid on node BOM_ITEMS (tabs Material / Document / General) | W_MLB (legacy) |
| STPO_DOC / STPO_GEN | Read-only alternative tab tables over STPO | V_MAIN tabs |
| V_ITEM | Item detail popup with tabs: Basic (STPO_BAS), Status/long text (STPO_STS), Sub Item (STPU_SUB), Document assignment (STPO_DOA), Variable size (STPO_VAR), Class (STPO_CLS), Class recursion (STPO_CL_R). Also hidden STPO_AMS/ADM and a "Generate" button | W_ITEM |
| ST_HEAD | Header popup (STKO_QAS, STKO_ADD, STPO_ADM, STPO_ASSI) with OK | W_HEADER |
| MAST_INIT | Key data, all read-only except EXSTL | |
| STPO_DISC | Discontinuation (KZAUS/NFEAG/NFGRP) | W_DISCOUNT |
| V_ALTER_ITEM | Alternative item (EWAHR/ALPST/ALPRF/ALPGR) | W_ALTER_ITEM |
| DOC_TEXT | D-item popup (DOKAR/DOKNR; DOKVR/DOKTL read-only) | W_DOC_TEXT |
| (window W_ICAT_T) | T-item popup (POTX1) | W_ICAT_T |
| (window W_CLASS_POPUP) | K-item popup (KLART/CLASS) | W_CLASS_POPUP |
| STPO_TEXT | Item long text editor | W_STPO_TEXT |
| V_ADD_MATNR | "Adding Additional Component" (MATNR/MENGE/MEINS/AUSCH) | W_ADD_MATNR |
| V_DUPLICATE | ALV of an identical existing alternative | W_DUPLICATE |

### 1.3 Context nodes of the component controller (generated interface, lines 9-1456)

| Node | Type / fields | Use |
|---|---|---|
| MAST | `/INOWITS/MB_MAST` | Key data. Fields read here: MATNR, WERKS, STLAN, STLAL, EXSTL, TRANSID |
| STKO | all `/INOWITS/MB_STKO` fields | Header |
| STPO | all `/INOWITS/MB_STPO` fields, plus UI fields TABLE_POPIN, FLAG, UPOSZ, UPMNG, EBORT, UPTXT, ITEM, ITEM_TEXT, AUSKZ, READ_QTY, ITEM_READ, ICON, TOOLTIP, OLD_MATNR | Item grid (multiple rows) |
| STPO_IN | MB_STPO fields + SL_NO (INT4) + ITEM | The single item being edited in the detail popup |
| STPU | MANDT, TRANSID, STLTY, STLNR, STLKN, STPOZ, UPOSZ, UPMNG, EBORT, UPTXT, ITEM, SITEM, READ_ITEM | Sub-items of the selected item |
| STPO_CLS | IDNRK, REKRI, REKRS, CLASS, AUSKZ | Class recursion list |
| STPO_HDR | `/INOWITS/MB_HEAD` | MLB buffer row |
| BOM_ITEMS | ICON, TRANSID, POSNR, POSTP, IDNRK, KTEXT, MENGE, MEINS, STLKZ, UPSKZ, DATUV, DATUB, DUMPS, SORTF, IDENT, AENRA, ALPGR, FMENG, LTXPO, DOKNR, DOKAR, DOKTL, DOKVR, OBTSP (typed `/INOWITS/MLB_ALL-*`), OLD_COMP | Legacy MLB grid |
| BOM_STACK | MATNR | MLB drill-down path. The top of the stack is the "current head" |
| ROAD_MAP | DESC, ENABLE, NAME, TEXT_DIRECTION, TOOLTIP, TYPE, VISIBLE | Road map steps (one per stack level) |
| DRAD | `/INOWITS/MB_DRAD` | Document links. The **same node** is used for header documents (STPO_ASSI) and item documents (STPO_DOA) |
| DUPLICATE | STLAL, IDNRK, MENGE, MEINS, DATUV, DATUB, POSTP, LGORT, TRANSID | Content of the duplicate popup |
| ADD_MATNR | MATNR, MENGE (KMPMG), MEINS, AUSCH | Additional-material popup |
| DESCRIPTION | COM_TXT, CAT_TXT, MAKTX, WTEXT, ATEXT, LAB_TEXT, KLATX, PTEXT, ITEM_TXT | Display texts |
| FLD_VISI | V_SANKO, V_SANIN, V_RVREL, V_SANFE, V_SANKA | Enabled state of the relevancy flags (section 3.3) |
| ITEM_VISI | DISC, ALTER | Visibility of the Discontinuation and Alternative buttons |
| VISIBILITY | ITEM, CLASS | Visibility of the Variable-size and Class tabs |
| VISIBLE_ITEM | VISI_SUB_ITEM | Visibility of the Sub-item tab |
| VISIBLE_MATNR | ADD_MATNR, REMOVE_BUTTON | Toolbar buttons in MLB |
| VISI_ITEM_NEW | ADD_DATA | "Additional data" block in STPO_STS (hidden for T) |
| ITEM_TEXT | ITEM (string) | Long text editor |
| ITM_TXT | TEXT | "The selected item : … " caption |
| RD_BTN | CURRENT, ALLVERSION, KEY_TO_SELECT, BOOL | Documents: radio buttons current / all versions |
| APP_ID | APP_ID, TRANSID | Application id (BC / BX …) |
| ASSI_PLANT, ASSIGNED_PLANT | WERKS(, WTEXT) | Plant override. If set, it replaces MAST-WERKS in all checks (8443, 8638) |
| FILE | FILE_NAME, FILE_TYPE, FILE_CONTENT | Excel upload |
| EXIST_BOM_MATNR, NO_RULE, STPO_ROW_SLE, TRANSACTION, VIEW_READ_ONLY | | Helpers |

### 1.4 Controller attributes used (no source in the download; inferred from use)

| Attribute | Meaning |
|---|---|
| `gv_flag`, `gv_initial`, `gv_error_item`, `gv_err_item` | Validation state. `gv_error_item` = hard error found in this call. It is copied to `gv_err_item` at the end (11352). `gv_err_item` is cleared **only** at the end of `validation_all` (11599-11600) |
| `gt_bom_ztable` (`/INOWITS/MB_HEAD` rows) | MLB tree |
| `gt_stpo_item` (STPO rows) | MLB item data |
| `gt_matnr` | Components that already have a BOM (from MAST) |
| `lt_stpu` | Sub-item buffer for all items |
| `lt_stpo` | STPO_IN rows |
| `gt_view_readonly`, `gs_view_readonly` | Every view registers its own reference here so that the proc can make all views read-only (`get_readonly_buffer`, 2243) |
| `lv_win_item` | Item popup window |
| `gv_wd_context` | Context reference |

### 1.5 Interface methods (`/INOWITS/IWCI_MB_CREATE_UI`), the methods MB_CREATION_PROC calls

| Method | Lines | Signature | What it does |
|---|---|---|---|
| validation | 8417-11362 | IMPORTING gv_app, gv_transid, ie_le_stpo, zwdevent → RETURNING gv_flag1 | Full single-item check (section 2) |
| validation_all | 11364-11602 | gv_app, gv_transid, iv_plnt → gv_flag1 | Header check plus all items (section 2.1) |
| validate_mlb_icat | 4826-6183 | → ev_error | Item-category check over BOM_ITEMS in the MLB (legacy, section 5.4) |
| stpu / get_stpu | 3681 / 2254 | returns / sets `lt_stpu` (`/INOWITS/MB_STPU_TT`) | Sub-item buffer in and out |
| stpu_validation | 3685-3939 | → ev_error | Sub-item checks (section 4.1) |
| get_mlb_buffer | 2129-2162 | → et_bufer (`/INOWITS/MB_HEAD_TT`) | Takes the current grid (rows with POSTP, IDNRK ALPHA-converted), appends `gt_stpo_item` to it (local only) and returns `gt_bom_ztable` |
| get_mlb_ztable | 2164-2241 | – | Reload an MLB request (section 5.5) |
| copy_disp_to_buffer | 1488-1575 | iv_matnr optional | Save the visible grid into the buffer (section 5.2) |
| del_created_bom | 1584-1697 | it_succ (`/INOWITS/MB_HEAD_TT`) | After a partial post (section 5.6) |
| set_stpo_by_header | 3540-3581 | iv_matnr | Show the items of one head (section 5.2) |
| get_readonly_buffer | 2243-2252 | – | Binds VIEW_READ_ONLY with `gt_view_readonly` |
| set_transid | 3583 | – | Empty |

---

## 2. Item checks (exact texts)

Notation: **AE** = `report_attribute_error_message` on the STPO element (the field is in brackets). **E** = `report_error_message` (no field). "hard" = sets `gv_error_item='X'` (which becomes `gv_err_item` → the call returns not-OK). "soft" = only clears `gv_flag` / `gv_flag1` locally. "err" = sets `gv_err_item` directly.

Before the checks:
- Every IDNRK goes through `CONVERSION_EXIT_ALPHA_INPUT` (8579-8588, 8643).
- The plant is `ASSI_PLANT-WERKS`, else `ASSIGNED_PLANT-WERKS`, else `MAST-WERKS` (8443-8445, 8638-8640).
- The row is the event element, else `ie_le_stpo`, else the lead selection (8600-8636).

### 2.1 `validation_all` (11364-11602)

| # | Condition | Message | Line |
|---|---|---|---|
| 1 | `iv_plnt` is initial → `validate_stko` (section 2.4). Any header error stops all item checks (the item checks run only if `lv_stkol_err` is initial) | see 2.4 | 11402-11408 |
| 2 | Any row with POSTP = 'L' and empty IDNRK. Only the first such row is reported | AE(IDNRK) 'Material is a required entry for item category L' | 11420-11432 |
| 3 | For each row with IDNRK ≠ space: `gv_flag1 = validation( ie_le_stpo = row )` | | 11447-11466 |
| 4 | No row has an IDNRK | E 'Please maintian atleast one item' (sic). gv_flag1 = '' | 11468-11474 |
| 5 | If `gv_err_item` is set, **EXIT** (gv_err_item stays set) | | 11484-11486 |
| 6 | Otherwise `validate_item_basic` (section 2.3) and `re_arrange_item` (POSNR = 10, 20, 30 … in grid order, 3093-3115). **Note:** the errors from validate_item_basic do **not** change `gv_flag1`, so they show on screen but do not block | | 11496-11500 |
| 7 | Clear `gv_err_item` and `gv_error_item` | | 11599-11600 |

The result is the `gv_flag1` of the **last** row validated, plus rule 4.

### 2.2 `validation` (single row), in execution order

**A. Component existence and status. These checks run for every category whenever IDNRK is filled.**

| Cond | Message | Type | Line |
|---|---|---|---|
| IDNRK not in MARC for the plant | E 'The material <idnrk> does not exist in plant <werks>' | hard | 8655-8679 |
| `validate_recursive(idnrk)` true. This means **only** idnrk = top of BOM_STACK (or MAST-MATNR). The CS_RC_NFMAT_CHECK call inside it is commented out (6185-6240) | AE(IDNRK) 'BOM is Recursive for component <idnrk>' | hard | 8685-8710 |
| (The duplicate-component-in-grid check at 8727-8744 is commented out. Same-component duplicates inside one BOM are **allowed**) | – | – | 8727 |
| MARA-LVORM = 'X', else MARC-LVORM = 'X' for the plant | AE(IDNRK) 'Material <idnrk> has been marked for deletion' | hard | 8746-8783 |
| IDNRK empty | KTEXT cleared | – | 8784-8790 |
| IDNRK and MEINS filled: `CONVERSION_EXIT_CUNIT_INPUT`, then `MD_CONVERT_MATERIAL_UNIT` (matnr, from MARA-MEINS to entered MEINS, qty 1) fails | AE(MEINS) 'Unit of Measure <meins> not supported for material  <idnrk>' | hard | 8826-8883 |
| MARC-SCHGT = 'X' (bulk material in the plant) | AE(IDNRK) 'Material <idnrk> is marked as bulk material' | hard | 8886-8910 |
| Duplicate alternative (section 2.5). Only when IDNRK, MEINS and MENGE are filled and app ≠ 'BX' | popup "Duplicate Check" | hard | 8915-9210 |
| MARC-MMSTA = 'BL' | AE(IDNRK) 'For Material <idnrk> material status BL (Block for All Transations) does not allow BOM maintenance' | hard | 9213-9233 |
| (9241-9376: LGORT checks are commented out. `/INOWITS/PLNT_SL` is checked by the mass-change path only, section A) | – | – | 9241 |
| MENGE > `/INOWITS/UOM_QTY-MENGE` for the MEINS. The table is empty on EDS | AE(MENGE) 'Maximum quantity for UOM <meins> is <max>' | hard | 9377-9401 |
| (9464-9487: the POSTP C/L VERP check is commented out. It survives only in validate_mlb, section 5.4) | – | – | 9464 |
| POSTP filled and not in T418 | AE(POSTP) 'Please provide the correct item category' | hard | 9488-9504 |
| POSTP ≠ 'T' and IDNRK not in MARA | AE(IDNRK) 'Please Enter Valid Component' | hard | 9577-9595 |
| MARA-MSTAE = '02' | AE(IDNRK) 'For Material <idnrk> ,material status 02 Blocked for task list/BOM does not allow BOM maintenance' | hard | 9601-9613 |
| MARA-MSTAE = 'Z1' | AE(IDNRK) 'For Material <idnrk> ,material status Z1 Blocked for All does not allow BOM maintenance' | hard | 9615-9627 |
| IDNRK not in MARC for the plant | AE(IDNRK) 'Material :  <idnrk>  not maintained in plant :  <werks>' | hard | 9638-9663 |
| **BOM group (EXSTL):** `CS_BT_MASTB_READ` (etrtyp 'A', MAST matnr/stlan/werks) returns STZUB. If `STZUB-EXSTL ≠ MAST-EXSTL` | AE on **MAST**-EXSTL: 'BoM Group <exstl> already exists.' | hard | 9679-9721 |
| Repeated MARC check, which also copies WERKS to PSWRK (local only) | same text as above | hard | 9729-9762 |
| IDNRK filled, POSTP empty | AE(POSTP) 'Please fill the Item category' | soft | 9774-9790 |

Note on EXSTL: as coded, the check fires whenever the existing BOM group differs from the entered one. That includes a new BOM with an entered EXSTL (where STZUB-EXSTL is empty). Port it as: "If a BOM header (STZU) already exists for MATNR/WERKS/STLAN, the entered EXSTL must equal STZU-EXSTL." Flag this as a behaviour to confirm with the business.

**B. Category branch.** The top-level IF is at 9794: `IF idnrk IS NOT INITIAL … ELSEIF postp='D' … ELSEIF 'K' … ELSEIF 'R' … ELSEIF 'T' … ELSEIF idnrk IS INITIAL`.
- Consequence: **any row with a component goes through the "material" branch (B1) whatever its POSTP**.
- The D, K, R and T branches are reached only when IDNRK is empty. So the R checks "Material is a required entry for item category R" and the "Do not enter material for …" messages are effectively unreachable.

**B1. Material branch (IDNRK filled; L, and in practice any category with a material)**

| Case | Action / message | Line |
|---|---|---|
| POSTP filled and MENGE empty, with a row element: | | 9813-10269 |
| – STLKZ | 'X' if a MAST row exists for IDNRK, else ' ' | 9819-9838 |
| – FMENG and ALPGR both filled | AE(ALPGR) 'Fixed quantity not supported for alternative items' (err), then `item_visibility` | 9846-9858 |
| – KZKUP and ALPGR both filled | AE(ALPGR) 'Item can be either co-product or alternative item' (err) | 9860-9871 |
| – SCHGT and SANKA both filled | AE(SCHGT) 'Bulk material not allowed for items relevant to costing' (err) | 9873-9884 |
| – SCHGT and LGORT both filled | AE(LGORT) 'Storage location not supported for bulk material' (err) | 9887-9898 |
| – NETAU empty and AVOAU filled | AE(AVOAU) 'Operation scrap can only be maintained in connection with net indicator' (err). Reported twice | 9900, 9938 |
| – MEINS empty: | MEINS := MARA-MEINS, DATUV := today, DATUB := 99991231 | 9953-9977 |
| –– POSTP not T/D and REKRS empty: `validate_recursive` | AE(IDNRK) 'BOM is Recursive for component <idnrk>' **and** AE(REKRS) 'Please click the check box Rec. allowed in the Item Details' | 9979-10005 |
| –– IDNRK = MAST-MATNR | AE(IDNRK) 'BOM is recursive,if want to continue with same component please click the Recursive allowed in Basic data'. Then `CSEP_MAT_BOM_SELECT_WHERE_USED(idnrk)`. If the material is used somewhere and REKRS is empty: AE(IDNRK) 'BOM is Recursive' + AE(REKRS) 'Please click the check box Rec. allowed in the Item Details' | 10008-10065 |
| – MEINS filled (ELSE at 10068) | E 'Please fill the Quantity', plus the same five field checks again (10080-10145). **So the quantity is mandatory once the unit is set. On the first ENTER the unit is defaulted and the quantity error appears on the next round trip** | 10068-10267 |
| POSTP, IDNRK and MENGE all filled (10271): | | 10271-10573 |
| – | `item_visibility`, STLKZ as above, MEINS/DATUV/DATUB default as above | 10281-10329 |
| – REKRS empty and POSTP not D/T: `validate_recursive`, or IDNRK = MAST-MATNR | AE(IDNRK) 'BOM is Recursive for component <idnrk>' + AE(REKRS) 'Please click the check box Rec. allowed in the Item Details' | 10332-10370 |
| – KZKUP set. **Co-products are always rejected** | AE(KZKUP) 'Co-products not supported for material <idnrk> <werks>' (err) | 10429-10455 |
| – FMENG+ALPGR / KZKUP+ALPGR / SCHGT+SANKA / SCHGT+LGORT / NETAU+AVOAU | same texts as above (err) | 10463-10528 |
| – | `step_validation` (pad the grid back to 17 rows, 3587-3679) | 10572 |

**B2. D item (IDNRK empty)** (10575-10816)

| Case | Action / message |
|---|---|
| DOKNR empty | AE(DOKNR) 'Please Fill the Document' + AE(DOKAR) 'Please Fill the Document type'. ('Do not enter material for item category D' is unreachable.) |
| DOKNR filled, DOKAR empty | AE(DOKAR) 'Please Fill the Document type'. Then DOKAR/DOKVR/DOKTL := `SELECT SINGLE … FROM drad WHERE doknr` (first hit), MENGE := 1.000, MEINS := 'ST', DATUV := today, DATUB := 99991231 |
| DOKNR and DOKAR filled | Same DRAD lookup and defaults (MENGE 1, MEINS ST, dates). `gv_flag` = X. `step_validation` |
| KZKUP set (any case) | AE(KZKUP) 'Co-products not supported for material <idnrk> <werks>' |

**B3. K item** (10818-10998)
- Allowed only when the **header** material has MARA-KZKFG (configurable). Otherwise AE(POSTP) 'Item category K only supported in configurable BOMs'.
- KLART empty: AE(KLART) 'Please fill the Class type', AE(CLASS) 'Please fill the class', AE(MENGE) 'Please fill the Quantity'.
- CLASS empty: AE(CLASS) 'Please fill the class' + quantity message.
- MENGE empty: AE(MENGE) 'Please fill the Quantity'.
- All filled: POTPR, CLOBK, CLMUL, CVIEW and MEINS := KLAH (klart, class). STLKZ from MAST. Dates defaulted. `step_validation`.
- `visible_item` shows the Class tabs (11714-11729).

**B4. R item** (11000-11216). `visible_item` shows the Variable-size tab.

| Case | Message / action |
|---|---|
| IDNRK empty | AE(IDNRK) 'Material is a required entry for item category R' |
| ROMS1 empty | AE(ROMS1) 'Please fill the size 1 in item details' (E if there is no element) |
| ROMEI empty | AE(ROMEI) 'Please fill the size 1 unit of Measurement in item details' |
| ROANZ empty | AE(ROANZ) 'Please fill the Number in item details' |
| All filled | ROAME := 'ST', ROMEN := ROANZ, ROKME := ROMEI, **MENGE := ROANZ**, MEINS := ROAME (still empty at that point), dates. `step_validation` |

**B5. T item** (11218-11342)
- POTX1 empty: AE(POTX1) 'Please Fill the Item text1'. ('Do not enter material for item category T' is unreachable.) KTEXT := STPO_IN-POTX1.
- POTX1 filled: KTEXT := POTX1, DATUV/DATUB defaulted, **FMENG := 'X'**. MENGE and MEINS are **not** defaulted (that code is commented out at 11266-11281).
- KZKUP set: co-product message.

**B6. IDNRK and POSTP both empty** (11344-11348): the row is treated as empty (`gv_initial` = X), and the result is OK.

**End** (11352-11360): `gv_error_item` → `gv_err_item`. The method returns `gv_flag1 = ''` if `gv_err_item` is set, else 'X'.

### 2.3 `validate_item_basic` (4145-4567). Detail fields of the lead-selected STPO row, plus DRAD

| Field | Check | Message |
|---|---|---|
| RFPNT | TCNRFP | 'Please Enter valid Reference Point' |
| VERTI | T437V (vertl), then T437V (vertl, werks) | 'Please Enter valid Distribution Key' / 'Distribution key not defined in selected plant' |
| DSPST | T414-DISPO | 'Please Enter valid Explosion Type' |
| ERSKZ | T413 | 'Please Enter valid Spare part indicator Type' |
| SANKA | TCK08-SELKZ | 'Please Enter valid Costing relevency' |
| PRVBE | PVBE (prvbe, werks) | 'Please Enter valid Supply Area' |
| BEIKZ | T417 | 'Please Enter valid Mat. Provision Ind.' |
| NLFMV | T006, DIMID = 'TIME' | 'Please Enter valid Oper.LT offset.' |
| LGORT | MARD (lgort, matnr = IDNRK, werks) | 'Please Enter valid Prod. Storage location.' |
| ITSOB | T460A for the plant. Remove rows with CLCOR, DUMPS, REWFG and REWRK all empty, and rows with REWFG set but REWRK empty. The SOBSL must be in what is left | 'Please Enter valid Special procuremnt.' |
| DRAD rows (rows with DOKAR and DOKNR both empty are removed) | DOKAR required; DOKNR required (stop at the first missing one); DOKAR must be in TDWO with DOKOB = 'STPO_DOC' **joined to DRAT**; DOKNR must be in that DRAT set | 'Please Enter Document Type.' / 'Please Enter Document Number.' / 'Please Enter valid Document Type.' / 'Document <doknr> does not exist' |
| RVREL | Value must be 'X' or 'x' | 'Relevent to sales <v> not defined' |
| STPO_CLS | A row with IDNRK = header MATNR and REKRS empty | AE on STPO_CLS: 'Component <matnr> causes recursiveness'. Then sets STPO-REKRS = 'X' automatically |

### 2.4 `validate_stko` (6319-6439). Header

| Field | Rule | Message |
|---|---|---|
| STLST | Required, and must be in T415S | 'Please Fill BOM Status' / 'Please enter valid BOM Status' |
| LABOR | If filled, must be in T024L | 'Please enter valid Lab/Office' |
| BMENG | Required | 'Please enter base quantity' |
| STKTX | Required | 'Please enter Alt text field' |
| MAST-EXSTL | Must not contain any of `~!@#$%^&*()_+{}\|:"<>?,/\;` | 'Please do not enter special charactars for BOM Group' |

ST_HEAD OK (420-449):
- `LOSBS < LOSVN` → 'Lot size to cannot be less than lot size from' (LOSVN).
- Then the same DRAD checks as in 2.3 (`validation_drad`, 325-414).
- The popup closes only when there are no errors.

STKO_ADD.description (540-622): LABOR not in T024X → 'Please enter the valid entry'. STLST not in T415S → 'Please enter valid BOM Status'.

### 2.5 Duplicate alternative check (8915-9210)
- Condition: IDNRK, MEINS and MENGE filled, and app ≠ 'BX'.
- Read MAST for header MATNR/WERKS/STLAN. For **each existing alternative**, call `CSAP_MAT_BOM_ITEM_SELECT` (valid_from = valid_to = today, external format) → component, unit, issue location.
- Build `lt_stpo_2` = the current grid rows with a component plus the existing items. Sort by IDNRK/MENGE/MEINS/LGORT and remove duplicates.
- If the count is unchanged (that is, **every item of the existing alternative matches an entered row on IDNRK+MENGE+MEINS+LGORT**), that alternative's items go to node DUPLICATE (DATUB defaults to 99991231). Window `W_DUPLICATE`, title "Duplicate Check", opens, and the call is hard-failed.
- Port it as: "reject if an existing alternative of the same MATNR/WERKS/STLAN has an item set that is a subset of the entered items (compared on component+quantity+unit+storage location)".
- Bug to keep in mind: the ALPHA conversion at 9064 converts the wrong variable (it has no effect).

### 2.6 Other item messages outside `validation`

| Where | Condition | Message |
|---|---|---|
| CC `item_visibility` 2821-2894 | POSTP L or R → Discontinuation button visible. NFEAG and NFGRP both filled | AE(NFEAG) 'Please enter either a discontinuation group or a follow-up group' (hard) |
| | POSTP not D/T and ALPGR filled | ALTER button visible |
| STPO_BAS.onactionval_diss 963-1016 | NFEAG+NFGRP both filled / KZAUS (MARC, filled in STPO_DISC.wddoinit 331-338) empty but NFEAG filled | 'Please enter either a discontinuation group or a follow-up group' / 'Discontinuation not defined for material' |
| STPO_BAS.onactionalt_val 801-917 | ALPRF contains letters | 'Entered value is not a number' (ALPRF) |
| | EWAHR longer than 4 characters | 'Entry is too long' (EWAHR) |
| | ALPST not in fixed values of domain CS_ALPST (`DD_DOMA_GET`) | 'The entered value is not on the list of valid values' (reported on EWAHR) |
| CC `validation_item` 11604-11671 (not called from the item flow) | KZCLB set without KLART / KLART not in TCLA | 'Selection condition only supported if you enter a class type' / 'Class type not defined - please check your entry' |
| STPO_MAT.description 1041-1173 | IDNRK has no MAKT (EN) | 'Please provide the correct component'. If MAKT is found: KTEXT := MAKTX, and POSTP := 'L' if it was empty |
| | POSTP not in T418 | 'Please porvide the correct Item category' (sic) |
| STPO_MAT.onactionenter(_new) | STPO_IN-IDNRK = MAST-MATNR | 'Please fill the recursive allowed check box' (REKRS) |
| CC display_item 1699-2006 | First display of an L or C item / IDNRK = MATNR | 'Please fill the recursive allowed check box' (REKRS on STPO_IN) |
| STPO_MAT.onactionicat_d / _t | Popup OK with DOKNR / POTX1 empty | 'Please Enter Document Number' / 'Please Enter Item TEXT1'. On success KTEXT := DRAT-DKTXT / POTX1 |
| MM03 / CS03 buttons | USR02-USTYP ≠ 'A' | 'You are not authorized to perform this action'. Otherwise opens WebGUI `*MM03 RMMG1-MATNR=` / `*CS03 RC29N-MATNR/WERKS/STLAN` |

---

## 3. Editable, mandatory and hidden fields

### 3.1 Item category defaulting
- New rows get POSTP = 'L' in STPO_MAT.wddoinit (845), onactionadd (1757) and the MLB grids (2094, 2387).
- Rules engine: `/INOWITS/RULE_AP` app B screen STPO_MAT → FGROUP 047 → RULE_SET 101, which has one rule: **POSTP default 'L'** (DATELE POSTP, DEFULT X).
- **`STPO_MAT.description_all` (1175-1365) runs on every round trip (wddomodifyview 1034) and forces POSTP = 'L' on every row whose component has an EN description** (1281-1290). In the single-level grid, therefore, only L, or text/document/class rows without a material, survive.
- `/INOWITS/FLD_DEF` (APP_ID 'BC', GEN_TYPE = header MTART, GEN_FIELD = WERKS, GEN_FIELD2 = STLAN; FIELD → KEY_VALUE) supplies defaults for the 5 rows added by "Add" (1703-1745). The table is empty on EDS.
- Rules engine field properties: `/INOWITS/MDM_CONFIG.set_config` does nothing for app 'B' (the property-table read is commented out, cc.abap 2312-2346). It only adds "(R)" label markers.

### 3.2 Item grid STPO_MAT / STPO_MAT_MLB (TBL_MAT / TBL_MAT_CP)

| Column | Bound to | Editable? |
|---|---|---|
| Detail button | → ITEM (opens W_ITEM) | – |
| POSNR | STPO.POSNR | Read-only via the attribute property |
| POSTP | STPO.POSTP | Editable. Read-only property set for D rows. ENTER → ENTER_NEW / ENTER |
| IDNRK | STPO.IDNRK | Editable. Made read-only (property 3) for T rows (cleared), D rows, and in MLB when the component already has child items in the buffer (`set_status` 3491) |
| KTEXT | text view (MLB: link → drill-down) | Display |
| MENGE | STPO.MENGE | Read-only when **READ_QTY** = 'X', which is set when UPSKZ = 'X' (sub-items exist) |
| MEINS | STPO.MEINS | Read-only property set for D rows |
| AUSCH, AVOAU, ERSKZ, SORTF | | Editable |
| DOKAR/DOKNR/DOKVR/DOKTL | | Read-only property set for D rows (they are entered in the popup) |
| STLKZ, UPSKZ, DATUV, DATUB, AENNR, DUMPS, ITMID, AENRA, ALPGR, FMENG, LTXPO | | Read-only (static) in STPO_MAT. In MLB they are property-bound |
| IDENT, REKRS, TRANSID, PSWRK, sub-item popin | | Hidden (VISIBLE = 01) |

Popups by category on ENTER (STPO_MAT 2217-2276, MLB 2526-2582), opened only while KTEXT is still empty:
- **D** → W_DOC_TEXT (DOKAR, DOKNR editable; DOKVR, DOKTL read-only).
- **T** → W_ICAT_T (POTX1).
- **K** → W_CLASS_POPUP (KLART, CLASS), only in MLB and only when the header MARA-KZKFG is set.

### 3.3 Item detail popup (V_ITEM tabs)

Tab visibility:
- Sub Item: only if POSTP is not D or T (STPO_MAT 2855-2976).
- Variable size: only if any row has POSTP = R.
- Class and Class recursion: only if any row has POSTP = K (`visible_item` 11673-11732).

| View | Editable | Read-only / hidden |
|---|---|---|
| STPO_BAS | FMENG, MENGE*, MEINS*, AVOAU, NETAU, AUSCH, ALPGR (+ "Alternative" button if ALPGR is set and POSTP is not D/T), REKRS, RFPNT, KZKUP (toggle → `validation`), NLFZT, VERTI, NLFZV, NLFMV, DSPST, ITSOB. *Hidden duplicates | REKRI, DUMPS, CADPO, ALEKZ read-only. POSNR/IDNRK/POSTP/IDENT/SORTF/UPSKZ block hidden. wddoinit copies MARC-KZKUP into KZKUP (567-577) |
| STPO_STS | POTX1 (+ "long text" link), POTX2, SANKO, SANIN, RVREL, SANKA, BEIKZ, SCHGT, LGORT, PRVBE, ERSKZ | SANFE, SCHKZ read-only. ERSKZ, SANKA, BEIKZ, SCHGT, SCHKZ, LGORT and PRVBE are hidden for **T** items (ADD_DATA = false, 563-566). wddoinit sets STPO_IN-SANKA = 'X' and SANFE = 'X' (548-556) |
| STPO_DOA | DRAD table DOKAR, DOKNR (+ Add/Remove, radio button current/all versions) | DOKVR, DOKTL read-only. Remove also clears STPO-DOKAR/DOKNR/DOKVR/DOKTL |
| STPO_VAR | ROMS1, ROMEI, RFORM, ROMS2, ROANZ, ROMS3, ROMEN, ROKME | ROAME read-only |
| STPO_CLS | POSNR, KLART, CLASS, POSTP, MEINS, MENGE, POTPR, CLOBK, CLMUL | CVIEW read-only. Texts from TCLAT (KLATX) and T418T (PTEXT, ITEM_TXT) |
| STPO_CL_R | STPO_CLS-REKRS | Everything else read-only |
| STPU_SUB | UPOSZ (read-only once READ_ITEM is set), EBORT, UPMNG, UPTXT | Item header read-only |
| STPO_DISC | NFEAG, NFGRP | KZAUS read-only (from MARC) |
| V_ALTER_ITEM | EWAHR, ALPST, ALPRF, ALPGR | |

**Relevancy flags by BOM usage** (STPO_STS.fld_visi 611-853). "en" = enabled; values in brackets are defaults written.

| STLAN | SANKO | SANIN | RVREL | SANFE | SANKA | Defaults |
|---|---|---|---|---|---|---|
| 1 (production) | en | – | – | en | en | SANFE = X |
| 2 (engineering) | – | – | – | en | en | SANKO = X |
| 3 (universal) | en | – | en | en | en | SANFE = X |
| 4 (plant maint.) | – | – | – | – | en | SANIN = X |
| 5 (sales) | en | – | en | en | en | RVREL = X |
| 6 (costing) | en | – | en | en | en | – |
| 7 | – | – | en | en | en | RVREL = X, SANFE = X |

Mandatory fields as enforced by code:
- Item: POSTP; quantity (L, K); DOKAR/DOKNR (D); POTX1 (T); KLART/CLASS (K); ROMS1/ROMEI/ROANZ (R).
- Header: STLST, BMENG, STKTX.
- The only static "required" UI state is STKO_ADD BMENG (STATE = 01).

### 3.4 Header views
- **MAST_INIT:** all key data read-only except EXSTL.
- **STKO_QAS:** LOSVN/LOSBS editable; LOSME, AENNR, DATUV, LKENZ, LOEKZ read-only. wddoinit: DATUV = today, STLST = '01', BMEIN = MARA-MEINS (195-250).
- **STKO_ADD:** BMENG (required), STLST, STLBE, LABOR editable; BMEIN and GROES read-only. Defaults at 340-498:
  - STLST '01'.
  - GROES and LABOR from MARA.
  - BMENG: STKO-BMENG of an existing STLNR for MATNR/WERKS (STLAL match, else any alternative), else 1.
  - BMEIN: MARA-MEINS.
  - DATUV: today.
- **STPO_ADM:** read-only (DATUV today / DATUB 99991231).

---

## 4. Sub-items, documents, texts

### 4.1 Sub-items (STPU)

- **Buffer:** controller attribute `lt_stpu`, rows keyed by ITEM (= item POSNR) or STLKN (= item ITMID) and UPOSZ. A sub-item grid always has 10 rows: existing rows plus empty padding (STPO_MAT 1485-1503; `onactionitem` 2939-2964, which sets ITEM and STLKN := STPO-ITMID).
- **When a grid is left,** rows with UPMNG ≠ 0 are merged into `lt_stpu` by ITEM+UPOSZ (append, or update UPOSZ/UPMNG/EBORT/UPTXT/ITEM).
- **`stpu_validation` (3685-3939):**
  - Rows are dropped when EBORT, UPMNG and UPTXT are all empty and READ_ITEM = false.
  - Then, per row:
    - UPOSZ empty → 'Please enter Sub-item number'.
    - UPOSZ appears more than once → 'Duplicate Sub-item number has exist'.
    - UPMNG ≤ 0 → 'Please enter valid sub-item quantity'. For a READ_ITEM row the quantity is first taken back from `lt_stpu`.
    - A row without errors gets READ_ITEM = true, which makes its UPOSZ read-only.
  - With no errors, 10 new rows are appended with UPOSZ = last + 1 … (ALPHA-converted).
- **Item popup OK** (V_ITEM.onactiongenerate 1005-1096): `validate_item_basic` → `validation` → `stpu_validation`. Then:
  - Drop empty sub-item rows.
  - `MENGE := Σ UPMNG`, READ_QTY = true, UPSKZ = 'X' (only if Σ > 0).
  - Replace the `lt_stpu` rows of that STLKN.
  - Close the popup.
- `STPU_SUB.subitem_enable` (562-625) also sets UPSKZ = 'X' on the item whose POSNR matches STPU-ITEM when UPMNG > 0.
- There is no check that Σ UPMNG equals a pre-entered quantity: the sum simply **becomes** the quantity.

### 4.2 Documents
- **Item documents (D items):** the item fields DOKAR, DOKNR, DOKVR, DOKTL.
  - DOKVR/DOKTL are auto-filled from the first DRAD row for DOKNR (10607-10625).
  - KTEXT := DRAT-DKTXT (STPO_MAT 2601-2606).
  - MLB ICAT_D (STPO_MAT_MLB 3978-4089) is stricter: DOKAR and DOKNR required, and the pair must exist in DRAT, else 'Please Enter valid Document Type.' / 'Please Enter valid Document Number.'.
- **Document assignment to an item or the header:** node DRAD (`/INOWITS/MB_DRAD`: TRANSID, DOKAR, DOKNR, DOKVR, DOKTL, DOKOB, OBZAE, OBJKY key; plus VRKSTAT …). Checks are in 2.3. Default rows: 1 (DOA) or 5 (ASSI).
- **Value help:**
  - `OVS_DRAD`: DRAT filtered by DOKAR/DOKNR/DOKVR/DOKTL/DKTXT. `*` becomes `%`, and the dynamic WHERE is built by string concatenation (SQL-injection-prone; use parameters in the rebuild). It returns all four keys.
  - `OVS_DOC_ITEM`: TDWO join TDWAT, DOKOB = 'STPO_DOC', CVLANG = sy-langu → DOKAR.

### 4.3 Texts
- **Item short text:** POTX1 and POTX2 (STPO_STS). For T items, POTX1 is mandatory and is copied to KTEXT.
- **Item long text:** STPO_TEXT edits `ITEM_TEXT-ITEM` (string). The **first line** is copied into STPO-POTX1 on every round trip (486-496). The text opens pre-filled with POTX1 if it is empty (STPO_STS 901-909).
  - This component does not move the long text into STPO-ITEM_TEXT. MB_CREATION_PROC reads its own ITEM_TEXT node and writes it after posting as BOM/MPO (section D.4).
- **Header text:** STKO-STKTX (mandatory in `validate_stko`). Header long texts belong to MB_CREATION_PROC (STZU_TEXT, V_ALTTEXT).

---

## 5. Multilevel BOM (MLB)

### 5.1 Data model

| Object | Content |
|---|---|
| `gt_bom_ztable` = `/INOWITS/MB_HEAD` rows | MANDT, TRANSID, HEAD_ID (parent material), IDNRK, POSNR (SPOSN), POTX1 (description, used as part of the key), POSTP; all fields are key. **This is the tree** |
| `gt_stpo_item` | Full STPO rows. They are matched to tree rows by IDNRK+POSNR+KTEXT(=POTX1)+POSTP |
| BOM_STACK node | The path from the top material down to the current head. The top of the stack = last row (`read_top_stack` 3075-3091) |
| ROAD_MAP node | One step per stack entry: DESC = MATNR, NAME = MAKTX(15), TOOLTIP = MAKTX |
| `gt_matnr` | Components that already have a MAST BOM in SAP |

Persistence is done by the proc: `save_mlb_ztable` → `MODIFY /inowits/mb_head`; item rows go to `/INOWITS/MB_STPO` (see sections A and C). `/INOWITS/MLB_ALL` / `MLB_HDR` are used here only as the field catalogue of the Excel template (5.7) and as typing of BOM_ITEMS.

### 5.2 Grid ↔ buffer

**copy_disp_to_buffer (1488-1575)**
- head = iv_matnr, else the top of the stack.
- Take the grid rows with a POSTP (IDNRK and POSNR ALPHA-converted).
- For rows with KTEXT:
  - Upsert into `gt_stpo_item` by KTEXT+POSNR+POSTP.
  - If no tree row exists for head+POTX1+POSNR+POSTP, append (HEAD_ID, IDNRK, POSNR, POTX1 = KTEXT, POSTP).
- Rows without a head are deleted.

**set_stpo_by_header / disp_child_nodes**
- Rebuild the grid from the tree rows of the head plus the matching `gt_stpo_item` rows.
- Pad with empty L rows (10 in `del_created_bom`, 8 in disp_child_nodes, POSNR = count×10).
- Then `set_status`.

**set_status (3429-3538)**
- Icon per row:
  - T, D, K → ICON_DISPLAY_TEXT.
  - Component in `gt_matnr` → ICON_VARIANTS 'Bom already exists for this component'.
  - Else, component is a head in `gt_bom_ztable` → ICON_YELLOW_LIGHT 'Child Component exists', and IDNRK is made read-only.
  - Else → ICON_GREEN_LIGHT 'Child Component does not exists'.
- Leading zeros are stripped, and rows are sorted by POSNR.

**modify_buffer (2998-3073)**
- When a component is changed (OLD_MATNR ≠ IDNRK): if the new material is not itself a head, IDNRK/POTX1 (from MAKT) are replaced in both buffers. Then sort and remove duplicates.
- Otherwise E 'Parent Element cannot be modified'.

### 5.3 Navigation and actions (STPO_MAT_MLB)

**wddobeforeaction (1045-1078)**
- For actions ON_DESC_CLICK, ROADMAP_SELECT and STATUS: run `validate_mlb`. If there is no error, `copy_disp_to_buffer(top)`.
- `gv_val_err` blocks drill-down.

**wddomodifyview (1111-1307)**
- T rows: IDNRK cleared and set read-only.
- ITEM_READ / READ_QTY handled as in STPO_MAT.
- `set_rules`.
- First time: `add_matnr(first_time)`. The upload block is visible only if MAST-TRANSID is empty.
- **Every time: `stpo_enter`** (2978-3448):
  - ALPHA-convert.
  - Popups for D/T/K.
  - `description_all`.
  - `validation(ie_le_stpo)` for each row with a component; stop on `gv_error_item`.
  - Sub-item merge, `modify_buffer`, `copy_disp_to_buffer`.
  - Icons; D defaults (MEINS ST, MENGE 1).
  - Rebuild `gt_stpo_item` from all grid rows with a POSTP.

**on_enter (2399-2846):** the same steps for the event row.

**Drill-down (onactionon_desc_click 4931-4987)**
- Not for T, D or K rows.
- Component **without** a SAP BOM: push it on the stack (`add_matnr`), show its children (`disp_child_nodes`) and show the road map.
- Component **with** a SAP BOM: open CS03 instead. Existing BOMs are not re-created.

**Road map select (5270-5349):** cut the stack after the selected material, rebuild the road map, and show that head's children. The road map is hidden at level 1.

**Create child BOM (3787-3814):** same as drill-down for the selected BOM_ITEMS row.

**Remove / delete line**
- Grid row: confirm 'Do you want to delete the row ?' / 'Press Yes to continue, No to cancel ?' → YES_DELETE removes the element (6243-6405) and renumbers. 'Please select a Row' if nothing is selected.
- Legacy grid (3816-3902): deletion is allowed only if the component is not a head in the buffer. Otherwise E ' Please delete child components first ' (popup) or ' Please select any Component '. CC `delete_buffer` deletes tree rows by IDNRK.

**Add (3471-3610):** 5 rows, POSNR +10, DATUV today, DATUB 99991231, plus FLD_DEF defaults.

### 5.4 MLB checks

**validate_mlb (4569-4824)** runs for each grid row with a POSTP, with the plant from MAST. **The first error stops it (EXIT).**

| Rule | Message |
|---|---|
| MEINS ≠ MARA-MEINS (**base unit only**; validation allows alternative units) | 'Unit of Measure <meins> not supported for material <idnrk>' |
| MARA-LVORM = X | 'Material <idnrk> is marked for deletion' |
| MARA-MTART = 'VERP' (any category) | 'Material type VERP cannot be used with item category L' |
| POSTP not in T418 | 'Please Enter valid Item Category' |
| MEINS empty / POSTP empty / MENGE empty | 'Please Enter UOM' / 'Please Enter Item Category' / 'Please Enter Quantity' |
| Not in MARC for the plant | 'Material <idnrk> does not exist in plant <werks>' |
| REKRS empty: `CS_RC_INIT` + `CS_RC_NFMAT_CHECK(ematnr = top of stack, enfmat = idnrk)` raises an exception, followed by ROLLBACK WORK. This is the only **real where-used recursion check** in the component | 'Bom is recursive' |

**validate_mlb_icat (4826-6183).** Legacy. It loops over BOM_ITEMS but reads an `ls_stpo` that is never filled, so it is partly dead. The rules are the same as in 2.2, with two differences:
- Rows with POSTP C or L and no material give 'Material is a required entry for item category C and L'.
- K is allowed when the header **MTART = 'KMAT'** (instead of KZKFG).

Do not port it separately.

**validate_recursive:** see 2.2. It is effectively "component = top head".

### 5.5 Reload, partial post

**get_mlb_ztable (2164-2241)**
- `/INOWITS/MB_HEAD` WHERE TRANSID = MAST-TRANSID → `gt_bom_ztable`.
- `/INOWITS/MB_STPO` WHERE TRANSID → `gt_stpo_item`.
- `gt_matnr` from MAST. Note: the second SELECT overwrites the first, so it ends up holding the components only.
- BOM_STACK = [MAST-MATNR], then `set_status`.

**del_created_bom (1584-1697)**
- For each IT_SUCC row with POTX1 = 'S' (posted): remove the head from the stack, remove its children from `gt_stpo_item`, and remove its tree rows.
- The first row with 'F' (failed) becomes the new single-entry stack and road map, and its items are shown with 10 padding rows.

### 5.6 Additional-material popup (V_ADD_MATNR, MLB toolbar "Add component")

- **Open (3702-3738):** W_ADD_MATNR "Adding Additional Component", with button 'Add Component' → ADD_COMPONENT.
- **ENTER** fills MEINS from MARA (V_ADD_MATNR 348-370).

**`validate_addmatnr` (3941-4143)**

| Rule | Message |
|---|---|
| MARA exists; `AUTHORITY-CHECK OBJECT 'ZBOM_ADD' ID 'ACTVT' FIELD '01' ID 'MTART' FIELD <mtart>` fails | 'You are not authorized to add selected material from material type - <mtart>' |
| Not in MARA | 'The material <m> does not exist' |
| Not in MARC for the plant | 'The material <m> does not exist in plant <werks>' |
| Deletion flag in MARA or MARC | 'Material <m> has been marked for deletion' |
| `UNIT_CONVERSION_SIMPLE` from MARA-MEINS to the entered MEINS fails | 'Unit of Measure <u> not supported for material <m>' |
| MARC-MMSTA = 'BL' | 'For Material <m> material status BL (Block for All Transations) does not allow BOM maintenance' |

**OK:** append a row (POSNR = last + 10; IDNRK, MENGE, MEINS, AUSCH; the other fields are copied from the last row), select it, run `on_enter`, and close the popup.

### 5.7 Alternative items (ALPGR)
- ALPGR is entered in STPO_BAS. The "Alternative" button shows only when ALPGR is set and POSTP is not D/T.
- The popup W_ALTER_ITEM "Alternative Item Data" holds EWAHR (usage probability, at most 4 characters), ALPST (strategy, domain CS_ALPST), ALPRF (ranking, numeric) and ALPGR.
- Not allowed together with FMENG or KZKUP (2.2).
- There is no check that the probabilities of a group add up to 100 (SAP checks this at posting).

### 5.8 Excel download and upload
- **Template:** `download_excel` (2008-2127) writes a tab-separated header line "Multilevel BOM Creation.xls". The columns come from `/INOWITS/MASS_F` join `/INOWITS/MASS_IN`, APP_TYP 'B', USE_RUL 'U', ordered by INDX.
  - On EDS the columns are: MATNR, WERKS, STLAN, STLAL, BMENG, STLST (from MLB_HDR), IDNRK, MENGE, MEINS, AUSCH, ERSKZ, DATUV (from MLB_ALL).
  - Column labels are DDIF_FIELDINFO_GET SCRTEXT_M.
- **Upload:** `get_upload_data` (2259-2491):
  - Builds a dynamic structure of those fields.
  - Converts the file with `HR_KR_XSTRING_TO_STRING`, splits at newline, drops the header row, drops the last character, and **splits at ','**. The template is tab-separated, so this is an inconsistency.
  - ALPHA-converts HEAD_ID and IDNRK.
  - Binds the rows to STPO.
- **onactionupload_excel (6191-6237):** binds STPO, calls `validation` for each row, writes the rows back into `gt_stpo_item`, and calls `disp_child_nodes(MAST-MATNR)`.
- `mlb_after_upload` (2896-2996) builds the tree:
  - POTX1/KTEXT come from MAKT; POSTP defaults to 'L'.
  - POSNR is renumbered 10, 20 … per HEAD_ID.
  - It is not called from the live upload path.
- The template has no HEAD_ID or POSTP column, so a multilevel structure cannot actually be uploaded. Port it as a proper parent/child template.

---

## 6. Tables, value helps, defaults

### 6.1 Tables read

| Table | Fields | Used for |
|---|---|---|
| MARA | MEINS, LVORM, MSTAE, MTART, KZKFG, GROES, LABOR | Unit default, deletion, status 02/Z1, VERP, K allowed, header defaults |
| MARC | LVORM, SCHGT, MMSTA, KZKUP, KZAUS, BESKZ, SOBSL | Plant existence, bulk, status BL, co-product, discontinuation, storage location value help |
| MAKT | MAKTX (EN) | KTEXT, road map |
| MAST | MATNR, WERKS, STLAN, STLAL, STLNR | STLKZ (assembly), duplicate check, BMENG default, `gt_matnr` |
| STKO | BMENG | Header default |
| MARD | LGORT | Storage location check |
| T418 / T418T | POSTP / PTEXT | Item category |
| T413, T414, T417, TCNRFP, T437V, TCK08, PVBE, T006 (TIME), T460A/T460T | | Detail-field checks |
| T415S, T024L, T024X | | Header status and lab/office |
| KLAH, TCLA, TCLAT, KSSK, INOB | | Class items and class recursion (KLART 200: KSSK objects; 300: INOB via KSSK/KLAH) |
| DRAD, DRAT, TDWO, TDWAT | | Documents |
| USR02 | USTYP | MM03/CS03 links only for dialog users ('A') |
| /INOWITS/UOM_QTY | MEINS → MENGE | Maximum quantity per unit (empty on EDS) |
| /INOWITS/PLNT_SL | WERKS, BESKZ, SOBSL → LGORT | Storage location value help (empty on EDS) |
| /INOWITS/FLD_DEF | APP_ID, GEN_TYPE, GEN_FIELD, GEN_FIELD2 → FIELD, KEY_VALUE | Row defaults (no BC rows on EDS) |
| /INOWITS/RULE_AP / RULE_H / RULE_I | | Rules engine: POSTP default L |
| /INOWITS/MASS_F / MASS_IN | | Excel template |
| /INOWITS/MB_HEAD, /INOWITS/MB_STPO | | MLB reload |

FMs and BAPIs called:
- CONVERSION_EXIT_ALPHA_INPUT / ALPHA_OUTPUT, CONVERSION_EXIT_CUNIT_INPUT
- MD_CONVERT_MATERIAL_UNIT, UNIT_CONVERSION_SIMPLE
- CSAP_MAT_BOM_ITEM_SELECT, CS_BT_MASTB_READ, CSEP_MAT_BOM_SELECT_WHERE_USED
- CS_RC_INIT, CS_RC_NFMAT_CHECK (MLB only)
- CONVERT_DATE_TO_EXTERNAL / INTERNAL, DD_DOMA_GET, DDIF_FIELDINFO_GET
- SCMS_STRING_TO_XSTRING, HR_KR_XSTRING_TO_STRING
- AUTHORITY-CHECK ZBOM_ADD

### 6.2 Value helps (OVS in the controller)

| OVS | Field | Source |
|---|---|---|
| OVS_MATNR (12166-12344) | MATNR (+ WERKS) | MARA⋈MAKT⋈MARC; MAKTG LIKE, MATNR LIKE (upper case, `*` → `%`), plant defaulted from MAST, SPRAS = sy-langu |
| OVS_STPOBAS1 (12460-12748) | LGORT | `/INOWITS/PLNT_SL` (werks, BESKZ/SOBSL of the **header** material in MARC) ⋈ T001L → LGORT, LGOBE |
| OVS_STPOBAS (12346-12458) | NLFMV | T006 DIMID = 'TIME' |
| OVS_ITSUB (12016-12164) | ITSOB | T460A⋈T460T for the plant, same filter as the check in 2.3 |
| OVS_DRAD / OVS_DOC_ITEM | DOKAR/DOKNR/DOKVR/DOKTL | see 4.2 |

### 6.3 Field → DDIC mapping (items; table `/INOWITS/MB_STPO` mirrors STPO, posted through CAD_BOM_ITEM, see section A.6.2)

| UI field | Data element / check table | Meaning |
|---|---|---|
| POSNR | SPOSN | Item number. Renumbered 10, 20 … at submit |
| POSTP | POSTP / T418 | Item category |
| IDNRK | IDNRK / MARA, MARC | Component |
| KTEXT | MAKTX / DKTXT / POTX1 | Display only (D: DRAT text, T: POTX1) |
| MENGE / MEINS | KMPMG / KMPME (T006, MARM through MD_CONVERT) | Quantity and unit |
| FMENG | FMENG | Fixed quantity (auto for T) |
| AUSCH / AVOAU / NETAU | KAUSF / AVOAU / NETAU | Component scrap / operation scrap (needs NETAU) |
| SORTF | SORTP | Sort string (free) |
| STLKZ | STLKZ | Assembly flag (auto from MAST) |
| UPSKZ | UPSKZ | Sub-items exist (auto) |
| DATUV / DATUB | DATUV / DATUB | Today / 99991231 |
| ALPGR / ALPST / ALPRF / EWAHR | ALPGR / ALPST / ALPRF / EWAHR | Alternative item group |
| KZKUP | KZKUPV | Co-product (always rejected) |
| REKRS / REKRI | REKRS / REKRI | Recursion allowed |
| SCHGT / SCHKZ | SCHGT / SCHKZ | Bulk material (rejected for the plant-level flag) |
| LGORT / PRVBE | LGORT_D (MARD) / PRVBE (PVBE) | Issue storage location / supply area |
| BEIKZ / ERSKZ / RVREL / SANKA / SANFE / SANIN / SANKO | T417 / T413 / X / TCK08 / – | Provision / spare part / sales / costing / production / plant maintenance / engineering |
| DSPST / ITSOB / RFPNT / VERTI / NLFZT / NLFZV / NLFMV | T414 / T460A / TCNRFP / T437V / – / – / T006 | Explosion / special procurement / reference point / distribution key / lead-time offsets |
| NFEAG / NFGRP / KZAUS | NFEAG / NFGRP / KZAUS (MARC) | Discontinuation |
| DOKAR / DOKNR / DOKVR / DOKTL | DRAD / DRAT | Document item |
| POTX1 / POTX2 | POTX1 / POTX2 | Item texts |
| KLART / CLASS / POTPR / CLOBK / CLMUL / CVIEW | TCLA / KLAH | Class item |
| ROMS1-3 / ROMEI / ROANZ / ROMEN / ROKME / ROAME / RFORM | | Variable-size item |
| STPU: UPOSZ / UPMNG / EBORT / UPTXT | UPOSZ / UPMNG / EBORT / UPTXT | Sub-item |

---

## 7. Rebuild notes (behaviour versus intent)

1. Keep the order of the checks and the exact texts above (users know them). Reproduce the **effective** behaviour:
   - Rows with a component are always validated as material items.
   - The co-product check always rejects.
   - The recursion check is "component = header (or current MLB head)", unless REKRS is set. In MLB, also run CS_RC_NFMAT_CHECK.
2. Errors from `validate_item_basic` do not block Submit in the WD (they are only displayed). The rebuild should block on them and flag this as a behaviour change.
3. The quantity error appears only after the unit has been defaulted. In the rebuild, require MENGE for L/K immediately.
4. Several things are effectively not active: the `/INOWITS/UOM_QTY`, `/INOWITS/FLD_DEF` and `/INOWITS/PLNT_SL` content (all empty on EDS), and the rules engine for app B (only the POSTP default L). Read them in the rebuild, but do not rely on data being there.
5. Known defects not to copy:
   - The upload splits at ',' while the template is tab-separated.
   - The upload has no HEAD_ID or POSTP column.
   - `validate_mlb_icat` uses an unfilled structure.
   - The duplicate check's ALPHA conversion targets the wrong variable.
   - `get_mlb_ztable` overwrites `gt_matnr`.
   - The OVS_DRAD dynamic WHERE is built by string concatenation (injection).
   - The EXSTL check fires for new BOMs (confirm with the business).

---

# F. CS01 simulation (/INOWITS/BOM_BDC), mass change (MBX), workflow framework (/INOWITS/CL_WF), authorisations

Scope: `/INOWITS/MB_CREATION_PROC` (tcode ZMDM_BOM). Everything below was read on **EDS client 900** (read-only, ADT source + datapreview SQL) on 2026-12-08.

Source files used (all under `docs/bom-source/`):

| Short name used in citations | File | Object |
|---|---|---|
| `bom_bdc` | `mine/fm/bom_bdc.abap` | FM `/INOWITS/BOM_BDC` (338 lines, FG `/INOWITS/MDM_BU`, include `/INOWITS/LMDM_BU03`) |
| `bdcrecxy` | `mine/fm/bdcrecxy.abap` | standard include BDCRECXY used by BOM_BDC |
| `mass_cng` | `mine/cls/mass_cng.abap` | class `/INOWITS/MASS_CNG` (1796 lines) - downloaded for this section |
| `mass_chg` | `mine/fm/mdm_mb_mass_chg.abap` | FM `/INOWITS/MDM_MB_MASS_CHG` (FG `/INOWITS/MB_GET_NUM`, package `/INOWITS/MDM_B`) - downloaded for this section |
| `mass_create` | `mine/fm/mdm_mb_mass_create.abap` | FM `/INOWITS/MDM_MB_MASS_CREATE` (not used by ZMDM_BOM, see F.2.10) |
| `change_log` | `mine/fm/bom_change_log.abap` | report `/INOWITS/BOM_CHANGE_LOG` (only writer of `/INOWITS/MB_LOG`) |
| `cl_wf` | `mine/fm/cl_wf.abap` | class `/INOWITS/CL_WF` (8976 lines) |
| `upd` | `mine/fm/m_transid_update.abap` | FM `/INOWITS/M_TRANSID_UPDATE` |
| `gen` | `mine/fm/m_transid_generate.abap` | FM `/INOWITS/M_TRANSID_GENERATE` |
| `CC` | `wd/src/COMPONENTCONTROLLER.abap` | WD component controller |
| `V_xxx` | `wd/src/V_xxx.abap` | WD views |

"Defect" below means: real behaviour of the old code that the rebuild should **not** copy. Each one is marked **[D-n]** and collected in F.6.

---

## F.0 TL;DR for the backend developer

1. **CS01 simulation** (`/INOWITS/BOM_BDC`, iv_simulate='X') is a CALL TRANSACTION CS01 in background mode 'N'. It types header + up to n items into CS01, presses "check all" (`=KALL`) and **does not save**. Only error messages (type E) come back. It only checks IDNRK / MENGE / MEINS / POSTP / SORTF per item. In the rebuild use `CSAP_MAT_BOM_CREATE` (or `CS_BI_BOM_CREATE_BATCH_INPUT1`) inside a rolled-back LUW, or keep the BDC as-is. If you keep the BDC, fix [D-1]..[D-5].
2. **Mass change (MBX)** has three steps:
   - **Choose.** The user picks one table (MAST / STKO / STPO) and a subset of a hard-coded field whitelist.
   - **Stage.** The rows are written one per **sub-transaction** (`/INOWITS/MASS_T`: TRANSID, SUB_TRANS = TRANSID, TRANSID+1, ...) into `/INOWITS/MB_MAST|MB_STKO|MB_STPO`. Inserted and deleted items go to `/INOWITS/MBX_DEL`.
   - **Post.** At approver level L2, `/INOWITS/MASS_CNG->stnd_update` calls `/INOWITS/MDM_MB_MASS_CHG`. That FM sends each BOM with **full replacement** through `CAD_CHANGE_BOM_WITH_SUB_ITEMS` (CS02 semantics) and commits per BOM.
   - Result: one BAPIRET2 line per BOM, 'S' or 'E'. If any 'E' line exists, the workflow is **not** completed, but the BOMs that succeeded are already committed.
   - `/INOWITS/MB_SUCCESS_ST` and `/INOWITS/MB_LOG` are **not** used by ZMDM_BOM.
3. **Workflow**:
   - Routing comes from four config tables:
     - `/INOWITS/WF_KEY`: app -> WS template.
     - `/INOWITS/WF_DEF`: levels per routing key.
     - `/INOWITS/WF_ROLE`: agents per level and role.
     - `/INOWITS/F_MAIL`: final mail list, empty for BOM.
   - The level and agent list travel inside the WF container. `M_TRANS` and `TRANS_I` hold status and history.
   - SAP WF is started with `SAP_WAPI_START_WORKFLOW` and moved on with `SAP_WAPI_WRITE_CONTAINER` + `SAP_WAPI_WORKITEM_COMPLETE`.
   - All of these commit (`DO_COMMIT` default 'X', verified in FUPARAREF), and `M_TRANSID_UPDATE` does `COMMIT WORK AND WAIT`. Everything runs as the **dialog user (SY-UNAME)**.
   - **The config is NOT empty on EDS.** BC/BX/BP/MBX rows exist; see F.3.8.
4. **Authorisation:**
   - Objects: ZMDM_B2 (ACTVT + MTART + STLAN), ZMDM_B1 (ACTVT + WERKS), ZBOM_ADD (ACTVT only).
   - Number range: `/INOWITS/N` for item node numbers. It has **no NRIV interval on EDS**.
   - Transaction ids are `MAX()+1` with no number range and no lock.
   - The BOM code has **no custom ENQUEUE at all**.

---

## F.1 `/INOWITS/BOM_BDC` - CS01 dry run

### F.1.1 Signature (bom_bdc:1-17)

```abap
FUNCTION /INOWITS/BOM_BDC
  IMPORTING
    VALUE(CTU)      LIKE APQI-PUTACTIVE DEFAULT 'X'   " X = CALL TRANSACTION, else batch-input session
    VALUE(MODE)     LIKE APQI-PUTACTIVE DEFAULT 'N'   " N = no screens
    VALUE(UPDATE)   LIKE APQI-PUTACTIVE DEFAULT 'L'   " local update
    VALUE(GROUP)    LIKE APQI-GROUPID   OPTIONAL      " only for CTU <> 'X'
    VALUE(USER)     LIKE APQI-USERID    OPTIONAL
    VALUE(KEEP)     LIKE APQI-QERASE    OPTIONAL
    VALUE(HOLDDATE) LIKE APQI-STARTDATE OPTIONAL
    VALUE(NODATA)   LIKE APQI-PUTACTIVE DEFAULT '\'
    VALUE(IV_SIMULATE) TYPE CHAR1 OPTIONAL           " 'X' = do not save
  EXPORTING
    VALUE(SUBRC) LIKE SYST-SUBRC
  TABLES
    MESSTAB   LIKE BDCMSGCOLL      OPTIONAL
    LT_TAB    LIKE /INOWITS/BOM_YPP_TEMP OPTIONAL
    ET_RETURN LIKE /INOWITS/MAT_STS      OPTIONAL.
```

Callers (CROSS on EDS): only two, and both pass `iv_simulate = 'X'`:
- WD `CC->simulate` (CC 15289): BOM create submit.
- `/INOWITS/CL_MLB_ALL_OPP->simulate` (cl_mlb_all_opp.abap:751): multi-level BOM.

**No caller uses it to really create a BOM.**

### F.1.2 Structures (DD03L, EDS, active version)

`/INOWITS/BOM_YPP_TEMP` is a structure (no MANDT, no key):

| Pos | Field | Data element | Type | Len | Used by BOM_BDC? |
|---|---|---|---|---|---|
| 1 | MATNR | MATNR | CHAR | 18 | yes, RC29N-MATNR, and the group-change key |
| 2 | WERKS | WERKS_D | CHAR | 4 | yes, RC29N-WERKS, and the group-change key |
| 3 | STLAL | STLAL | CHAR | 2 | yes, RC29N-STLAL |
| 4 | AENNR | AENNR | CHAR | 12 | yes, RC29N-AENNR (the WD never fills it, so it is blank) |
| 5 | AETXT | CC_AETXT | CHAR | 40 | no |
| 6 | BMENG | BMENG | QUAN | 13,3 | **no** (base quantity is not entered, so the CS01 default is used) |
| 7 | DATUV | DATUV | DATS | 8 | **no** (CS01 defaults the valid-from date to today) |
| 8 | EXSTL | EXSTL | CHAR | 18 | no |
| 9 | IDNRK | IDNRK | CHAR | 18 | yes, RC29P-IDNRK(n) |
| 10 | MEINS | MEINS | UNIT | 3 | yes, RC29P-MEINS(n) (internal unit sent unchanged; see [D-4]) |
| 11 | MENGE | KMPMG | QUAN | 13,3 | yes, RC29P-MENGE(n), as `MOVE` to CHAR20 + CONDENSE |
| 12 | PLANT | WERKS_D | CHAR | 4 | no |
| 13 | POSTP | POSTP | CHAR | 1 | yes, RC29P-POSTP(n), and it drives the detail screens |
| 14 | SORTF | SORTF | CHAR | 2 | yes, RC29P-SORTF(n) |
| 15 | STLAN | STLAN | CHAR | 1 | yes, RC29N-STLAN |
| 16 | STLBE | STLBE | CHAR | 4 | no |

`/INOWITS/MAT_STS` is a structure (the return line):

| Pos | Field | Data element | Type | Len |
|---|---|---|---|---|
| 1 | MATNR | MATNR | CHAR | 18 |
| 2 | WERKS | WERKS_D | CHAR | 4 |
| 3 | MSGTYP | BDC_MART | CHAR | 1 |
| 4 | LOG | CHAR255 | CHAR | 255 (filled from a 150-char text) |

How the WD fills LT_TAB (CC `simulate` 15162-15306, already in C.5.2):
- For every STPO row with IDNRK not initial: `MOVE-CORRESPONDING stpo -> ls_tab`, then MATNR/WERKS/STLAN/STLAL from MAST.
- So **text items (T), document items without IDNRK and any row without a component are never simulated.**

### F.1.3 BDC sequence (screen by screen)

The FM loops over `LT_TAB` (bom_bdc:56). The "BOM boundary" is a change of MATNR or WERKS:
- start: `AT NEW werks` / `AT NEW matnr` (bom_bdc:58-64).
- end: `AT END OF werks` / `AT END OF matnr` (bom_bdc:233-239).

LT_TAB must therefore be **sorted by MATNR, WERKS**. The WD builds it for one header only, so this holds.

| Step | Screen (SAPLCSDI) | OK-code | Fields filled | Cite |
|---|---|---|---|---|
| Header, first item of a BOM | 0100 (initial screen) | `/00` | RC29N-MATNR, RC29N-WERKS, RC29N-STLAN, RC29N-STLAL, RC29N-AENNR (cursor RC29N-STLAL) | bom_bdc:71-82 |
| | 0110 (header quantities/status) | `/00` | **RC29K-STLST = '3'** hard-coded (EDS T415T: 03 = "Active with history reqmt"); cursor RC29K-EXSTL | bom_bdc:84-91 |
| | 0111 (header detail) | `/00` | cursor RC29K-LABOR only | bom_bdc:93-97 |
| Every item | counter `n` (NUMC2) = n + 1 | | | bom_bdc:102 |
| when n = 15 | 0140 | `=FCNP` (next page) | cursor RC29P-POSNR(01); then n = 02 | bom_bdc:105-110 |
| | 0140 (item overview) | `/00` | `RC29P-IDNRK(n)`, `RC29P-MENGE(n)` (MOVE to CHAR20, CONDENSE NO-GAPS, so it is written with '.' as the decimal separator), `RC29P-MEINS(n)`, `RC29P-POSTP(n)`, `RC29P-SORTF(n)` | bom_bdc:113-143 |
| POSTP = L/l | 0130 (general item data) | `/00` | cursor RC29P-RFPNT, no fields (AVOAU/NETAU/AUSCH/ALPGR commented out) | bom_bdc:146-151 |
| | 0131 (status/long text) | `/00` | **RC29P-SANKA = 'X'** (costing relevant) | bom_bdc:167-170 |
| POSTP = R/r | 0130, then 0131 (SANKA='X') | `/00` | as for L | bom_bdc:173-195 |
| | 0132 twice (variable-size data) | `/00` | **nothing**: ROMS1/ROMS2/ROMEI/RFORM/ROANZ are commented out, so a real R item fails with "fill required fields" | bom_bdc:197-210 |
| POSTP = D/d | 0130 | `/00` | **RC29P-MENGE = '1'** (DOKNR/DOKAR/DOKTL/DOKVR commented out) | bom_bdc:212-221 |
| | 0131 | `/00` | **RC29P-SANFE = 'X'** | bom_bdc:223-226 |
| other POSTP (N, T, K...) | none | | no detail screen is supplied | |
| Last item of a BOM | 0140 | `=KALL` (check all) | | bom_bdc:241-243 |
| | 2110 | **iv_simulate <> 'X'**: `=FCBU` (save). **iv_simulate = 'X'**: no OK-code, and `ROLLBACK WORK` runs before the CALL TRANSACTION | | bom_bdc:244-250 |
| | `PERFORM bdc_transaction TABLES messtab USING 'CS01' ctu mode update` | | | bom_bdc:252-256 |

`bdc_transaction` (bdcrecxy:43-66):
- CTU = 'X': `CALL TRANSACTION p_tcode USING bdcdata MODE p_mode UPDATE p_update MESSAGES INTO p_messtab`, then `REFRESH bdcdata`.
- CTU <> 'X': `BDC_INSERT` into a session (opened by `open_group` -> BDC_OPEN_GROUP, closed by `close_group` -> BDC_CLOSE_GROUP).

`bdc_field` (bdcrecxy:80-87) skips a field only if its value equals NODATA_CHARACTER. **Blank values are sent as blanks.**

How simulate works in practice:
- With no save OK-code on 2110, CALL TRANSACTION in mode 'N' stops when it runs out of BDC data. The "end" message is S 00 344 "No batch input data for screen SAPLCSDI 2110".
- Every validation that CS01 raises before that point is collected in MESSTAB.
- Nothing is posted.
- The `ROLLBACK WORK` at bom_bdc:249 also **rolls back any uncommitted DB changes of the calling WD LUW** **[D-2]**.

### F.1.4 Message handling and the return table (bom_bdc:258-334)

After each BOM:

1. For **every** MESSTAB row (bom_bdc:259-289):
   - If MSGID = 'C9' and MSGNR = '009', the text is the literal `'Material not found in specified Plant'`.
   - Otherwise `MESSAGE_PREPARE(msg_id, msg_no, msgv1..4)` builds the text (V_MESSAGE CHAR150).
   - Append `wa_log` with MATNR/WERKS from the **current LT_TAB row**, which is the last item of that BOM, plus MSGTYP and LOG.
2. `READ TABLE messtab WITH KEY msgtyp = 'S'`. If found, the S text is prepared again (bom_bdc:291-315).
3. **Unconditionally** `APPEND wa_log TO i_log` (bom_bdc:317). If no S message exists, this appends a **duplicate of the last message** **[D-3]**. Harmless for E filtering, because duplicates of E lines are returned twice.
4. After all BOMs (bom_bdc:322-327):
   - `LOOP AT i_log WHERE msgtyp EQ 'E'` -> `MOVE-CORRESPONDING` into `/INOWITS/MAT_STS` -> ET_RETURN.
   - **Only E messages are returned.** W, I, S and **A (abort) are dropped** **[D-1]**.
5. `IF sy-subrc <> 0. subrc = sy-subrc. EXIT. ENDIF.` (bom_bdc:329-332):
   - sy-subrc comes from the LOOP, so **SUBRC = 4 means "no errors"** and **0 means "there were errors"** (inverted).
   - `close_group` is then skipped (only relevant for sessions).
   - Callers ignore SUBRC.
6. MESSTAB is a TABLES parameter with a header line. `CLEAR messtab` at bom_bdc:54 clears only the header line. Each new BOM relies on CALL TRANSACTION re-initialising MESSTAB.

### F.1.5 Effective checks the simulation gives you

CS01 performs these checks on the entered data:
- material and plant exist and BOM usage is allowed;
- alternative is free (otherwise CS01 errors such as "BOM already exists");
- component exists in the plant;
- item category allowed;
- unit valid for the component;
- quantity format;
- the user's CS01 authority (C_STUE_BER, C_STUE_WRK, ...). **The simulation runs with the dialog user's authorisations, so a user without CS01 rights gets errors even though the real post later runs through BAPIs.**

**Not checked**: base quantity, valid-from date, change number logic, scrap, alt-item groups, variable-size data, documents and texts.

### F.1.6 Rebuild recommendation

Replace the BDC with `CSAP_MAT_BOM_CREATE` (header STKO_API01, items STPO_API01) followed by `BAPI_TRANSACTION_ROLLBACK`. Alternatively use `CSAP_MAT_BOM_MAINTAIN` with a test flag. Return all messages of type E and A with MATNR/WERKS/item number. If BDC is kept:
- send the date in user format;
- use `CALL TRANSACTION ... OPTIONS FROM ctu_params` with `DEFSIZE = 'X'` so the 15-row paging is stable;
- remove the ROLLBACK WORK;
- return A messages too;
- fix the SUBRC.

---

## F.2 Mass change (app MBX)

### F.2.1 Screens and methods (flow)

| Step | Where | What |
|---|---|---|
| 1 | V_SEARCH -> popup **V_MASS_CHG_POPUP** | **Table choice.** TABSTRIP1 is built in `wddoinit` (V_MASS_CHG_POPUP:225-259) and offers exactly three rows: `MAST` "Material to BOM Link", `STKO` "BOM Header", `STPO` "BOM Item". |
| 2 | V_MASS_CHG_POPUP `onactionselect` (290-497) | **Field list.** `MASS_DDIC_CACHE` reads the standard table's DD03P. Rows pass only if the field is **in a hard-coded whitelist**, **not a key field** and does not start with '.'. Each row becomes TABSTRIP2 (SELECT, DESC = SCRTEXT_M, FIELDNAME = 'TAB-FIELD', FIELD, ROLLNAME, DOMNAME). Sets `wd_comp_controller->tabname` / `tab_des`. Select all / deselect all helpers are at 271 and 499. |
| 3 | V_SEARCH `onactionyes_chg` (~10597-10640) | At least one TABSTRIP2 row must be selected ("Please select atleast one field "). Then `create_dyn_node_alv` + `create_dyn_node_haeder` (CC 7655-8356) and fire plug TO_MASS_CNG. |
| 4 | **V_KEYDATA_MASS_CHG** | **Key data.** WERKS (T001W must exist: "Please enter plant" / "Please enter valid plant"), STLAN (T416T: "Please enter usage" / "Please enter valid Usage"), MATNR select-option (component usage SEL_MATNR; empty -> "Please select atleast one material"). `onactionproceed` (727-1031) counts MAST (or STKO/STPO rows for the found MAST) and shows a popup "You Have Selected up to <n> Records" / "No Data meet the selection creteria". YES -> `CC->mass_chg_read` (10812-11078), `gv_level = 'L0'`, then the editor. |
| 5 | **V_MASS_CHG** | Editable dynamic ALV MASS_ITEM plus a one-line "template" MASS_HEAD. Actions: **Carry** (`carry_mass_cng`, CC 6756-6888), **Insert** (`mbx_insert`, CC 11166-11373), **Delete** (`mbx_delete`, CC 11080-11164), Undo, Submit, Approve, Reject, Sendback. |
| 6 | Submit (L0 initiator, L1 reviewer) | `CC->submit_mass_chg` (16182-16610, described in A.5.35): `create_data`, `MDM_MMX` rows, then `cl_wf=>start` (new) or `cl_wf=>complete` (L1). |
| 7 | Approve (**L2 only**) | `CC->approve_mass_chg` (2468-2789, A.5.2): `create_data`, `MDM_MMX`, `COMMIT`, then **`stnd_update` (posts to SAP)**, then `cl_wf=>complete` + comments + attachments + `appr_mail`. |
| 8 | Reject / Sendback | `REJECT_MASS_CHG` (13065) -> `cl_wf=>reject`; `sendback_mass_chg` (14199) -> `create_data` + MMX + `cl_wf=>sendback` (A.5.28). |
| 9 | Open from inbox / dashboard | `CC->get_data_mbx` (9123-9349, A.5.16): `cl_wf=>read` -> KEY_DATA-WERKS = GEN_TYPE, STLAN = GEN_FIELD; `MDM_MMX` -> column layout; `MASS_CNG->read_data`. |

Button visibility in V_MASS_CHG `wddomodifyview` (519-766) uses the **workflow level names hard-coded**:

| gv_level | Submit | Approve | Notes |
|---|---|---|---|
| L0 | visible | hidden | |
| L1 | visible | hidden | |
| L2 | hidden | visible | roadmap "APPROVER" |
| DB | hidden | hidden | dashboard (read only) |

A WF_DEF with other level names (for example L3) would break the screen.

### F.2.2 How the fields to change are chosen

**Whitelist** (V_MASS_CHG_POPUP:368-401) intersected with the DDIC of the standard table (EDS DD03L), non-key fields only:

| Table | Fields actually offered |
|---|---|
| MAST | LOSVN, LOSBS |
| STKO | LOEKZ, BMENG, LABOR, STKTX, STLST |
| STPO | POSNR, SORTF, MEINS, MENGE, FMENG, AUSCH, AVOAU, NETAU, SCHGT, BEIKZ, ERSKZ, SANKA, SANKO, REKRS, NLFZT, VERTI, POTX1, POTX2, LGORT, KZKUP, DSPST, ALPGR, PRVBE, NLFZV, ITSOB, RFPNT |

Dynamic ALV columns (CC `create_dyn_node_alv`, 7744-7900):

1. New request (`gv_wid` and `gt_mmx` initial): the columns are, in order:
   - `SELECT` (type `/INOWITS/SEL_CHK`);
   - `VBKZ` (STPO only);
   - `MATNR`, `STLAL`;
   - `IDNRK` (STPO only);
   - all key fields of the table from `CACS_GET_TABLE_FIELDS` except MANDT/MATNR/STLAL:
     - MAST: WERKS STLAN STLNR;
     - STKO: STLTY STLNR STKOZ;
     - STPO: STLTY STLNR STLKN STPOZ;
   - then the selected TABSTRIP2 fields.
2. Existing request: the column list comes from `/INOWITS/MDM_MMX` (FIELDNAME/ROLLNAME, ordered by SNO).
3. **Insert/Delete are only allowed** (`lv_insdel = 'X'`, 7801-7813) when the table is STPO **and** MENGE, MEINS and POSNR are all among the selected fields.

Data read (CC `mass_chg_read` 10812-11078):
- MAST: `SELECT * FROM mast WHERE matnr IN sel AND werks = KEY_DATA-WERKS AND stlan = KEY_DATA-STLAN`.
- STKO: `SELECT * FROM stko FOR ALL ENTRIES IN mast WHERE stlnr = mast-stlnr AND stlal = mast-stlal`. This reads **all STKOZ history rows**, not only the current one.
- STPO: `SELECT * FROM stpo FOR ALL ENTRIES IN mast WHERE stlnr = mast-stlnr`. This reads all alternatives and all history (STPOZ) rows. STLAL is then derived from STAS via (stlnr, stlkn), and MATNR from MAST via (stlnr, stlal).
- The result is sorted by MATNR, STLNR, STLAL.

### F.2.3 Editing helpers

`carry_mass_cng` (CC 6756-6888): for every field in `wd_this->tabstrip`, takes the value from MASS_HEAD row 1 and writes it into **every MASS_ITEM row with SELECT not initial**. This is the "apply the same value to all selected rows" function.

`mbx_insert` (CC 11166-11373). For each selected row:
1. `SELECT MAX( stlkn ) FROM stpo WHERE stlnr = <row>-stlnr`.
2. Insert a copy right below the row.
3. Clear IDNRK, POSNR, SORTF, MEINS, MENGE, FMENG, AUSCH, AVOAU, NETAU, SCHGT, BEIKZ, ERSKZ, SANKA, SANKO, REKRS, NLFZT, VERTI, POTX1, POTX2, LGORT, KZKUP, DSPST, ALPGR, PRVBE, NLFZV, ITSOB, RFPNT.
4. Set VBKZ = 'I', **STLKN = MAX + 1**, **STPOZ = STLAL value** (a hack used as an alternative marker).
5. Append a `/INOWITS/MBX_DEL_ST` line with VBKZ 'I' to `gt_mbx_del`.

Only the first selected row is processed: there is an `EXIT` at the end of the loop body.

`mbx_delete` (CC 11080-11164):
- Every selected row that is not VBKZ='I' gets a `gt_mbx_del` line with VBKZ = 'D'.
- In the ALV, rows with VBKZ='I' are removed and the others are marked VBKZ='D'.
- V_MASS_CHG `onactiondel_undo` (1108-1218) removes the matching `gt_mbx_del` lines again (`DELETE gt_mbx_del WHERE (lv_query)`, 1213).

Submit and approve then (A.5.35 / CC 2600-2613):
- delete rows with SELECT initial;
- for STPO, also delete rows with VBKZ = 'D'. Deleted items are expressed only through `MBX_DEL`.

### F.2.4 Tables (EDS DD03L)

`/INOWITS/MASS_T` (TRANSP, delivery class A, 22,191 rows on EDS, shared with the material mass apps):

| Field | Key | Type | Meaning |
|---|---|---|---|
| MANDT | X | CLNT3 | |
| TRANSID | X | NUMC10 (/INOWITS/TRANSID) | request id (= M_TRANS-TRANSID) |
| SUB_TRANS | X | NUMC10 | id of one staged row; equals `TRANSID`, `TRANSID+1`, ... |
| STATUS | | CHAR1 (/INOWITS/MDM_ITEM_STATUS) | always written ' ' by create_data |
| CREATED_ON | | DATS | sy-datum |
| CREATED_BY | | CHAR12 | sy-uname |
| CHANGED_ON / CHANGED_BY | | DATS / CHAR12 | never filled |
| OBJVAL | | CHAR18 (OBJNR) | never filled for MBX |

`/INOWITS/MBX_DEL` (TRANSP, 0 rows on EDS):

| Field | Key | Type |
|---|---|---|
| MANDT | X | CLNT3 |
| TRANSID | X | NUMC10 |
| S_NO | X | INT4 (running number 1..n set by create_data) |
| VBKZ | | CHAR1: 'I' insert / 'D' delete; read_data sets 'U' on the screen rows |
| MATNR | | CHAR18 |
| STLAL | | CHAR2 |
| STLTY | | CHAR1 |
| STLNR | | CHAR8 |
| STLKN | | NUMC8 |
| STPOZ | | NUMC8 |

`/INOWITS/MBX_DEL_ST` is the same without MANDT; table type `/INOWITS/MBX_DEL_TT`.

`/INOWITS/MDM_MMX` (layout memory, rows on EDS for MBX transids 132/133/134/25233; see A):
- APP_ID 'MBX', TRANSID, SNO (2..n);
- FIELDNAME, ROLLNAME (for example `\TYPE=STALT`);
- TAB_NAME (MAST/STKO/STPO);
- ZTAB_NAME ('/INOWITS/MB_' + tab).

Staging tables `/INOWITS/MB_MAST`, `/INOWITS/MB_STKO`, `/INOWITS/MB_STPO` are the same as for BC/BX (full field lists in A.3). For MBX, **TRANSID in these tables holds the SUB_TRANS**, not the request id.

EDS example (request 0000025233, MBX, plant DP01 usage 5, user 90007725, 2022-12-26, STKO change):
- MASS_T rows SUB_TRANS 25233..25240;
- `/INOWITS/MB_STKO` has TRANSID 25233..25240, each holding one BOM alternative (STLNR 199 alternatives 01/02, STLNR 196 alternatives 01-07).

### F.2.5 `/INOWITS/MASS_CNG=>create_data` (mass_cng:54-877), MBX branch

Signature:

```abap
methods CREATE_DATA importing value(IV_APP_TYP) type /INOWITS/MDM_APP_ID
                              IV_TYPE1/2/3 type STRING optional
                              IT_TAB_DET type TABLE optional          " the MASS_ITEM rows
                              IV_TABNAME type CHAR10                  " MAST|STKO|STPO
                              LV_TRANS type /INOWITS/TRANSID optional " existing request id
                              IT_STPO_DEL type /INOWITS/MBX_DEL_TT optional
                    exporting EV_TRANSID type /INOWITS/TRANSID.
```

Steps:

1. **Request id.** If LV_TRANS is initial, call `/INOWITS/M_TRANSID_GENERATE iv_app_id = 'MBX'` (mass_cng:147). That inserts M_TRANS with status 01. Otherwise reuse LV_TRANS.
2. Delete the old sub-transactions and insert/delete log (mass_cng:162-164):
   - `DELETE FROM /inowits/mass_t WHERE transid = id`;
   - `DELETE FROM /inowits/mbx_del WHERE transid = id`.
3. `IT_STPO_DEL` -> `/INOWITS/MBX_DEL` with TRANSID = id and S_NO = 1..n (MODIFY, mass_cng:166-177).
4. Read the current SAP rows for all `stlnr` in IT_TAB_DET (mass_cng:339-372):
   - MAST: `SELECT * FROM mast FOR ALL ENTRIES WHERE stlnr = it_tab_det-stlnr`;
   - plus STKO or STPO with the same condition, by IV_TABNAME.
5. `LOOP AT it_tab_det` (mass_cng:376). `lv_trans_id` starts at the request id and is **incremented by 1 per row** (mass_cng:865):
   - `ASSIGN ('LS_' && iv_tabname)`, then `MOVE-CORRESPONDING <row> TO ls_<tab>`.
   - MAST (783-823): `DELETE FROM mb_mast WHERE transid = sub`. Then READ lt_mast by (stlnr, stlal), or by (matnr, stlal) when the row has no STLNR. Then MOVE-CORRESPONDING DB row -> staging, **then the screen row on top** (so edited columns win). Then `MODIFY /inowits/mb_mast`.
   - STPO (826-838): `DELETE FROM mb_stpo WHERE transid = sub`. **READ lt_stpo WITH KEY stlnr only**, which returns the first item of the BOM, not the edited item. Then the screen row on top. Then MODIFY **[D-7]**.
   - STKO (841-855): READ lt_stko by (stlnr, stlal), which returns the first STKOZ found. Then MODIFY.
   - Append MASS_T (TRANSID = request, SUB_TRANS = lv_trans_id, STATUS ' ', CREATED_ON/BY).
6. `MODIFY /inowits/mass_t FROM TABLE` (mass_cng:873).

No COMMIT inside. The caller commits:
- `COMMIT WORK` in approve_mass_chg (CC ~2655);
- `COMMIT WORK` in submit_mass_chg;
- the WAPI commits.

**Sub-transaction collision [D-8].**
- SUB_TRANS values `id+1 .. id+n` are taken from the **shared** transaction-id space. `M_TRANSID_GENERATE` (gen) computes `MAX(MASS_T-SUB_TRANS)` vs `MAX(M_TRANS-TRANSID)`, takes the higher, and adds 1 if that number exists.
- So, at creation time, later ids skip the block. On EDS, request 25233 used 25233-25240 and the next id was 25241 (app MC).
- When a request is **re-saved with more rows** (sendback, then resubmit with additional selections), `create_data` extends past the original block. It can overwrite MB_MAST/STKO/STPO rows that belong to another transaction that has since taken those ids.

### F.2.6 `read_data` (mass_cng:880-1451), MBX branch

1. `SELECT * FROM mass_t WHERE transid`, then `SELECT * FROM mdm_mmx WHERE transid`.
2. Read `MB_MAST`, `MB_STPO` and `MB_STKO` FOR ALL ENTRIES on `sub_trans`, plus `STAS(stlnr, stlal, stlkn)`.
3. Read `MBX_DEL` into `ET_STPO_DEL`, plus the standard `STPO`/`MAST` rows for those keys.
4. Build a dynamic table from MDM_MMX (FIELDNAME + `describe_by_name(ROLLNAME)`). Per SUB_TRANS, copy each MMX field from the staged row.
5. Rows deleted at submit (`VBKZ = 'D'` in ET_STPO_DEL) are rebuilt from standard STPO (1320-1359), so the reviewer sees them again.
6. STLAL comes from STAS (or from MBX_DEL 'I' lines), and MATNR from MB_MAST or MAST (1364-1419).
7. VBKZ: MBX_DEL value per (STLNR, STLKN, STPOZ); otherwise **'U'** (1421-1444).

### F.2.7 `stnd_update` (mass_cng:1454-1792), MBX branch

```abap
methods STND_UPDATE importing value(IV_TRANSID) type /INOWITS/TRANSID
                              value(IV_APP_TYP) type /INOWITS/MDM_APP_ID   " 'MBX'
                              IV_TYPE1 type MARA-MTART optional, IV_TYPE2/3 type STRING optional,
                              IV_WERKS type WERKS_D optional
                    exporting EV_VEN type LIFNR
                              ET_RETURN type BAPIRET2_T
                              ET_MASS_NO type /INOWITS/MDM_MASS_NO_TT.     " always empty for MBX
```

1. `SELECT * FROM /inowits/mass_t WHERE transid = iv_transid`.
2. Read `/inowits/mb_mast|mb_stpo|mb_stko` FOR ALL ENTRIES `transid = mass_t-sub_trans`, and `/inowits/mbx_del WHERE transid = iv_transid` (1706-1728).
3. `CALL FUNCTION '/INOWITS/MDM_MB_MASS_CHG' TABLES it_transid it_mast it_stko it_stpo it_stpo_del et_return` (1775-1782), then `et_return = lt_return`.

### F.2.8 `/INOWITS/MDM_MB_MASS_CHG`: what is actually posted (mass_chg:1-717)

Signature: `TABLES IT_TRANSID LIKE /INOWITS/MASS_T, IT_MAST LIKE /INOWITS/MB_MAST, IT_STPO TYPE /INOWITS/MB_STPO_TT, IT_STKO TYPE /INOWITS/MB_STKO_TT, ET_RETURN TYPE BAPIRET2_T, IT_STPO_DEL TYPE /INOWITS/MBX_DEL_TT` (all OPTIONAL except ET_RETURN).

**Assemble the set of BOMs** (mass_chg:61-217):
1. For MBX_DEL rows, add their MAST rows (`SELECT * FROM mast WHERE stlnr/stlal`) to IT_MAST, with TRANSID blank (61-75).
2. `lt_stpo_s` = all current STPO of those STLNRs.
3. If IT_STPO is empty (MAST or STKO change), `it_stpo` = the current STPO from the DB.
4. If IT_STKO is empty, `it_stko` = the current STKO for (stlnr, stlal).
5. `lt_stas` = STAS (stlnr, stlal, stlkn).
6. Per MASS_T row and per MAST without TRANSID (115-184): collect the MAST and the STKO of (stlnr, stlal), all edited STPO of that alternative (via STAS), and all DB STPO of that alternative.
7. Merge the edited rows and the DB rows. Then `SORT lt_stpo BY stlty stlnr stlkn stpoz` + `DELETE ADJACENT DUPLICATES` (194-195, again 213-217). **SORT is not STABLE, so whether the edited row or the DB row survives is undefined [D-9].**
8. Remove the VBKZ = 'D' rows (197-209).

**Post one call per MAST row** (220-546):
1. `CAD_DISPLAY_BOM_WITH_SUB_ITEMS(i_material = matnr, i_plant = werks, i_bom_alternative = stlal, i_bom_type = stlan, i_display_flag = ' ')` collects the **existing sub-items** (installation points), which are re-sent unchanged.
2. Item list: every merged STPO of this alternative, plus every MBX_DEL 'I' line for (matnr, stlnr, stlal) matched to IT_STPO by (stlnr, stlkn, stpoz).
3. STLKN: if initial, `NUMBER_GET_NEXT('01', '/INOWITS/N')`. For 'I' lines this is always called (255-277, 347-369). It does nothing useful, because `CAD_BOM_ITEM` has no STLKN field.
4. Item mapping (`MOVE-CORRESPONDING /INOWITS/MB_STPO -> CAD_BOM_ITEM`, a character-only structure), plus fixes, in the table below.
5. Header (`CAD_BICSK`), in the table below.
6. `CAD_CHANGE_BOM_WITH_SUB_ITEMS(i_bom_header, TABLES bom_item, bom_sub_item, dms_class_data, sap_field_data) -> e_return, e_message` (485-498). The complete item list is sent, so **items that are not sent are deleted by the CAD interface**. That is how 'D' works.
7. If `e_return = 0`:
   - BAPIRET2 type **'S'**, message `Material <matnr> Plant <werks> Usage <stlan> Alternative BOM <stlal> is changed successfully`;
   - `BAPI_TRANSACTION_COMMIT wait = 'X'` **per BOM** (502-517).
8. If `e_return <> 0`: type **'E'**, message `Material <matnr> Plant <werks> Usage <stlan> Alternative BOM <stlal> - <e_message>`, no rollback (519-531).
9. The long-text code (CREATE_TEXT/SAVE_TEXT for MZU/MKO/MPO) is fully commented out (549-717), so **BOM long texts are not changed by mass change**.

Item mapping and fixes:

| Target (CAD_BOM_ITEM, char) | Source | Fix applied (mass_chg) |
|---|---|---|
| all same-named fields: POSNR, POSTP, IDNRK, MENGE (C18), MEINS, SORTF, FMENG, AUSCH (C6), AVOAU (C6), NETAU, SCHGT, BEIKZ, ERSKZ, SANKA, SANKO, REKRS, NLFZT (C3), VERTI, POTX1, POTX2, LGORT, KZKUP, DSPST, ALPGR, ALPST, ALPRF, PRVBE, NLFZV (C4), ITSOB, RFPNT, UPSKZ, PSWRK, NFMAT, EKGRP, LIFNR, LIFZT, PREIS, PEINH, WAERS, SAKTO, ROANZ, ROMS1-3, ROMEI, ROMEN, ROKME, RFORM, RVREL, STKKZ, CADPO, ALPOS, MATKL, WEBAZ, DOKAR, DOKNR, DOKVR, DOKTL, EWAHR, EKORG, CLASS, KLART, POTPR, NFEAG, NFGRP, INTRM, KZCLB, NLFMV, AUSKZ, SANVS | same name in `/INOWITS/MB_STPO` | |
| MEINS | | `'ST'` -> `'PC'` (283), then `SELECT SINGLE mseh3 FROM t006a WHERE msehi = meins AND spras = sy-langu` (310) |
| UPSKZ | | cleared when POSTP D or T and UPSKZ = 'X' (286-290) |
| AVOAU / AUSCH | | cleared when equal to `' 0.00'` (291-297) |
| NLFZT / NLFZV | | cleared when `' 0'` / `'  0'` (299-304) |
| ROAME, SANFE, SANIN | | always cleared (305-308) |
| (long text) | MB_STPO-ITEM_TEXT | collected into `lt_tline3`, never saved |

Header mapping (`CAD_BICSK`):

| Field | Source |
|---|---|
| MATNR, WERKS, STLAN, EXSTL, STLAL, LOSVN, LOSBS | MB_MAST (422-428) |
| TCODE | `'CS02'` (430) |
| DATUV | `sy-datum`, rewritten as **'DDMMYYYY' text** (432-439) **[D-10]** |
| ZTEXT, STLBE, AENNR, LOEKZ, BMENG, LABOR, STKTX, STLST | MB_STKO (441-465) |
| CADKZ | `' '` |

**Return to the WD** (CC approve_mass_chg ~2680-2789):
- If **any** 'E' exists:
  - all 'S' messages are shown via `report_success` and all 'E' via `report_error_message`;
  - `lv_error = 'X'`, **no `cl_wf=>complete`**, the request stays at L2;
  - BOMs that succeeded are already committed **[D-11]**.
- If there are no errors:
  - `cl_wf=>complete` with text `Mass BOM Change Req. from <uname> Plant <werks> has reviewed with ref. to trans ID <id> is waiting for approval` (sic, the same text as the reviewer);
  - then `create_comm`, `attach` and `appr_mail`.

**approve_mass_chg never calls `cl_wf=>get_final`.** It relies on the Approve button being visible only at L2 (F.2.1). With a three-level config, a non-final approver would post.

### F.2.9 Mails (mass change)

| When | Method | Receiver | Subject / body |
|---|---|---|---|
| Submit at L0 / L1 | CC submit_mass_chg -> `CREATE_ALERT` template `/INOWITS/MDM_MASS` | et_mail_id from cl_wf (L0); initiator + et_mail_id (L1) | see A.5.35 (texts quoted there) |
| Approve OK | CC `appr_mail` (2791-2934) -> `send_appr_mail` (14503-14787, A.5.30) | the **WF creator** (`SWWWIHEAD-WI_CREATOR` of `M_TRANS-TOP_WI_ID`, then USR21/ADR6 default SMTP). Sender = approver's SMTP. | Subject `Mass material change req. ref to. trans id <id>`; body "Dear Sir/Madam, / Mass material change request has been approved with ref. to trans id <id> / Please find the attached document of mass material change document with status / Regards / SAP / Note: This is autogenerated mail. Do not reply". The attachment is built from lt_retu (BAPIRET2) + the item table (A.5.30). The word "material" is copied from the material app; the rebuild should say "BOM". |

### F.2.10 `/INOWITS/MB_SUCCESS_ST` and `/INOWITS/MB_LOG` (not part of ZMDM_BOM)

`/INOWITS/MB_SUCCESS_ST`:
- Fields: MATNR, SUCCES_FAILURE CHAR1 ('S'/'F'), MSG CHAR120.
- Used only by `/INOWITS/MDM_MB_MASS_CREATE` (FG /INOWITS/MDM include LMDMU18; WBCROSSGT), the **mass BOM creation** app (app id MBC, WF WS90000103 "MDM Mass Creation").
- That FM posts via `CAD_CREATE_BOM_WITH_SUB_ITEMS` and commits per BOM (mass_create:199-225).
- ZMDM_BOM never calls it.

`/INOWITS/MB_LOG`:
- Fields: COUNTER, CDATE, WERKS, UDATE, UTIME, USERNAME, CHANGENR, OBJECTID, MATNR, IDNRK, STLAL, CHNGIND, TEXT, VALUE_NEW, VALUE_OLD, FIELD, FNAME, CNT. Key MANDT + COUNTER + CDATE + WERKS.
- Written only by the report `/INOWITS/BOM_CHANGE_LOG` (no tcode in TSTC). The report reads `CDHDR/CDPOS WHERE objectclas = 'STUE' AND tcode = 'CS02'` for a date range of at most 31 days ("Date range Exceeded more than one month"), then `DELETE FROM /inowits/mb_log WHERE werks = p_werks` and MODIFY (change_log:107-505).
- 0 rows on EDS.
- **Not written by the WD or the mass change.** If you need a BOM change history in the new app, read CDHDR/CDPOS (object class STUE) directly.

---

## F.3 `/INOWITS/CL_WF` - only what the BOM flow uses

The BOM WD calls exactly these methods: `start` (BC, BX, BP, MBX), `complete`, `sendback`, `reject`, `get_final` and `read`. The count of calls is in A.4. **`mat_start`, `mat_complete`, `re_submit`, `forward_agent`, `re_initiate`, `start11`, `start_sep`, `forward`, `complete_frwd` are not called by ZMDM_BOM.** They are summarised in F.3.9.

The class is `FINAL`, `CREATE PUBLIC` and implements BI_OBJECT, BI_PERSISTENT, IF_WORKFLOW and IF_SWF_IFS_WORKITEM_EXIT (empty). All methods used are **static**.

Text symbols: the ADT text-pool endpoint returned 404, so the TEXT-nnn values below come from the inline comments next to every use. They match the container element names that the WD reads (APP_ID, GEN_TYPE, GEN_FIELD) and the status letters seen in TRANS_I on EDS.

| TEXT | value | TEXT | value |
|---|---|---|---|
| 000 | X | 017 | TRANS_ID |
| 001 | E | 018 | APP_ID |
| 004 | WF_ID | 019 | WF_TYPE |
| 006 | R | 020 / 021 / 022 / 045 | GEN_TYPE / GEN_FIELD / GEN_FIELD2 / GEN_FIELD3 |
| 007 | A | 023 / 024 / 025 | WORKITEM_TEXT_INIT / _REVIEW / _APPR |
| 011 | I | 026 / 027 / 028 | LEVEL_FLOW / LEVEL_DEFINITION / ROLE_DETAILS |
| 012 | LV_INIT | 029 | L0 |
| 013 | AGENT | 030 | C |
| 014 | US (agent prefix) | 031 | LOOP_CON |
| 015 | ROLE | 032 | W (dialog WI type) |
| 016 | LEVEL | 033 / 038 / 040 / 041 | COMPLETED / READY / STARTED / WAITING |
| 034 / 035 / 036 / 037 | LV_INITIATED_ROLE / LV_APPR_SKIP / LV_GOTO_REVIEWER / LV_GOTO_INIT | 039 / 046 | S (sendback) / F (forward) |

Messages (from comments):

| Text | Message |
|---|---|
| 002 | "Workflow ID does not exist" |
| 003 | "Application ID is required" |
| 008 | "Please maintain Approver role" |
| 009 | "Workflow not maintained for this combination" |
| 010 | "Please maintain Role Assignment details" |

Message type `/INOWITS/WF_MSG_TT` has lines of `SWR_MESSAG` (MSG_TYPE, LINE, ...).

### F.3.1 Config and runtime tables (EDS DD03L)

`/INOWITS/WF_KEY` (app -> workflow template):

| MANDT* | APP_ID* CHAR6 | KEY_NAME* CHAR20 | VALUE* CHAR20 | ACTIVE CHAR1 | CREATED_ON/BY, CHANGED_ON/BY |
|---|---|---|---|---|---|

`/INOWITS/WF_DEF` (level definition; * = key):
- MANDT*, APP_ID* CHAR6;
- GEN_TYPE* CHAR15, GEN_FIELD* CHAR10, GEN_FIELD2* CHAR20, GEN_FIELD3* CHAR20, GEN_FIELD4* CHAR20;
- TYPE_LVL* CHAR1 (I/R/A), LVL* CHAR20 (L1, L2, ...), LEVEL_TEXT CHAR30;
- MAX_ROLE NUMC2, MIN_APPR NUMC2;
- TYPE CHAR2 ('01' sequential / '02' parallel), ACTIVE CHAR1;
- CREATED_ON/BY, CHANGED_ON/BY;
- PIR_TYPE CHAR2.

`/INOWITS/WF_ROLE` (agents):
- MANDT*, APP_ID*, START_DATE* DATS;
- GEN_TYPE*, GEN_FIELD*, GEN_FIELD2*, GEN_FIELD3*, GEN_FIELD4*;
- LVL* CHAR20, ROLE* CHAR2;
- AGENT CHAR12 (SAP user), NAME CHAR70;
- IS_APPR CHAR1 ('X' = gets the work item; blank = notification only);
- LEVEL_TEXT CHAR3, MAIL_ID CHAR250 (external notification), END_DATE DATS, ACTIVE CHAR1;
- CREATED_ON/BY, CHANGED_ON/BY;
- USER_F CHAR20, DEPT CHAR30.

`/INOWITS/F_MAIL` (final mail list):

| MANDT* | APP_ID* | GEN_TYPE* | GEN_FIELD* | GEN_FIELD2* | MAIL* CHAR241 |
|---|---|---|---|---|---|

`/INOWITS/WF_COUN` (parallel completion counter):

| MANDT* | TRANSID* | APP_ID* | GEN_TYPE* | GEN_FIELD* | GEN_FIELD2* | LVL* | COMPLETED INT1 |
|---|---|---|---|---|---|---|---|

`/INOWITS/M_TRANS` (request header):
- MANDT*, TRANSID* NUMC10, APP_ID* CHAR6;
- OBJ_VALUE CHAR20;
- STATUS NUMC2: 00 draft, 01 requested, 02 in progress, 03 completed, 04 sent back, 05 rejected;
- START_DATE, END_DATE, START_TIME, END_TIME;
- USER_ID CHAR30, TOP_WI_ID NUMC12, DUPLICATE CHAR1;
- GEN_TYPE, GEN_FIELD, GEN_FIELD2, GEN_FIELD3.

`/INOWITS/TRANS_I` (history, one row per action):
- MANDT*, TRANSID*, APP_ID*, SERIAL_NO* NUMC5, LVL* CHAR20, TYPE_LVL* CHAR1;
- ROLE* NUMC10 (/INOWITS/ROLE_ID);
- START_DATE, END_DATE, START_TIME, END_TIME;
- USER_ID CHAR30;
- STATUS CHAR1: I initiated, C completed, R rejected, S sent back, F forwarded.

`/INOWITS/WF_R_H` (MANDT*, APP_ID*, GEN_TYPE, GEN_FIELD, GEN_FIELD2, LVL, ROLE, AGENT, ACTIVE, CREATED/CHANGED):
- **not read by any method the BOM flow uses**;
- 0 rows for BOM app ids.

`/INOWITS/WF_LVL` (view-based agents):
- MANDT*, APP_ID*, GEN_TYPE*, GEN_FIELD*, GEN_FIELD2*, GEN_FIELD3*, GEN_FIELD4*, LVL*, AGENT*, VIEW_NAME*, ACTIVE, READ_ONLY, CREATED/CHANGED;
- used only for app MX;
- 0 rows for BOM.

### F.3.2 `start` (cl_wf:7104-7988)

```abap
class-methods START importing
  value(IV_APP_ID) type /INOWITS/WF_APP_ID
  value(IV_GEN_TYPE) type /INOWITS/WF_GEN_TYPE optional
  value(IV_GEN_FIELD) type /INOWITS/WF_GEN_FIELD optional
  value(IV_GEN_FIELD2) type /INOWITS/WF_GEN_FIELD2 optional
  value(IV_GEN_FIELD3) type /INOWITS/WF_GEN_FIELD3 optional
  value(IV_GEN_FIELD4) type /INOWITS/WF_GEN_FIELD4 optional
  value(IV_LEGAL) type CHAR1 optional          " vendor apps only
  value(IV_ACCOUNT) type CHAR1 optional        " vendor apps only
  value(IV_DEPARTMENT) type CHAR1 optional     " vendor apps only
  value(IV_TRANS_ID) type /INOWITS/TRANSID optional
  value(IV_WORKITEM_TEXT) type STRING optional
  value(IV_SIMULATE) type CHAR1 optional
  value(IV_EXTEND_TYPE) type CHAR1 optional
  value(IV_PIR_WF) type /INOWITS/PIR_WF_TYPE optional   " PIR apps only
  value(IV_UNAME) type SY-UNAME optional
  value(IV_OPEN_ITEM) type DMBTR optional               " VU only
  value(ASSIGN_COSTCENTER) type CHAR1 optional          " PH only
 exporting
  value(EV_INITIATOR_MAIL_ID) type STRING
  value(EV_WORKITEM_ID) type SWR_STRUCT-WORKITEMID
  value(ET_MESSAGE) type /INOWITS/WF_MSG_TT
  value(ET_AGENT) type /INOWITS/M_AGENT_TT
  value(ET_MAIL_ID) type /INOWITS/M_MAIL_ID_TT
  value(EV_IS_NEXT_LVL) type CHAR1.
```

The BOM flow passes only IV_APP_ID, IV_GEN_TYPE, IV_GEN_FIELD, IV_GEN_FIELD2, IV_TRANS_ID, IV_WORKITEM_TEXT and IV_SIMULATE.

Algorithm:
1. `lv_uname = iv_uname`, or `sy-uname` if initial (7205-7209). If the app id is empty, the error is "Application ID is required".
2. Upper-case all generic fields (7222-7227).
3. `SELECT SINGLE value FROM /inowits/wf_key WHERE app_id = iv_app_id AND key_name = 'WF_ID' AND active = 'X'` gives the **task** (WS number) (7231-7252). If not found: E "Workflow ID does not exist", error flag set (it continues reading anyway).
4. `SELECT * FROM /inowits/wf_def WHERE app_id, gen_type, gen_field, gen_field2 AND active = 'X'` (7255-7264). GEN_FIELD3/4 are filtered in ABAP (7267-7283):
   - if iv_gen_field3 is given and rows with that value exist, keep only those;
   - otherwise keep only rows with an empty gen_field3.
   - The BOM flow never passes gen_field3, so **only rows with GEN_FIELD3 = '' count**.
5. If there are no level rows: E "Workflow not maintained for this combination".
6. Otherwise:
   - **no 'R' level**: `lv_reviewer_skip = 'X'`;
   - **no 'A' level**: E "Please maintain Approver role".
   - (The VU/PH/PIR/vendor/MX special cases at 7288-7495 do not apply to BOM.)
7. `SELECT * FROM /inowits/wf_role WHERE app_id, gen_type, gen_field, gen_field2 AND active = 'X' AND end_date >= sy-datum` (7497-7507), with the same GEN_FIELD3 filtering. **START_DATE is not checked**: future-dated rows are already active. If no rows: E "Please maintain Role Assignment details".
8. **If `iv_simulate = 'X'` or any error occurred, the method returns here with ET_MESSAGE only.** This is the "simulation mode": nothing is written, and no agents or mails are returned.
9. Real start (7565-7981):
   1. `ev_initiator_mail_id = get_mail_id( sy-uname )`.
   2. Choose the first level:
      - if WF_DEF has an 'I' level: `LV_INIT = 'X'` and that I level is the first level;
      - otherwise `ev_is_next_lvl = 'X'`, `LV_INIT = ' '`, and the first level is the 'R' level, or the 'A' level if there is no reviewer (7601-7622).
   3. Agents of that level:
      - **TYPE '01' (sequential)**: the **first** WF_ROLE row of that LVL with IS_APPR = 'X'. Rows are sorted by lvl, role, so this is the lowest ROLE number. Container AGENT = `'US' && agent`, and ROLE = that role (7629-7655).
      - **TYPE '02' (parallel)**: **every** IS_APPR = 'X' row of the level gives one AGENT line (7701-7714).
   4. Container lines written (`SWR_CONT` element/value):

      | Element | Value |
      |---|---|
      | LV_INIT | 'X' or ' ' |
      | AGENT (1..n) | 'US' + agent |
      | ROLE | first role |
      | LEVEL | first level |
      | TRANS_ID | |
      | APP_ID | |
      | WF_TYPE | 01 or 02 |
      | GEN_TYPE | |
      | GEN_FIELD | |
      | GEN_FIELD2 | |
      | GEN_FIELD3 | |
      | WORKITEM_TEXT_INIT, WORKITEM_TEXT_REVIEW, WORKITEM_TEXT_APPR | all = iv_workitem_text |
      | EXTEND_TYPE | only if given |
      | `Remind_Mailid` | `'Reminding@gmail.com'` (test leftover) |
      | LV_REVIEWER_SKIP | |
      | LV_APPR_SKIP | |
      | LEVEL_FLOW (n) | levels in the order I, then R, then A |
      | LEVEL_DEFINITION (n) | each WF_DEF row MOVEd flat into the string |
      | ROLE_DETAILS (n) | each WF_ROLE row MOVEd flat |

   5. ET_AGENT = the AGENT values without 'US'. ET_MAIL_ID = SMTP of each agent (`get_mail_id`: USR21 -> ADR6 with FLGDEFAULT = 'X'). Also added: WF_ROLE rows of the current level with IS_APPR <> 'X' (AGENT's SMTP, or MAIL_ID) (7893-7948).
   6. `SAP_WAPI_START_WORKFLOW( task = lv_task, user = lv_uname, input_container = lt_container ) -> ev_workitem_id, et_message` (7950-7958). DO_COMMIT defaults to 'X', so **this commits**.
   7. If there is no E message: `/INOWITS/M_TRANSID_UPDATE( iv_trans_id, iv_app_id, iv_role_id = lv_uname, iv_level = 'L0', iv_top_wi_id = ev_workitem_id, iv_uname = lv_uname, iv_status = 'I' )` (7971-7981).

`/INOWITS/M_TRANSID_UPDATE` (upd:1-87):
- ALPHA-converts the transid and reads M_TRANS. If the row exists:
  - `UPDATE m_trans SET top_wi_id` (if given);
  - INSERT TRANS_I with SERIAL_NO = MAX+1, APP_ID, ROLE = iv_role_id, USER_ID = iv_uname or sy-uname, LVL, STATUS, TYPE_LVL, END_DATE/END_TIME = now;
  - **`COMMIT WORK AND WAIT`**.
- **ROLE is NUMC10, but the caller passes the user name.** NUMC keeps only the digits: 'MDM_USER1' becomes 0000000001 (seen on EDS TRANS_I of 26636) and 'IT_AMIT' becomes 0 **[D-12]**.

### F.3.3 `complete` (cl_wf:272-1180)

```abap
class-methods COMPLETE importing value(IV_WORKITEM_ID) type SWR_STRUCT-WORKITEMID
                                 value(IV_WORKITEM_TEXT) type STRING optional
                       exporting value(EV_INITIATOR_MAIL_ID) type STRING
                                 value(EV_IS_NEXT_LVL) type CHAR1
                                 value(ET_MESSAGE) type /INOWITS/WF_MSG_TT
                                 value(ET_AGENT) type /INOWITS/M_AGENT_TT
                                 value(ET_MAIL_ID) type /INOWITS/M_MAIL_ID_TT.
```

1. `SWWWIHEAD-TOP_WI_ID` of the work item, then the initiator = `WI_AAGENT` of the first row with that TOP_WI_ID, and its mail (383-404).
2. `SAP_WAPI_READ_CONTAINER(top)` reads TRANS_ID, LEVEL, APP_ID, WF_TYPE, GEN_TYPE, GEN_FIELD, GEN_FIELD2, ROLE, the three WORKITEM_TEXT_* elements, and the tables LEVEL_DEFINITION, ROLE_DETAILS and LEVEL_FLOW (406-560). GEN_FIELD3/4 are read from the GEN_FIELD2 element by copy-paste **[D-13]**, but they are not used afterwards.
3. `M_TRANSID_UPDATE(level = current LEVEL, role = ROLE, status = 'C')` (564-571). **This commits before the work item is completed.**
4. Decide whether the current level is finished:
   - LEVEL = 'L0' (initiator resubmitting): next level.
   - Sequential (WF_TYPE 01): count the roles with `role <= current` and IS_APPR = 'X` on this level. If the count equals `MAX_ROLE`, go to the next level. Otherwise:
     - `UPDATE m_trans SET status = '02'`;
     - set ROLE = the next higher role and AGENT = its agent;
     - set LOOP_CON = 'C' (stay in the level) (588-657).
   - Parallel (02): `SELECT SINGLE * FROM /inowits/wf_coun` for (transid, app, gen*, lvl), then completed + 1. If that equals `MIN_APPR`, go to the next level and complete all siblings. Otherwise set status '02' (659-733).
5. Next level (740-851):
   - The position in LEVEL_FLOW gives the next LVL.
   - LOOP_CON is 'E' (exit the loop, `ev_is_next_lvl = 'X'`) if the TYPE_LVL changes (for example R -> A). Otherwise it is 'C'.
   - Agents: first IS_APPR role (sequential) or all (parallel). New LEVEL and WF_TYPE.
6. Last level (852-885):
   - `UPDATE m_trans SET status = '03'`;
   - LOOP_CON = 'E';
   - ET_MAIL_ID += `/INOWITS/F_MAIL` rows (none for BOM on EDS).
7. Always written: LV_INITIATED_ROLE, LV_APPR_SKIP, LV_GOTO_REVIEWER = ' ', LV_GOTO_INIT = ' ', WORKITEM_TEXT_* = iv_workitem_text, Remind_Mailid. ET_AGENT/ET_MAIL_ID are filled as in START (888-999).
8. `SAP_WAPI_WRITE_CONTAINER(top, overwrite_tables_simple_cont = 'X')`, which commits. If there is no E:
   - `WAIT UP TO 2 SECONDS`, `BAPI_TRANSACTION_COMMIT`;
   - `SAP_WAPI_WORKITEM_COMPLETE(iv_workitem_id)` **without ACTUAL_AGENT, so SY-UNAME must be an agent of the work item**;
   - if OK: `MODIFY /inowits/wf_coun` (completed + 1 for sequential);
   - if the level is complete (parallel): every other READY/STARTED/WAITING dialog work item under the top work item is completed with `actual_agent` = its SWWUSERWI user (or sy-uname);
   - `WAIT 2 s` + commit (1046-1178).

### F.3.4 `get_final` (cl_wf:1771-2038)

`importing IV_WORKITEM_ID optional, exporting EV_IS_FINAL CHAR1, ET_MESSAGE, ET_MAIL_ID`.

1. Read the top container (LEVEL, WF_TYPE, ROLE, WORKITEM_TEXT_APPR, LEVEL_DEFINITION, ROLE_DETAILS, LEVEL_FLOW).
2. If the current level's TYPE_LVL <> 'A', return `EV_IS_FINAL = ' '`.
3. Sequential: final if the count of roles `<= current` equals MAX_ROLE.
4. Parallel: count the **COMPLETED** dialog work items with the same text and the same creation date and time as this work item, then add 1. Final if that equals MIN_APPR. This uses SWWWIHEAD, not WF_COUN as `complete` does **[D-14]**.
5. When the level is done **and** it is the last LEVEL_FLOW entry: `EV_IS_FINAL = 'X'`, and ET_MAIL_ID = mails of **all** ROLE_DETAILS rows.

The BOM WD calls this before posting in bapi_update (create), bapi_chg_update (change) and plnt_bapi_update (BP). **It does not call it for MBX** (F.2.8).

### F.3.5 `read` (cl_wf:4325-4357)

`importing IV_WORKITEM_ID, exporting ET_CONTAINER /INOWITS/WF_CONTAINER_TT, ET_MESSAGE`. It reads the TOP_WI_ID from SWWWIHEAD, then calls `SAP_WAPI_READ_CONTAINER(top)` and returns the raw container.

### F.3.6 `sendback` (cl_wf:6212-6839)

Signature as `complete`.

1. Find the initiator (`WI_AAGENT` of the top work item) and the READY dialog work items under the top work item.
2. Read the container.
3. `M_TRANSID_UPDATE(status = 'S')`, which commits.
4. Sequential with a lower role on the same level: return to that previous role (ROLE/AGENT, LOOP_CON 'C').
5. Otherwise (parallel, or the lowest role): **always return to the initiator**. `lv_index` is forced to 0 at 6480; the "previous level" code is dead.
   - Container: AGENT = initiator, LEVEL = 'L0'.
   - If the current level is 'I': LOOP_CON = 'C'.
   - Otherwise: LOOP_CON = 'E', LV_APPR_SKIP = 'X', LV_GOTO_REVIEWER = ' ', LV_GOTO_INIT = 'X', LV_INIT = 'X'.
6. Write the WORKITEM_TEXT_* elements, then `SAP_WAPI_WRITE_CONTAINER` (commits), `WAIT 2 s`, commit.
7. `UPDATE m_trans SET status = '04'`.
8. Complete every READY sibling with its SWWUSERWI user.
9. **`DELETE FROM /inowits/wf_coun WHERE transid AND app_id`** (resets parallel counters) (6766-6837).

### F.3.7 `reject` (cl_wf:4360-4616)

`importing IV_WORKITEM_ID, exporting EV_INITIATOR_MAIL_ID, ET_MESSAGE, ET_MAIL_ID`.

1. Read the container.
2. ET_MAIL_ID = mails of all ROLE_DETAILS rows whose level is `<=` the current level (number after 'L').
3. `UPDATE m_trans SET status = '05'`.
4. `M_TRANSID_UPDATE(status = 'R')`, which commits.
5. Container: LV_APPR_SKIP = 'X', LOOP_CON = 'E', LV_GOTO_REVIEWER = ' ', LV_GOTO_INIT = ' '. Then `SAP_WAPI_WRITE_CONTAINER`.
6. **Every READY dialog work item under the top work item is cancelled with `SAP_WAPI_ADM_WORKFLOW_CANCEL`**, followed by `BAPI_TRANSACTION_COMMIT` each time. This is an admin WAPI: the user needs WF admin authority (S_WF_WI), otherwise the cancel fails silently because the messages are not checked. A work item in status STARTED (the one being processed) is not cancelled by this loop; the WF template moves it on through LOOP_CON = 'E'.

### F.3.8 What is configured on EDS for the BOM apps (client 900, 2026-12-08)

**WF_KEY (KEY_NAME = 'WF_ID', all ACTIVE = 'X') and the templates and steps (SWDSSTEPS, HRS1000 EN):**

| App | Template | Name | Dialog tasks (init / review / approve) |
|---|---|---|---|
| BC | WS90000021 | MDM BOM Creation (MDM_BC) | TS90000061 MDM_BC_INIT / TS90000062 MDM_BC_REV / TS90000063 MDM_BC_APPR (version 0001) |
| BX | WS90000036 | MDM BOM Change Process (MDM_BOM_CH) | TS90000095 / TS90000096 / TS90000097 (version 0001) |
| BP | WS90000037 | MDM BOM Plant Process (MDM_BOM_pla) | TS90000098 / TS90000099 / TS90000100 (version 0001) |
| MBX | WS90000461 | MDM BOM Change Process (MDM_BOM_CH) | TS90000679 BOM mass Change Initiator / TS90000680 Review / TS90000681 Approver (versions 0000 + 9999) |
| MBC (not ZMDM_BOM) | WS90000103 | MDM Mass Creation | |

HRS1000 also has Russian-language rows with old texts (PUR_ORDER etc.); ignore them.

**Routing keys actually passed** (this corrects the table in A.4):

| App | GEN_TYPE | GEN_FIELD | GEN_FIELD2 | Where |
|---|---|---|---|---|
| BC | MARA-MTART of the header material | MAST-STLAN | MAST-EXTWG (added 17.07.2025) | V_INITIATOR 2540-2583, V_INITI_RESUB 3570 |
| BX | MARA-MTART | STLAN | EXTWG | V_CHG_INITIATOR 2259-2272 |
| BP | MARA-MTART | STLAN | EXTWG | CC 12307/12597 (A.4) |
| MBX | KEY_DATA-WERKS (plant) | KEY_DATA-STLAN | (none) | CC 16431/16454 |
| V_DISPLAY (copy and resubmit from display) | gv_appid | as above | **not passed** (commented out) | V_DISPLAY 1496/1571 |

**WF_DEF rows** (TYPE_LVL / LVL / MAX_ROLE / MIN_APPR / TYPE / ACTIVE):

BC:
- FERT/1/'' : R L1 01/01/01 X; A L2 01/01/**02** X (parallel)
- FERT/1/SP001 : R L1 01/01/01 X; A L2 01/01/02 X
- FERT/5/'' : R L1 01/01/01 **inactive**; A L2 01/01/01 X
- ROH/1, ROH/5, PKGN/1, VERP/1 : R L1 + A L2, all 01/01/01 X
- WIP/1 : R L1 **inactive**; A L2 X

BX:
- FERT/1/'', FERT/1/SP001, FERT/5, ROH/1, PKGN/1 : R L1 + A L2, 01/01/01 X

BP:
- ROH/1/'' : R L1 X, A L2 X
- ROH/1/SP001 : R L1 **inactive**, A L2 X
- FERT/1 : A L2 X only

MBX:
- 3P01/1, 3P02/1, DP01/5, DP02/5 : R L1 + A L2 X
- WIP/1 : R L1 + A L2. 'WIP' is not a plant; probably a mis-keyed row.

**WF_ROLE rows** (LVL / ROLE / AGENT / IS_APPR / END_DATE / ACTIVE):

BC:
- FERT/1/'' :
  - L1 02 MDM_USER1 X 9999 X
  - L2 02 MDM_USER1 X 9999 **inactive**
  - L2 03 90008842 X **20250731** X (expired)
  - **So there is no valid L2 approver for BC FERT usage 1 without EXTWG on EDS today.** START still succeeds, because it checks only that WF_DEF has an 'A' level, so the approver step would have no agent **[D-15]**.
- FERT/1/SP001 : L1 02 IT_FCOMMON; L2 03 90006476
- FERT/5 : L1 01 90006476; L2 01 MDM_USER1
- PKGN/1 : L1, L2 02 MDM_USER1
- ROH/1 : 01 IT_AMIT (not approver, inactive) + 02 MDM_USER1 (L1, L2)
- ROH/5, VERP/1 : 01 IT_AMIT (inactive) + 02 IT_ABAP
- WIP/1 : L1 01 IT_ABAP, L2 01 MDM_USER1

BX:
- FERT/1/'' : L1, L2 03 IT_FCOMMON
- FERT/1/SP001 : L1 03 90006476, L2 03 MDM_USER1
- FERT/5 : L1, L2 01 IT_AVISHEK
- PKGN/1 and ROH/1 : 01 MDM_USER1 (IS_APPR blank, so notification only) + 02 IT_FCOMMON (approver)

BP:
- FERT/1 : L2 01 MDM_USER1
- ROH/1 : L1 01 IT_ABAP, L2 01 IT_ABAP
- ROH/1/SP001 : L1 01 IT_ABAP, L2 01 MDM_USER1

MBX:
- all 10 rows have agent IT_AMIT, L1 and L2, role 01.

Empty for the BOM app ids: `/INOWITS/F_MAIL`, `/INOWITS/WF_R_H`, `/INOWITS/WF_LVL`, `/INOWITS/MDM_A_I`, `/INOWITS/MDM_V_N`.

`/INOWITS/WF_COUN` has 373 rows for BC/BX/BP/MBX.

**Runtime data:**
- M_TRANS by status:
  - BC: 00:1, 01:49, 03:84, 04:2, 05:31
  - BX: 01:18, 03:38, 04:2, 05:18
  - BP: 01:18, 03:30, 05:9
  - MBX: 01:2, 03:2
- Example TRANS_I for BC 0000026636 (WIP/1, reviewer inactive, so it goes straight to L2):
  - `00001 L0 role 0000000001 MDM_USER1 I`
  - `00002 L2 ... C`
  - `00003 L2 ... C`

### F.3.9 Methods not used by ZMDM_BOM (for completeness)

| Method | What differs |
|---|---|
| `mat_start` (3604-4322) | Same as `start`, plus `IV_SEL_FLAG`, GEN_FIELD3/4 (material master apps). |
| `mat_complete` (2168-3601) | Material-app variant of `complete`. |
| `re_submit` (5343-6209) | `IV_UNAME` mandatory. It does **`MOVE iv_uname TO sy-uname`** (5427) and completes with `actual_agent = iv_uname`. This is how other apps act for a user when called by a technical user. |
| `forward_agent` (1648-1768) | Writes AGENT and LEVEL into the container, then `SAP_WAPI_FORWARD_WORKITEM(user_id = new, current_user = old)`. It also calls TRANS_I update with status 'F', but **lv_trans_id and lv_appcation_id are never filled**, so the history row goes to an empty transid. |
| `re_initiate`, `start11`, `start_sep`, `forward`, `complete_frwd`, `dynamic_agent`, `get_sla`, `send_sla_mail` | Not referenced by the BOM WD. |

### F.3.10 Users and commits (who runs what)

1. Every CL_WF call runs inside the WD session, so **SY-UNAME is the logged-on dialog user**:
   - START passes `user = sy-uname` (or IV_UNAME) as the workflow initiator;
   - COMPLETE completes the work item **as SY-UNAME**, with no actual_agent;
   - TRANS_I-USER_ID = sy-uname.
   - If the new app calls the backend with a technical user, you must either:
     - call under the real user (principal propagation / user-bound RFC), or
     - pass the user as IV_UNAME (START) and use an `actual_agent`-style complete (as `re_submit` does), and write TRANS_I with the real user.
2. Commit points (no single LUW, nothing can be rolled back after a failure):
   - **START**: `SAP_WAPI_START_WORKFLOW` (DO_COMMIT 'X'), then M_TRANSID_UPDATE `COMMIT WORK AND WAIT`.
   - **COMPLETE**:
     1. M_TRANSID_UPDATE commit;
     2. `SAP_WAPI_WRITE_CONTAINER` (DO_COMMIT 'X');
     3. `WAIT UP TO 2 SECONDS` (implicit DB commit);
     4. `BAPI_TRANSACTION_COMMIT`;
     5. `SAP_WAPI_WORKITEM_COMPLETE` (DO_COMMIT 'X');
     6. sibling completes;
     7. WAIT + commit.
   - **SENDBACK / REJECT**: the same pattern, plus `SAP_WAPI_ADM_WORKFLOW_CANCEL` (DO_COMMIT 'X') per open work item.
   - DO_COMMIT defaults verified in FUPARAREF on EDS for SAP_WAPI_START_WORKFLOW, SAP_WAPI_WORKITEM_COMPLETE, SAP_WAPI_WRITE_CONTAINER, SAP_WAPI_ADM_WORKFLOW_CANCEL and SAP_WAPI_FORWARD_WORKITEM.
   - Consequence: whatever staging rows the caller wrote **before** calling CL_WF get committed by CL_WF, even if the WF step then fails.

---

## F.4 Authorisation objects, number ranges, locks

### F.4.1 Authorisation objects (TOBJ / TOBJT / TACTZ / AGR_1251 on EDS)

| Object | Text | Fields | Allowed ACTVT (TACTZ) | Checked where | Fields actually passed |
|---|---|---|---|---|---|
| ZMDM_B2 | BOM Authorization Object | ACTVT, MTART, STLAN | 01, 02 | (a) V_SEARCH 1210, app entry gate: fail -> plug TO_COMPLETE "You are not Authorized for MDM: BOM Master" (B). (b) V_MAIN 945, Create BOM: fail -> "You are not Authorized for the given material type <mtart> and BOM usage <stlan>" (C.3.1) | (a) ACTVT '01' only. (b) ACTVT '01' + MTART (MARA of the header) + STLAN |
| ZMDM_B1 | MDM: Bom Authorization Object | ACTVT, WERKS | 01 | V_SEARCH 9766, opening a search hit for change / plant assignment: fail -> "You are not authorized." (B). The check at V_SEARCH 1280 is commented out. | ACTVT '01' (also for change) + WERKS |
| ZBOM_ADD | Add Additional Materials based on material type | ACTVT, MTART | 01, 02 | CC `make_views_read_only` 10783, only when STLAN <> '5'. Fail -> ADD_MATNR / REMOVE_BUTTON hidden: the user cannot add or remove components (A.5.23). | **ACTVT '01' only. MTART is defined but not passed, so role values such as MTART = WIP have no effect.** |

Roles on EDS that contain them (AGR_1251):
- `ZROLE_BOM_INITIATOR_MDM`: ZMDM_B1 ACTVT * / WERKS $WERKS; ZMDM_B2 * / * / *.
- `ZROLE_MDM_USER1`: ZMDM_B1, ZMDM_B2 and ZBOM_ADD all *; WERKS $WERKS.
- `ZROLE_BOM_REVIEWER_MDM`: ZBOM_ADD ACTVT 01, MTART WIP.

**No authority check exists** for:
- mass change (MBX);
- reviewer/approver actions (the WF agent assignment is the only gate);
- the posting itself. The BAPIs/CAD FMs do their own standard checks (C_STUE_*) as the dialog user; the BDC simulation does CS01 checks.

There is no check of S_TCODE for CS01/CS02 in the custom code.

### F.4.2 Number ranges and id generation

| Purpose | Mechanism | EDS state |
|---|---|---|
| Item node STLKN in staging | `NUMBER_GET_NEXT nr_range_nr '01' object '/INOWITS/N'`, called at CC 3189, 4054, 4735, 6275, 7365, 13355, 13777, 15932 and mass_chg 255, 347 | TNRO: object `/INOWITS/N`, domain NUM10, buffer X (10). **NRIV has no interval in client 900**, so `interval_not_found` is swallowed by `OTHERS` and STLKN stays initial (A.4). Note: the CAD/BAPI interfaces do not use STLKN anyway. |
| Transaction id (M_TRANS-TRANSID, MASS_T-SUB_TRANS) | `/INOWITS/M_TRANSID_GENERATE`: `MAX(mass_t-sub_trans)` vs `MAX(m_trans-transid)`, then +1 if that exists, then `INSERT m_trans` (gen) | **No number-range object and no lock.** Two parallel requests can get the same id; the INSERT then fails for the second one, and that sy-subrc is not checked **[D-16]**. There is a `WAIT UP TO 1 SECONDS` before each SELECT. |
| SAP BOM number STLNR | assigned by SAP inside CSAP/CAD (standard number range) | standard |

### F.4.3 Enqueue / locks

- No `ENQUEUE_*` / `DEQUEUE_*` call exists in the WD component, `/INOWITS/MASS_CNG`, `/INOWITS/MDM_MB_MASS_CHG`, `/INOWITS/BOM_BDC` or the parts of `/INOWITS/CL_WF` that BOM uses. The only occurrence is an `enqueue_error` exception name inside cl_wf 7094, in an SLA helper.
- Nothing stops two requests (for example a BX change and an MBX mass change) from being open for the same BOM at the same time.
- The only locks are the standard BOM locks that `CSAP_*` / `CAD_*` / CS01 take internally at posting time. A collision then shows up as a posting error ('E' line).
- The new backend should add a business lock: an `ENQUEUE` on a custom lock object, or an "open request" check on M_TRANS + staging by MATNR/WERKS/STLAN/STLAL, at submit time.

---

## F.5 What the junior developer should build (backend checklist for these parts)

1. **Simulation endpoint.**
   - Input: header (MATNR, WERKS, STLAN, STLAL, BMENG, DATUV) and items (POSTP, IDNRK, MENGE, MEINS, SORTF, ...).
   - Run `CSAP_MAT_BOM_CREATE` (or `CSAP_MAT_BOM_MAINTAIN`) in test mode with `BAPI_TRANSACTION_ROLLBACK`.
   - Return all E and A messages with item reference.
   - Keep the artwork check from C.5.2 as a separate rule.
2. **Mass change** (MAST / STKO / STPO):
   - Validate the field list against the whitelist in F.2.2.
   - Stage one row per BOM alternative in normal tables keyed by request id + line number. Do not re-use the transaction id space for sub-rows.
   - Post with `CSAP_MAT_BOM_MAINTAIN` (or keep `CAD_CHANGE_BOM_WITH_SUB_ITEMS`), reading the **current** STPO row by STLNR + STLKN + STPOZ for the fields that were not edited.
   - Return S/E per BOM.
   - Decide explicitly whether partial success completes the workflow; today it does not, but the successes stay posted.
   - Call `get_final` (or the equivalent) before posting.
3. **Workflow:**
   - Either keep calling `/INOWITS/CL_WF` (start with simulate first, then real start; complete / sendback / reject / get_final / read), with the routing keys in F.3.8;
   - or re-implement on the same config tables (WF_KEY, WF_DEF, WF_ROLE, F_MAIL) and the same M_TRANS / TRANS_I semantics (status codes 00-05; I/C/S/R/F).
   - Validate that each level has at least one active, unexpired IS_APPR agent; START does not.
   - Make sure the real user is the work-item actor.
4. **Authority:**
   - Re-implement ZMDM_B2 (app entry: ACTVT 01; create: ACTVT 01 + MTART + STLAN), ZMDM_B1 (ACTVT 01 + WERKS) and ZBOM_ADD (ACTVT 01; also pass MTART if the business wants it).
   - Add a check for MBX (for example ZMDM_B1 on KEY_DATA-WERKS) and for approver actions.
5. **Locks and ids:**
   - Create an NRIV interval for `/INOWITS/N`, or drop it.
   - Use a real number-range object for the transaction id.
   - Add a business lock per BOM.

---

## F.6 Defect list (do not copy)

| # | Where | Defect |
|---|---|---|
| D-1 | bom_bdc:324 | Only MSGTYP 'E' is returned; 'A' (abort) messages are lost, so the simulation can look successful when CS01 aborted. |
| D-2 | bom_bdc:249 | `ROLLBACK WORK` inside the FM in simulate mode rolls back the caller's open LUW. |
| D-3 | bom_bdc:317 | `APPEND wa_log` runs even when no S message exists, so the last message is duplicated. SUBRC export is inverted (4 = no errors). MATNR/WERKS come from the last item. |
| D-4 | bom_bdc:113-143 | Internal MEINS and MENGE with '.' are sent to the dynpro unconverted: user-format and language dependent. Fixed 15-row paging depends on the BDC screen size (no `DEFSIZE`). R items fail, because the variable-size fields are not sent. BMENG and DATUV are ignored. RC29K-STLST is hard-coded '3'. |
| D-5 | CC 15289 | Items without IDNRK (text items, documents) are never simulated. |
| D-6 | V_MASS_CHG 519-766 | Buttons depend on literal level names L0/L1/L2. |
| D-7 | mass_cng:830 | STPO staging is filled from the **first** item of the BOM (READ by STLNR only), so non-edited fields of an edited item can be overwritten with item 1's values at posting. |
| D-8 | mass_cng:865, gen | SUB_TRANS = TRANSID+n, shared with M_TRANS ids. Re-saving with more rows can collide with other transactions. |
| D-9 | mass_chg:194-217 | Edited and DB STPO rows are merged with a non-stable SORT + DELETE ADJACENT DUPLICATES, so the edited value may be discarded. |
| D-10 | mass_chg:432-439 | DATUV is built as 'DDMMYYYY', which depends on the user's date format. ST->PC + T006A-MSEH3 unit hack. |
| D-11 | mass_chg:515, CC approve_mass_chg | Commit per BOM. On a partial failure the workflow is not completed, but the successful BOMs stay changed. Re-approving re-posts all of them. No `get_final` check before posting. |
| D-12 | cl_wf:7969, upd | User name is moved into the NUMC10 `TRANS_I-ROLE` (digits only). |
| D-13 | cl_wf:483-493 | GEN_FIELD3/4 are read from the GEN_FIELD2 element. |
| D-14 | cl_wf:1953-1981 vs 701-717 | `get_final` (SWWWIHEAD count) and `complete` (WF_COUN) use different parallel-approval counters. |
| D-15 | cl_wf:7339-7354, 7497-7547 | START only checks that an 'A' **level** exists, not that it has an active, unexpired IS_APPR agent (EDS: BC FERT/1/'' has none). START_DATE of WF_ROLE is ignored. Test container element `Remind_Mailid = 'Reminding@gmail.com'`. |
| D-16 | gen | Transaction id = MAX+1, no lock and no number range; INSERT sy-subrc is not checked. |
| D-17 | cl_wf:4597-4611 | `reject` uses the admin API `SAP_WAPI_ADM_WORKFLOW_CANCEL` without checking messages. |
| D-18 | cl_wf:6480 | `sendback` always goes to the initiator; the previous-level logic is dead. |

---

# Part 3 — To-be specification and go-live plan (BOM Master inside the Emami Apps MDM portal)

## Flow charts (to-be)

![Figure T1: two screens, one SAP backend](bom-diagrams/t01_architecture.png)

![Figure T2: go-live in phases](bom-diagrams/t02_phases.png)

![Figure T3: submit in the new app](bom-diagrams/t03_submit.png)

![Figure T4: a request moving between the two screens](bom-diagrams/t04_crossui.png)

This part says **what to build and in which order**. It deliberately builds on the existing Material backend of the same portal (`embedded-apps/mm-mdm`, OData service `ZMM_MDM_SRV`, hub route `backend/mmMdm.js`), because that solved the same problem for `/INOWITS/MM_CREATE_PROC` and already runs in parallel with its Web Dynpro. Wherever Part 3 says "as-is X", the behaviour is defined by the chapter named; **do not re-design it, port it**.

## 3.1 Principles (non-negotiable)

1. **Same data, same tables.** The new app reads and writes the *same* staging tables (`/INOWITS/MB_HEAD`, `MB_MAST`, `MB_STKO`, `MB_STPO`, `MB_STPU`, `MB_DRAD`), the same `/INOWITS/M_TRANS`, `TRANS_I`, `CM_META`, `M_SELV` and `BOM_PNT`, in the **same row shape** (including the oddities, A §3 and D.10 #9). A request started in the new app must be reviewable in the Web Dynpro and the other way round.
2. **Same workflow.** Only `/INOWITS/CL_WF` starts, completes, sends back or rejects (as `ZCL_MM_MDM_WORKFLOW` does for materials). No parallel status model, no second inbox. Work items, UWL and the Web Dynpro reviewer/approver screens keep working untouched.
3. **Same posting.** The approver's final step calls the same standard function modules with the same field mapping (A §6, D.3). The result in SAP (`MAST`, `STKO`, `STPO`, `STAS`, `STZU`, long texts) must be identical to what the Web Dynpro would post.
4. **The real user acts.** Workflow completion and the "raised by" fields use `SY-UNAME`. The service must run as the signed-in user (identity channel, 3.5), never as a technical user.
5. **Nothing in the Web Dynpro is changed.** No Web Dynpro object, no `/INOWITS/*` object, no existing table or function module is modified. Everything new is a `Z` object (additive). The only shared things are *calls* (to `CL_WF`, `M_TRANSID_GENERATE`, `P_ALERT`, the CAD function modules).
6. **SAP decides, the browser only shows.** Validation, authorisation, routing and posting live in ABAP. The hub route and the Next.js screens contain no business rule (same rule as the Material app).
7. **DEV first.** MDM work goes to DEV only; PRD only when the owner asks (see 3.9, phase 5).

## 3.2 Target architecture

```
 Browser (Next.js static export, mm-mdm: app/master/bom ...)
        │  Bearer hub token
        ▼
 Hub backend  backend/mmBom.js  (mounted at /api/me/mm-mdm-bom, same nginx rule as /api/me)
   - grant check "BOM Master" in Manage Access, sends hub user e-mail + key (identity channel)
   - maps screen model <-> OData; no business rule
        │  Azure SAP gateway proxy  /api/<system>/ZMM_BOM_SRV/...
        ▼
 SAP Gateway service ZMM_BOM_SRV  (SEGW project; generic DPC_EXT like ZMM_MDM_SRV)
        │
        ▼
 ABAP classes ZCL_MM_BOM_* (package ZEMAMI / transport as agreed)
        │  calls (unchanged, shared with the Web Dynpro)
        ├─ /INOWITS/CL_WF, /INOWITS/M_TRANSID_GENERATE, /INOWITS/P_ALERT
        ├─ staging tables /INOWITS/MB_*, M_TRANS, TRANS_I, CM_META, M_SELV, BOM_PNT
        └─ CAD_CREATE_/CAD_CHANGE_BOM_WITH_SUB_ITEMS, CSAP_MAT_BOM_*, CS_*, CREATE_TEXT/SAVE_TEXT
```

**Why a separate service `ZMM_BOM_SRV` and not new entity sets in `ZMM_MDM_SRV`:** the live Material service must not be touched while two UIs are in use; a separate service can be activated, tested and switched off on its own (kill switch, 3.9).

**Gateway constraints already known (from the Material app; design for them):**
* The Azure proxy passes only GET, POST and PUT. No `$batch`, no `MERGE`, no `DELETE`. Writes are single `POST`/`PUT` calls or **POST function imports** (set `MM_SAP_WRITE=sequential` style). Removing a row is a function import, never `DELETE`.
* The proxy drops the query string of a POST, the `Slug` header and raw bodies. Send POST function-import parameters as an encoded path (`Name%3F<query>`), files as base64 JSON entities. `$metadata` is blocked at the gateway; read it directly on EDS when generating the model.
* Because writes are not atomic, every action must be idempotent and restartable (see 3.6 "Unit of work").

## 3.3 ABAP object list

All new, all in the package the team uses for the MDM revamp. Names follow the Material app (`ZCL_MM_MDM_*`).

| Object | Kind | Responsibility | Defined by (as-is) |
|---|---|---|---|
| `ZIF_MM_BOM_TYPES` | interface | Types and constants: app IDs `BC/BX/BP/MBX`, status 00..05, levels, table types of the staging structures (`/INOWITS/MB_*_ST`), message structure | A §3, §1 |
| `ZCX_MM_BOM` | exception | Carries the message table; used by every class | — |
| `ZCL_MM_BOM_STAGING` | class | **Shape-compatible** read/write of the 8 staging tables by `TRANSID`: `read( transid )` → header, mast, stko, stpo, stpu, drad, head; `write( … )` with delete-then-insert for `MB_STPO` (key `TRANSID+SL_NO`) and the reviewer shape (`stlnr=POSTP`, `stlkn=POSNR`). Parameterised OpenSQL only (do **not** port the CRUD classes: injection, LIKE-prefix) | A §3, A §8, D.1.1, D.10 #9 |
| `ZCL_MM_BOM_REQUEST_SVC` | class | Request lifecycle: `start( app_id, key )`, `get`, `list( scope = inbox / mine / all, status, text )`, `save_draft`, `delete_draft`, TRANSID via the **existing** `/INOWITS/M_TRANSID_GENERATE`, `M_TRANS` status helpers, `BOM_PNT` plant flags, `CM_META` row, selected views `M_SELV`, lock/work-item check (R4) | C §submit, A §5.15/5.19, D.1.3 |
| `ZCL_MM_BOM_SEARCH` | class | The BOM search of `V_SEARCH` (4 dynamic WHERE strings, 11 branches, enrichment, `CSAP_MAT_BOM_ITEM_SELECT` filter), safe version | B §search |
| `ZCL_MM_BOM_ENTRY` | class | Entry checks: `header_validation` (6 checks), in-process block for change (`M_TRANS` BX 01/02/04), `ZMDM_B1/B2` authority, default plant (PA0105→PA0001), alternative number calculation | A §5.21, B, C §1-2 |
| `ZCL_MM_BOM_READER` | class | Load an existing BOM into staging shape with `CSAP_MAT_BOM_READ` (change, copy to plant, copy from variant/reference) incl. `ST→PC` corrections | A §5.10/5.20, B, C §8 |
| `ZCL_MM_BOM_VALIDATOR` | class | All validations, each as a method that returns messages: `header`, `items` (central `validation`, `validate_stko`, `validate_item_basic`), `emami` (ZEMAMI 521–575), `variant`, `recursion`, `artwork`, `mass_rows`, `change_precheck`, `zbom_add_auth`, `simulate` (via `/INOWITS/BOM_BDC`) | A §5.14, 5.32, 5.37–5.41; E; F §1 |
| `ZCL_MM_BOM_POSTER` | class | Posting: `create` (CAD_CREATE, CS01), `change` (delete-all + CAD_CHANGE, CS02, **with restore on failure**), `plant` (CAD_CREATE for the new plant), `mass_change` (calls `/INOWITS/MDM_MB_MASS_CHG`), long texts, `del_created_bom` cleanup | A §6, D.3–D.6, F §2 |
| `ZCL_MM_BOM_TEXT` | class | Long texts: `CREATE_TEXT`/`SAVE_TEXT` object `BOM`, IDs `MZU`, `MKO`, `MPO`, per item | A §6.4, D.4 |
| `ZCL_MM_BOM_WORKFLOW` | class | Thin wrapper of `/INOWITS/CL_WF` for BOM (start with simulate first, complete, sendback, reject, forward, get_final, read). **Reuse** `ZCL_MM_MDM_WORKFLOW` logic (it already solves "submit completes only the initiator's own step", asynchronous start wait) but keep it separate so the Material app cannot be affected | F §3, A §4, D.1.4 |
| `ZCL_MM_BOM_MAIL` | class | Mails through `/INOWITS/P_ALERT` (template `/INOWITS/P_MDM_B`; `/INOWITS/MDM_MASS` for mass change) with the same keys and receivers (workflow agents, initiator, `/INOWITS/BOM_CFT` list on final approval) | D.1.5, A §5.3/5.30 |
| `ZCL_MM_BOM_VALUEHELP` | class | F4 sources: material, plant, usage, item category, UoM, document type… | E, B |
| `ZCL_MM_BOM_AUTH` | class | Authority checks `ZMDM_B1`, `ZMDM_B2`, `ZBOM_ADD` | F §4 |
| `ZCL_MM_BOM_MASS` | class | Mass change staging, field list (hard-coded list of `V_MASS_CHG_POPUP` 403-438), sub-transactions with a reserved ID range | D.6, F §2 |
| `ZCL_ZMM_BOM_SRV_MPC_EXT` / `ZCL_ZMM_BOM_SRV_DPC_EXT` | class | Gateway classes (3.4); generic like `ZCL_ZMM_MDM_SRV_DPC_EXT`; identity capture; unit of work | existing material DPC_EXT |
| `ZMM_BOM_AUDIT` | **new Z table** | Audit trail of the new UI only: `TRANSID, APP_ID, ACTION, UNAME, TIMESTAMP, RESULT, MSG`. Lets operations tell which UI did what **without touching any shared table** | 3.9 |

## 3.4 OData contract of `ZMM_BOM_SRV`

Entity sets mirror the staging structures so the generic DPC_EXT can read and write them by naming convention (as the Material service does). Property names are the ABAP field names in CamelCase (`Matnr`, `Werks`, `Stlan` …).

| Entity set | Key | Backing | Properties |
|---|---|---|---|
| `RequestSet` | `TransId`, `AppId` | `/INOWITS/M_TRANS` + `CM_META` | `TransId, AppId, Status, StatusText, ObjValue, UserId, StartDate, EndDate, TopWiId, Level, Matnr, Werks, Stlan, Stlal, Extwg, Mtart, Allowed*` (flags: edit, validate, saveDraft, submit, approve, sendBack, reject, forward, deleteDraft — computed by SAP from status, level, user) |
| `HeaderSet` (BOM header) | `TransId`, `Stlty`, `Stlnr`, `Stlal`, `Stkoz` | `/INOWITS/MB_STKO` | all fields of `/INOWITS/MB_STKO_ST` (DATUV, TECHV, AENNR, LKENZ, LOEKZ, VGKZL, ANDAT, ANNAM, AEDAT, AENAM, BMEIN, BMENG, CADKZ, LABOR, LTXSP, STLST, … full list in 1.5) |
| `MaterialLinkSet` | `TransId`, `Matnr`, `Werks`, `Stlan`, `Stlnr`, `Stlal` | `/INOWITS/MB_MAST` | `LOSVN, LOSBS, ANDAT, ANNAM, AEDAT, AENAM, CSLTY, TETYP, EXSTL, LOSME, EXTWG` |
| `ItemSet` | `TransId`, `SlNo` | `/INOWITS/MB_STPO` | all fields of `/INOWITS/MB_STPO_ST` (141 columns on the table; the screen uses the subset in E). Includes the display fields `Maktx`, `Mtart`, `Matkl` computed by SAP |
| `SubItemSet` | `TransId`, `Stlty`, `Stlnr`, `Stlkn`, `Stpoz`, `Uposz` | `/INOWITS/MB_STPU` | sub-item fields (`Upskz`, `Menge`, `Meins`, `Sortf`, `Ausch`, `Potx1`, …) |
| `DocumentSet` | `TransId`, `Dokar`, `Doknr`, `Dokvr`, `Doktl`, `Dokob`, `Obzae`, `Objky` | `/INOWITS/MB_DRAD` | document links |
| `TreeSet` (multi-level) | `TransId`, `HeadId`, `Idnrk`, `Posnr`, `Potx1` | `/INOWITS/MB_HEAD` | tree buffer of multi-level BOM |
| `PlantSet` | `TransId`, `Werks` | `/INOWITS/BOM_PNT` | `Wtext`, `Flag` (change: plants where the BOM is active) |
| `MassRowSet` | `TransId`, `SubTrans`, … | `/INOWITS/MASS_T`, `MB_*` | mass change rows (dynamic fields per D.6) |
| `MessageSet` (complex type) | — | — | `Code, Message, Severity, Target` — SAP messages mapped to screen fields (same type as the Material service) |
| `BomResultSet` | `Matnr`, `Werks`, `Stlan`, `Stlal`, `Stlnr` | search result | search hits (B) |
| `ValueHelpSet` (generic) | `Name`, `Key` | | F4 lists |
| `AttachmentSet`, `CommentSet`, `HistorySet` | | existing attach/comment classes, `TRANS_I` | **reuse the material-side classes** (`ZCL_MM_MDM_ATTACH`, comment tables keyed by transaction id / object); the Web Dynpro uses `/INOWITS/P_UPLOAD_ATTACH` / `P_COMMENTS_OBJ` keyed by the same TRANSID, so both UIs show the same files and comments |

**Function imports (all POST; parameters as an encoded path):**

| Function import | Parameters | Does | As-is reference |
|---|---|---|---|
| `GetSession` | — | user, display name, department, roles, authority flags (`ZMDM_B2`, `ZMDM_B1`, `ZBOM_ADD` per material type), default plant | B §access |
| `Search` | `Matnr, Werks, Stlan, Maktx, Stlal, Idnrk, Bomtext, Extwg, Connector` | BOM search | B §search |
| `CheckEntry` | `Matnr, Werks, Stlan, Mode` (create/change/plant) | `header_validation`, in-process check, authority; returns messages + proposed alternative | A §5.21, C, B |
| `StartRequest` | `AppId, Matnr, Werks, Stlan, Extwg` | creates the working copy in staging (create: empty; change/plant: `CSAP_MAT_BOM_READ` → staging shape) and returns `TransId` | B, C, A §5.10 |
| `SaveDraft` | `TransId` | draft save with status `00` (decision #13) | C |
| `Validate` | `TransId` | all validations + simulation; **stores nothing** | A §5.32–5.41, E, F §1 |
| `Submit` | `TransId` | validation → staging write → `CL_WF=>START` (simulate then real) → complete initiator step → mail | C, A §5.33/5.34, F §3 |
| `Approve` | `TransId, Comment` | reviewer: save edits, `CL_WF=>COMPLETE`; **last level: post, then complete** | D |
| `SendBack`, `Reject`, `Forward` | `TransId, Comment / Agent` | workflow actions + mail | D, F §3 |
| `DeleteDraft` | `TransId` | delete draft staging + `M_TRANS` row (status 00 only) | C |
| `StartMassChange`, `SubmitMassChange`, `ApproveMassChange` | mass parameters | mass change | D.6, F §2 |
| `Resubmit` | `TransId` | after send back (status 04) | A §5.29, C |

## 3.5 Identity and authorisation

Re-use the channel already running for the Material and Product-Hierarchy services: the hub sends the signed-in user's e-mail and a shared key as query options (`zphmail`, `zphkey`); the DPC_EXT `capture_identity` maps the e-mail to **exactly one active SAP user** (USR21 / ADR6 / USR02) and sets `SY-UNAME` **only if the key matches and the caller is the trusted technical user**; `need_identity` blocks every write if the e-mail maps to 0 or more than 1 users. Do not invent a second mechanism. In PRD this needs the same key in the PRD `.env` of the hub and in the class constant / `STVARV` on the target SAP system. This is mandatory because `CL_WF` completes work items with `SY-UNAME` (D.10 #5).

Authorisation is checked in ABAP with the same objects and the same field values as today: `ZMDM_B2` (ACTVT 01 to open the app; ACTVT 01 + `MTART` + `STLAN` to create), `ZMDM_B1` (ACTVT 01 + plant, to open a hit for change / plant assignment), `ZBOM_ADD` (ACTVT 01 only; `MTART` is not passed today, and the check applies only when usage is not `5`). There is no check for mass change or for reviewer/approver actions today; keep it that way for parity and raise it as a security finding rather than silently adding checks that would block users the Web Dynpro lets through (F §4.1). The hub additionally requires a *BOM Master* grant in Manage Access (this is the on/off switch for the parallel run, 3.9).

## 3.6 Method-level specification (what each class method must do)

Each row says *what to build* and *where the exact logic is written down*. Open the cited as-is section and port it step by step; message texts are in the same section and must be **identical**.

| Class → method | Steps (summary) | Port from |
|---|---|---|
| `ENTRY→check_create` | authority `ZMDM_B2` (ACTVT 01, MTART, STLAN) → read descriptions + existence of material, plant, usage → material not deleted, status ≠ `BL`, not bulk → a row exists in `/INOWITS/WF_ROLE` for app `BC` + material type + usage → next alternative = max(MAST, open staging) + 1, blocked by variant BOM (`STZU-VARST='X'`) or `/INOWITS/MDM_KEY` max | C §1–2 |
| `ENTRY→check_change` | `header_validation` (MARC/MARD existence, deletion flag, status `BL`, usage filled, bulk) → latest TRANSID of the BOM key from `MB_MAST` → block if `M_TRANS` has `APP_ID='BX'` and status 01/02/04 → authority `ZMDM_B1` (ACTVT 01 + plant) | B (Change entry steps 1–3), A §5.21 |
| `READER→load` | `CSAP_MAT_BOM_READ` → fill `MB_MAST`, `MB_STKO`, `MB_STPO`, `MB_STPU` with the field mapping and corrections in A §5.10 / C §8; set app `BX`/`BP` | A §5.10, A §5.20 |
| `VALIDATOR→items` | central item validation, then detail-field checks (their errors are shown but **do not block submit**: preserve) | E (all) |
| `VALIDATOR→emami` | ZEMAMI messages 521, 522, 566, 572–575 for `FERT`/`WIP`/`FRT2`, usage 1 only | A §5.14, C §4 |
| `VALIDATOR→simulate` | artwork check for `PKGN` components (tables `SRGBTBREL`/`SOOD`, document `SPEC`) + CS01 dry run through `/INOWITS/BOM_BDC` with `IV_SIMULATE` | A §5.32, F §1 |
| `REQUEST_SVC→submit` | validation → `/INOWITS/M_TRANSID_GENERATE` (R1) → write `MB_MAST`, `MB_HEAD`, `MB_STKO`, `MB_STPO` (STLKN = item number, SL_NO counter), `MB_STPU` (parent ITMID, SITEM = row index), `MB_DRAD`; for change also `BOM_PNT` and `M_SELV`; `CM_META` row | A §5.33/5.34, C §5 |
| `WORKFLOW→submit` | `CL_WF=>START` with app, material type, usage, EXTWG as routing keys (**simulation first**), then complete the initiator step only if the workflow has one (`ev_is_next_lvl`), then mail | F §3, C §6, ZCL_MM_MDM_WORKFLOW |
| `REQUEST_SVC→review_save` | reviewer edit: delete + insert staging in the reviewer shape (`stlnr=POSTP`, `stlkn=POSNR`) | A §5.36, D.2 |
| `POSTER→create` | per head material: header `CAD_BICSK` (`TCODE='CS01'`), items `CAD_BOM_ITEM`, sub-items `CSSUBITEM`; commit; BOM number lookup **by matnr+werks+stlan+stlal**; long texts; complete workflow; mails | A §6.1–6.4, D.3.2 |
| `POSTER→change` | capture current items → `CSAP_MAT_BOM_OPEN` / `CSAP_BOM_ITEM_MAINTAIN` (`fldelete='X'`) / `CSAP_MAT_BOM_CLOSE` → `CAD_CHANGE_BOM_WITH_SUB_ITEMS` (`CS02`); **on failure restore the captured items** (defect #4) → `inactive_plants` (status `02`: `BOM_PNT` FLAG, STLST `02`) | D.3.3, A §5.22 |
| `POSTER→plant` | `CAD_CREATE_BOM_WITH_SUB_ITEMS` (`CS01`) for the target plant, new alternative = highest (live or staging) + 1 | D.5, A §5.25 |
| `POSTER→mass_change` | `/INOWITS/MDM_MB_MASS_CHG` per BOM (`CAD_CHANGE…`, commit per BOM) | D.6, F §2 |
| `WORKFLOW→approve/sendback/reject/forward` | `CL_WF` methods with the signatures in F §3; mails | D.2–D.3, F §3 |
| `MAIL→*` | `/INOWITS/P_ALERT` keys `TRANS_ID, LV_SUBJECT, LV_MSG, STKTX, MATNR, WERKS, STLAN, STLAL, COMMENTS` | D.1.5, A §7 |

**Unit of work (important).** `CL_WF` and the posting commit by themselves several times and there is no rollback anywhere (D.10 #7). Therefore:
* an action that posts or completes a work item runs as the **last** step of its call (as in `ZCL_MM_MDM_WORKFLOW`);
* writes before it are staging only and are re-runnable;
* call `COMMIT` exactly where the Web Dynpro does; do not wrap everything in one LUW expecting a rollback;
* `Validate` must store nothing.

## 3.7 Screens of the new app (Next.js, inside `mm-mdm`)

New routes under `app/master/bom/…` next to the Material screens, same look, same store, same `lib/*Api.ts` pattern. SAP returns what is editable/allowed; the screens recompute nothing.

| Route | Replaces (Web Dynpro) | Backend |
|---|---|---|
| `/master/bom` | Home: *Waiting for me* (SAP inbox), *My requests*, *My drafts* (the `MDM_DB` dashboard with `my_req=BC`) | `GET /requests?scope=inbox|mine` |
| `/master/bom/search` | `V_SEARCH` (search fields, result ALV with Change / Copy to plant / Mass create / Multi-level BOM) | `Search`, `CheckEntry` |
| `/master/bom/new` | `V_MAIN` + `V_INITIATOR` + `MB_CREATE_UI` (key data, header, item grid, sub-items, documents, texts, multi-level) | `StartRequest`, `PUT /…Set`, `Validate`, `SaveDraft`, `Submit` |
| `/master/bom/request?id=` | `V_REVIEWER`, `V_APPROVER`, `V_CHG_*`, `V_DISPLAY`, `V_INITI_RESUB`, `W_PLANT_*` (one page, mode from `allowed`) | `GET/PUT`, `Approve`, `SendBack`, `Reject`, `Forward`, `Resubmit` |
| `/master/bom/change?matnr=…` | change entry | `CheckEntry`, `StartRequest(BX)` |
| `/master/bom/plant?matnr=…` | copy to plant / `V_PLANT_MAIN`, `PLNT_SELECTION` | `StartRequest(BP)` |
| `/master/bom/mass` | `V_KEYDATA_MASS_CHG`, `V_MASS_CHG_POPUP`, `V_MASS_CHG`, `W_BMX_*` | mass imports |

The Web Dynpro screens that were never reachable (Part 1 §6 #23) are **not** built.

## 3.8 Port and fix decisions

Default is **identical observable behaviour**. A fix is allowed only where Part 1 §6 recommends it *and* the owner agrees. Record each decision in the table of Part 1 §6 (column "decision") before coding the method concerned. Anything the Web Dynpro does that produces an inconsistent *shape* in the shared tables (defect #8, #17) **must be copied while both UIs run**, otherwise the Web Dynpro shows wrong data for requests created in the new app.

## 3.9 Go-live plan: running in parallel with the Web Dynpro

**Principle:** the Web Dynpro stays fully available during the whole programme. Users are moved by *who may use the new app* (a Manage Access grant), not by switching anything off. Rollback = remove the grant; no SAP change is needed to go back.

### Phases

| Phase | What | Exit criterion |
|---|---|---|
| 0 Prerequisites | Sign-offs (3.11), workflow configuration rows available on the test system, transport/package agreed, identity key placed, `ZMM_BOM_SRV` registered on the gateway, hub route + grant created | all items of 3.11 closed |
| 1 Build on DEV | ABAP classes, service, hub route, screens in the order of 3.10, ABAP Unit tests per class | unit tests green; Validate/Submit/Approve work on DEV for each of BC, BX, BP, MBX |
| 2 Parity (shadow) | For a fixed set of scenarios, run the **same input** through the Web Dynpro and the new app and compare: (a) staging rows (all 8 tables, field by field), (b) `M_TRANS`/`TRANS_I` rows, (c) the **posted SAP BOM** (`MAST`, `STKO`, `STPO`, `STAS`, `STZU`, long texts via `READ_TEXT`), (d) messages and their texts, (e) mails. Use the "payload-diff" method used for IBD Provision Tracking. Differences are either bugs in the new app or *decisions* (3.8) | zero unexplained differences over the full matrix (3.12) |
| 3 Cross-UI test | Start in one UI, review in the other, approve in the first, send back and resubmit across UIs, for every process | all cross-UI scenarios pass |
| 4 Pilot | Grant the new app to a small group (one plant, one material type). Everybody else stays on the Web Dynpro. Requests flow through the same workflow, inbox and mails. Weekly review of `ZMM_BOM_AUDIT` + support tickets | two weeks without a blocking defect; owners confirm |
| 5 Rollout (DEV → PRD) | Same code to PRD **only when the owner asks**; same key / `.env` steps as the Material app; release through the PRD route (apps-new), after the VAPT gate | PRD parity run repeated on PRD data |
| 6 Optional retirement | After a stable period the owner may withdraw the Web Dynpro tile. Only then may the staging "oddities" be cleaned up (defects #8, #17) | owner decision |

### Coexistence rules (derived from D.10; each must be implemented and tested)

| # | Rule | How |
|---|---|---|
| R1 | **TRANSID safety.** `/INOWITS/M_TRANSID_GENERATE` takes `MAX+1` without lock and inserts unchecked. Call the **same FM** (never re-implement), take a short custom enqueue **around the call** (new lock object on a Z key, honoured by the new app only), then re-read `M_TRANS` to confirm the row is yours; retry once on conflict. The Web Dynpro does not honour the lock, so a residual collision is possible but is a pre-existing risk and is reduced, not created | `ZCL_MM_BOM_REQUEST_SVC→new_transid` |
| R2 | **Mass-change IDs.** Reserve the range `base+1 … base+n` under the same enqueue before `create_data`, so staging rows of another request cannot be deleted | `ZCL_MM_BOM_MASS` |
| R3 | **Same row shape** in staging (reviewer shape, `STLKN` = item number, `SL_NO`, `MB_HEAD`) | `ZCL_MM_BOM_STAGING`, tested by round-trip against rows written by the Web Dynpro |
| R4 | **Work item state before acting.** Before posting or completing, check the work item with `SAP_WAPI_GET_WORKITEM_DETAIL`: it must be READY/STARTED and belong to the user; otherwise answer "already processed". This protects against two users (one per UI) opening the same item | `ZCL_MM_BOM_WORKFLOW` |
| R5 | **Real user** in `CL_WF` (3.5) | identity channel |
| R6 | **Status only through `CL_WF`** (and the one direct `'01'` on resubmit that the Web Dynpro writes) so both UIs list the same state | `ZCL_MM_BOM_WORKFLOW` |
| R7 | **Commit where the Web Dynpro commits**; no single LUW | 3.6 |
| R8 | **Compensation.** Multi-level create: run `del_created_bom` automatically on failure. Change: restore items on failure | `ZCL_MM_BOM_POSTER` |
| R9 | **Identical routing and app IDs** (`BC/BX/BP/MBX`, `gen_type` = MTART, STLAN, EXTWG) so UWL, inbox and agent determination are unchanged | F §3 |
| R10 | **Identical values**: valid-from rules (today−60 days for usage 1 multi-level creation; today otherwise; format DDMMYYYY / DD.MM.YYYY as in D.0), language `EN` for long texts | `ZCL_MM_BOM_POSTER` |
| R11 | **No change to `/INOWITS/*`** and no new field on shared tables. Origin of a request (new app) is visible only in `ZMM_BOM_AUDIT` | audit table |
| R13 | **Simulation first.** `/INOWITS/BOM_BDC` ends with `ROLLBACK WORK`, which also discards uncommitted work of the calling session. Call it as the **first** step of `Validate`/`Submit`, before any staging write or `CL_WF` call (or run it in its own task/RFC context) | `ZCL_MM_BOM_VALIDATOR→simulate` |
| R12 | **Kill switch.** Hub env flag `BOM_NEW_APP=off` makes `/me/mm-mdm-bom` answer 503 and hides the tile; Manage Access grant removal does the same per user | hub route |

### Monitoring during the parallel run
* `ZMM_BOM_AUDIT` rows (action, user, result) and a daily count of requests by status for the new app vs the Web Dynpro (the latter from `M_TRANS` rows whose TRANSID is not in the audit table).
* A daily check that no BOM was posted twice (same material/plant/usage/alternative in `MAST` created by both flows within a request) and that no request sits in status 02 without an open work item.
* A reconciliation query comparing `MB_STKO`/`MB_STPO` of a completed request with the posted `STKO`/`STPO` (Phase 2 comparison, kept as a recurring job).

## 3.10 Build order for the junior developer

Each step ends with a runnable test; do not start the next before the previous passes. Estimates are relative sizes (S ≤ 1 day, M ≈ 2–3 days, L ≈ 1 week).

| # | Step | Size | Test |
|---|---|---|---|
| 1 | Pre-reading: chapters A (§1–§6), C, D.0–D.3, F §3; run the Web Dynpro once as each role on DEV and write down one request per process | M | — |
| 2 | `ZIF_MM_BOM_TYPES`, `ZCX_MM_BOM`, `ZMM_BOM_AUDIT` table (transparent tables must be created as in the ADT recipe, not by saving a table source via ADT) | S | activation |
| 3 | `ZCL_MM_BOM_STAGING` (read/write, shape-compatible) | M | read a request created by the Web Dynpro and write it back unchanged: diff = 0 |
| 4 | `ZCL_MM_BOM_AUTH`, `ZCL_MM_BOM_ENTRY` (create + change checks), `ZCL_MM_BOM_SEARCH` | M | scenarios of B and C §1–2 incl. every message text |
| 5 | `ZCL_MM_BOM_READER` (load for change / plant / copy) | M | loaded staging equals what the Web Dynpro stores for the same BOM |
| 6 | `ZCL_MM_BOM_VALIDATOR` (header, items, emami, variant, recursion, artwork, simulate) | L | one test per message of chapter E / A §7 |
| 7 | `ZCL_MM_BOM_REQUEST_SVC` (TRANSID with R1, draft, submit staging write) | M | rows equal Web Dynpro rows |
| 8 | `ZCL_MM_BOM_WORKFLOW` + `ZCL_MM_BOM_MAIL` (start with simulation, complete, sendback, reject, forward, R4) | L | create a request in the new app, see the work item in the SAP inbox, open it in the Web Dynpro reviewer |
| 9 | `ZCL_MM_BOM_POSTER` create + long texts (`ZCL_MM_BOM_TEXT`) | L | compare posted BOM with one posted by the Web Dynpro for the same input |
| 10 | `POSTER→change` (with restore), `→plant`, multi-level (with compensation) | L | same comparison; forced failure leaves the BOM intact |
| 11 | Mass change (`ZCL_MM_BOM_MASS`, `/INOWITS/MDM_MB_MASS_CHG`) | M | 3-BOM mass change, compare |
| 12 | SEGW project `ZMM_BOM_SRV`, `MPC_EXT`/`DPC_EXT`, identity capture, register on the gateway | M | `$metadata` on EDS; calls through the hub |
| 13 | Hub route `backend/mmBom.js` + client `mmBomSap.js` (copy the pattern of `mmMdm.js`/`mmMdmSap.js`), grant, kill switch | M | route tests |
| 14 | Screens (3.7) | L | e2e like `e2e/material.e2e.cjs` |
| 15 | Parity matrix (3.12) and cross-UI tests | L | phase 2 and 3 exit criteria |

## 3.11 Open items and prerequisites (need an owner)

1. **Defect decisions** (Part 1 §6, every "needs decision").
2. **Workflow configuration on the test system.** On EDS client 900 `WF_KEY`/`WF_DEF`/`WF_ROLE` rows exist for BC, BX, BP and MBX (chapter F §3.8) but the BC approver level for FERT / usage 1 has **no valid agent** (inactive row, and a row that expired 31.07.2025); `F_MAIL`, `WF_R_H`, `WF_LVL`, `/INOWITS/MDM_KEY`, `/INOWITS/FLD_DEF`, `UOM_QTY`, `PLNT_SL` and `PNT_MAT` are empty. Fix or add the routing rows used by the test requests before the parity tests; the rows must be identical to what the Web Dynpro uses on the system you test against.
3. **Target system and gateway.** Which SAP system hosts `ZMM_BOM_SRV` per environment (Material: DEV on NGD, PRD on NWP) and whether `/INOWITS/MB_*` objects exist there at the same level. Registration of the new service on the Azure gateway (Basis).
4. **Identity key** in the hub `.env` and on the SAP system (same step as the Material app).
5. **Mails.** The Web Dynpro sends mails from the controller via `/INOWITS/P_ALERT` (template `/INOWITS/P_MDM_B`). Confirm that the new backend may send these mails in parallel (and who receives them while both UIs run).
6. **Scope of `MBC` (mass BOM creation, `WS90000103`) and Multi-Level BOM launcher (`/INOWITS/MLB_INITIAL`):** buttons of the search list that live outside the component; decide whether they are in release 1.
7. **Number range `/INOWITS/N`** interval on the production system (empty on EDS).
8. **Mass change posting module** `/INOWITS/MDM_MB_MASS_CHG` and class `/INOWITS/MASS_CNG`: read and documented in chapter F; confirm with the business which mass-change field list is wanted (the Web Dynpro list is hard-coded).
9. **Unreachable functions** (Part 1 §6 #23): confirm they stay out of scope.
10. **PRD release path** (apps-new, VAPT gate) — only when the owner asks.

## 3.12 Parity test matrix (minimum)

For each cell run the scenario in **both** UIs with identical input and compare the five artefacts of phase 2.

| Process | Scenarios |
|---|---|
| `BC` create | single-level FERT usage 1 with items L/N, sub-items, document, long texts · WIP · ROH-component with unit conversion · duplicate alternative · variant-BOM material (blocked) · Emami-scheme rules (ZEMAMI 521–575) · multi-level (2 levels) · draft → submit · submit → send back → resubmit · reject · forward · reviewer edits an item · approver posting failure (forced) |
| `BX` change | add item · delete item · change quantity · change header · sub-items on item 1–3 · plant deactivation (`BOM_PNT`) · open change request blocks a second one · posting failure leaves the BOM intact |
| `BP` plant | copy to one plant · copy to several plants · alternative numbering · reviewer edit · reject |
| `MBX` mass change | 3 BOMs, one field · validation failures per row · sub-transaction ID range (R2) |
| Search | each of the 11 branches · `*` wildcard · BOM with no valid item hidden |
| Cross-UI | create in new → review in Web Dynpro → approve in new · create in Web Dynpro → review in new · send back in one, resubmit in the other · two users open the same work item (R4) |
| Security | user without `ZMDM_B2` · without `ZMDM_B1` · without `ZBOM_ADD` · e-mail mapping to 0 and to 2 SAP users |
