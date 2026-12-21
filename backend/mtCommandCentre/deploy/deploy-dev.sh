#!/usr/bin/env bash
# Deploy MT Command Centre to the DEV hub backend only (PM2 emami-hub-backend-dev). Never production.
# Expects the router uploaded to ~/mtcc-upload/mtCommandCentre. Backs up first; mounts the router in server.js
# idempotently (after the publicity-expenses block); syntax-checks; restarts only the dev process; verifies 401.
set -euo pipefail
APP=/home/emamiadmin/apps/emami-apps-hub-backend-dev
SRC=$HOME/mtcc-upload/mtCommandCentre
TS=$(date +%Y%m%d-%H%M%S)
[ -d "$APP" ] || { echo "no dev app dir"; exit 1; }
[ -f "$SRC/index.js" ] || { echo "upload missing"; exit 1; }
cp -p "$APP/server.js" "$APP/server.js.bak-preMTCC-$TS"
[ -d "$APP/mtCommandCentre" ] && cp -rp "$APP/mtCommandCentre" "$APP/mtCommandCentre.bak-$TS"
rm -rf "$APP/mtCommandCentre.new" && cp -r "$SRC" "$APP/mtCommandCentre.new"
rm -rf "$APP/mtCommandCentre.new/tests"
rm -rf "$APP/mtCommandCentre" && mv "$APP/mtCommandCentre.new" "$APP/mtCommandCentre"
if ! grep -q "/me/mt-command-centre" "$APP/server.js"; then
  node - "$APP/server.js" <<'JS'
const fs = require('fs'); const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8');
const block = `// MT Command Centre (Modern Trade B2B order-to-cash on SAP). If it ever failed to load, only its routes answer 503.
try {
    apiRouter.use('/me/mt-command-centre', require('./mtCommandCentre'));
} catch (err) {
    console.error('[mt-command-centre] failed to load:', err.message);
    apiRouter.use('/me/mt-command-centre', (req, res) => res.status(503).json({ success: false, error: 'MT Command Centre is temporarily unavailable.' }));
}
`;
const anchor = s.indexOf("require('./publicityExpenses')");
if (anchor < 0) { console.error('anchor not found'); process.exit(2); }
const end = s.indexOf('\n}\n', anchor);   // end of the publicity-expenses try/catch
if (end < 0) { console.error('block end not found'); process.exit(2); }
s = s.slice(0, end + 3) + block + s.slice(end + 3);
fs.writeFileSync(f, s);
console.log('mounted');
JS
fi
node --check "$APP/server.js"
for f in "$APP"/mtCommandCentre/*.js; do node --check "$f"; done
(cd "$APP" && node -e "require('./mtCommandCentre'); console.log('router loads')")
pm2 restart emami-hub-backend-dev --update-env >/dev/null
sleep 6
pm2 describe emami-hub-backend-dev | grep -E "status|restarts" | head -3
code=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:4001/api/me/mt-command-centre/me)
echo "GET /api/me/mt-command-centre/me (no token) -> $code (expect 401)"
code2=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:4001/api/health || true)
echo "GET /api/health -> $code2"
[ "$code" = "401" ] || { echo "VERIFY FAILED"; exit 3; }
echo "DEPLOYED $TS"
