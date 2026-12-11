# Mirror tables of Trip Trail transactions in SAP (write-behind copy; Trip Trail's own database stays the working copy).
# One source for: the table definitions (gen_tables.py -> classrun that creates them) and the backend field names (backend/tmsMirror.js uses the same names, lower case).
# field: (name, type, length, decimals, key)   type: C char, N numc, P dec, STRG string
C, N, P, STRG = 'CHAR', 'NUMC', 'DEC', 'STRG'
COMMON = [('payload', STRG, 0, 0, False), ('chg_ts', P, 15, 0, False), ('chg_by', C, 80, 0, False)]
TABLES = {
 'ZTMS_INDENT': ('Trip Trail indent (mirror)', [
  ('indent_id', C, 20, 0, True), ('unit_id', C, 4, 0, False), ('lane_id', C, 40, 0, False), ('from_loc', C, 20, 0, False), ('to_loc', C, 20, 0, False), ('vehicle_type', C, 20, 0, False),
  ('ship_type', C, 2, 0, False), ('material', C, 40, 0, False), ('cases', P, 13, 0, False), ('vehicles', P, 5, 0, False), ('qty', P, 15, 3, False), ('required_at', C, 25, 0, False),
  ('status', C, 20, 0, False), ('customer_id', C, 20, 0, False), ('created_by', C, 80, 0, False), ('created_at', C, 25, 0, False), ('escalated', C, 1, 0, False), ('cancel_reason', C, 200, 0, False)] + COMMON),
 'ZTMS_INDENT_IT': ('Trip Trail indent item per transporter (mirror)', [
  ('indent_id', C, 20, 0, True), ('item_no', N, 5, 0, True), ('carrier_code', C, 10, 0, False), ('carrier_name', C, 60, 0, False), ('cases', P, 13, 0, False), ('vehicles', P, 5, 0, False),
  ('qty', P, 15, 3, False), ('rate', P, 15, 2, False), ('per', C, 3, 0, False), ('currency', C, 5, 0, False), ('required_at', C, 25, 0, False), ('status', C, 15, 0, False),
  ('expires_at', C, 25, 0, False), ('submitted_at', C, 25, 0, False), ('reject_reason', C, 200, 0, False), ('order_id', C, 20, 0, False), ('replaced_by', N, 5, 0, False),
  ('mail_sent', C, 1, 0, False), ('mail_to', C, 120, 0, False)] + COMMON),
 'ZTMS_INDENT_UN': ('Trip Trail indent item vehicle and driver (mirror)', [
  ('indent_id', C, 20, 0, True), ('item_no', N, 5, 0, True), ('unit_no', N, 3, 0, True), ('driver', C, 60, 0, False), ('phone', C, 20, 0, False), ('vehicle_no', C, 15, 0, False),
  ('chg_ts', P, 15, 0, False), ('chg_by', C, 80, 0, False)]),
 'ZTMS_ORDER': ('Trip Trail order (mirror)', [
  ('order_id', C, 20, 0, True), ('oin', C, 30, 0, False), ('unit_id', C, 4, 0, False), ('customer_id', C, 20, 0, False), ('ord_mode', C, 4, 0, False), ('vehicle_type', C, 20, 0, False),
  ('vehicles', P, 5, 0, False), ('qty', P, 15, 3, False), ('status', C, 20, 0, False), ('po', C, 20, 0, False), ('so', C, 20, 0, False), ('material', C, 40, 0, False),
  ('created_at', C, 25, 0, False), ('created_by', C, 80, 0, False)] + COMMON),
 'ZTMS_SHIPMENT': ('Trip Trail shipment / trip (mirror)', [
  ('sin', C, 30, 0, True), ('order_id', C, 20, 0, False), ('indent_id', C, 20, 0, False), ('item_no', N, 5, 0, False), ('carrier_code', C, 10, 0, False), ('vehicle_no', C, 15, 0, False),
  ('driver', C, 60, 0, False), ('phone', C, 20, 0, False), ('status', C, 20, 0, False), ('from_loc', C, 20, 0, False), ('to_loc', C, 20, 0, False), ('eta', C, 25, 0, False),
  ('lr_no', C, 20, 0, False), ('unit_id', C, 4, 0, False)] + COMMON),
 'ZTMS_FRT_INV': ('Trip Trail freight invoice (mirror)', [
  ('inv_id', C, 20, 0, True), ('sin', C, 30, 0, False), ('carrier_code', C, 10, 0, False), ('invoice_no', C, 30, 0, False), ('amount', P, 15, 2, False), ('status', C, 25, 0, False),
  ('sap_doc', C, 10, 0, False), ('created_at', C, 25, 0, False)] + COMMON),
 'ZTMS_ACTLOG': ('Trip Trail action log: who did what (mirror)', [
  ('ref_id', C, 30, 0, True), ('entry_id', C, 12, 0, True), ('ref_type', C, 10, 0, False), ('logged_at', C, 25, 0, False), ('by_email', C, 80, 0, False), ('by_name', C, 60, 0, False),
  ('cmd_type', C, 30, 0, False), ('action_text', C, 255, 0, False)] + COMMON),
 'ZTMS_TXN': ('Trip Trail other transactions (mirror)', [('entity', C, 20, 0, True), ('ekey', C, 60, 0, True)] + COMMON),
}
