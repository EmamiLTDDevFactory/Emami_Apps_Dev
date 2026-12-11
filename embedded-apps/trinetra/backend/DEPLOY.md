# Deploying the Trinetra backend on 172.17.2.21

Same model as Timesheet / Audit CAPA: a PM2 process behind nginx, exposed through
`audit-capa-api.emamiapps.in`. Needs write access to the server.

1. Copy this `backend/` folder to the server (e.g. `/opt/trinetra/backend`) and run `npm install`.
2. Create `.env` in that folder:
   ```
   GROQ_API_KEY=<key>
   FRONTEND_URL=https://www.emamiapps.in
   BACKEND_PORT=<free port, e.g. 4102>   # 4101 is Timesheet
   ```
3. Start it from inside `backend/` (the brand registry and `data/` paths are relative to cwd):
   ```
   cd /opt/trinetra/backend
   pm2 start "npx tsx server.ts" --name trinetra-api
   pm2 save
   ```
4. nginx — add next to the existing `/api/timesheet/` block (trailing slashes strip the prefix):
   ```
   location /api/trinetra/ {
       proxy_pass http://127.0.0.1:<port>/;
       proxy_set_header Host $host;
       proxy_read_timeout 300s;   # a tile run calls the LLM several times
   }
   ```
   Reload nginx.
5. Check: `https://audit-capa-api.emamiapps.in/api/trinetra/api/health` returns `{"status":"OK",...}`.

The frontend calls this URL by default (see `lib/apiBase.ts`); no Amplify env var is needed.
