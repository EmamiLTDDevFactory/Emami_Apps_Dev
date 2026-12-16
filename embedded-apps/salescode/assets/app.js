// Salescode Data Centre page script. Moved out of index.html unchanged (VAPT V5, Dec 2026) so
// the page can run under a strict CSP script-src 'self' (no 'unsafe-inline'). Loaded as a
// classic script at the end of <body>, right after DOMPurify, exactly where the inline block was.
  // Same hub login as every sibling embedded app (see e.g. payment-tracking/src/lib/hubEmailLogin.ts
  // and journal-anomaly-agent's HubGate.tsx): no login screen of its own. Served same-origin under
  // /apps/salescode/, so it reads the keys the hub's AuthContext writes on login — and it's the
  // session token, not just the email, that counts, since the token is what the hub clears on
  // logout (an email alone can be a stale leftover). No session → straight back to the hub.
  const HUB_EMAIL_STORAGE_KEY = 'emami_apps_user_email';
  const HUB_TOKEN_STORAGE_KEY = 'emami_apps_session_token';
  const HUB_LOGIN_METHOD_KEY = 'emami_apps_login_method';
  // Hub identity API, split dev/prod off the hostname like the other apps' accessApiBase().
  const ACCESS_API_BASE = `https://audit-capa-api.emamiapps.in${window.location.hostname.includes('dev') ? '/dev-api' : ''}/api`;
  // Hub SSO logout (dev-tracker/src/shared/constants.js HUB_AUTH_API_BASE).
  const HUB_AUTH_API_BASE = 'https://in65bjvxjd.execute-api.ap-south-1.amazonaws.com/api';
  const APP_ID = 'salescode';

  // Lucide icon bodies (24x24, stroke), inlined so the page stays dependency-free.
  const ICONS = {
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
    fileText: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    barcode: '<path d="M4 5v14"/><path d="M8 5v14"/><path d="M11 5v14"/><path d="M15 5v14"/><path d="M17 5v14"/><path d="M20 5v14"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4"/><path d="m15.4 6.5-6.8 4"/>',
    bars: '<path d="M3 3v18h18"/><path d="M7 16v-4"/><path d="M11 16V9"/><path d="M15 16v-6"/><path d="M19 16V6"/>',
    trend: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
    tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r="1" fill="currentColor"/>',
    card: '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/><path d="M6 15h4"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    undo: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
    redo: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    upload: '<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M12 12v9"/><path d="m16 16-4-4-4 4"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    logOut: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/>',
    sort: '<path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/>',
    columns: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="M15 3v18"/>',
    rows: '<rect width="18" height="7" x="3" y="3" rx="1.5"/><rect width="18" height="7" x="3" y="14" rx="1.5"/>',
    rowsCompact: '<path d="M3 5h18"/><path d="M3 10h18"/><path d="M3 15h18"/><path d="M3 20h18"/>',
    chevronsLeft: '<path d="m11 17-5-5 5-5"/><path d="m18 17-5-5 5-5"/>',
    chevronsRight: '<path d="m6 17 5-5-5-5"/><path d="m13 17 5-5-5-5"/>',
    braces: '<path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1"/><path d="M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  };
  function icon(name, size = 20) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
  }

  const HUES = {
    blue: 'oklch(55% 0.17 255)', green: 'oklch(56% 0.14 150)', purple: 'oklch(52% 0.2 300)',
    orange: 'oklch(64% 0.17 50)', teal: 'oklch(58% 0.11 185)', pink: 'oklch(58% 0.2 350)',
    red: 'oklch(58% 0.21 20)', amber: 'oklch(70% 0.15 75)',
  };

  // Each row's own accent, the same per-item colour coding Dev Tracker's sidebar uses; `section`
  // starts a labelled group above that row.
  const NAV = [
    { id: 'home', label: 'Home', icon: 'home', color: '#4F3FD6' },
    { id: 'master', label: 'Master Data', icon: 'database', color: '#2563EB', section: 'Salescode Data' },
    { id: 'transactional', label: 'Transactional Data', icon: 'fileText', color: '#0D9488' },
  ];

  // Every master tile opens the shared dataset view (DATASETS below) for its SAP API type; so do
  // the transactional tiles (TRANSACTIONAL).
  const MASTER = [
    { title: 'Product Master', desc: 'View product master data', icon: 'box', hue: 'blue', view: 'product', api: 'PRD' },
    { title: 'Distributor Master', desc: 'View distributor master data', icon: 'users', hue: 'green', view: 'distributor', api: 'DIS' },
    { title: 'Tax Master', desc: 'View tax master data', icon: 'fileText', hue: 'purple', view: 'tax', api: 'TAX' },
    { title: 'Batch Master', desc: 'View batch master data', icon: 'barcode', hue: 'orange', view: 'batch', api: 'BCH' },
    { title: 'MT Channel Master', desc: 'View MT channel master data', icon: 'share', hue: 'teal', view: 'mt-channel', api: 'MTC' },
    { title: 'NSV Master', desc: 'View NSV master data', icon: 'bars', hue: 'pink', view: 'nsv', api: 'NSV' },
    { title: 'NSV Actual Master', desc: 'View NSV actual master data', icon: 'trend', hue: 'purple', view: 'nsv-actual', api: 'ACT' },
    { title: 'Pricing Master', desc: 'View pricing master data', icon: 'tag', hue: 'blue', view: 'pricing', api: 'PRC' },
    { title: 'Distributor Credit Master', desc: 'View distributor credit master data', icon: 'card', hue: 'green', view: 'credit', api: 'DCR' },
  ];

  // Transactional tiles open the same dataset view. `fetch` = SAP pulls the data from Salescode
  // (lines in the log's Response); the rest are SAP pushes (lines in its Request, as for masters).
  // E-Claim Push and QPS Push have no SAP API type yet, so they stay "coming soon".
  const TRANSACTIONAL = [
    { title: 'Primary Fetch', desc: 'View primary fetch data', icon: 'download', hue: 'blue', view: 'primary-fetch', api: 'PIF', fetch: true },
    { title: 'Primary Returns', desc: 'View primary returns data', icon: 'redo', hue: 'orange', view: 'primary-returns', api: 'PIR', fetch: true },
    { title: 'Sale Order Push', desc: 'View sale order push data', icon: 'cart', hue: 'teal', view: 'sale-order-push', api: 'SOP' },
    { title: 'Return Order Push', desc: 'View return order push data', icon: 'undo', hue: 'red', view: 'return-order-push', api: 'RTP' },
    { title: 'E-Claim Fetch', desc: 'View e-claim fetch data', icon: 'fileText', hue: 'purple', view: 'eclaim-fetch', api: 'ECL', fetch: true },
    { title: 'E-Claim Push', desc: 'View e-claim push data', icon: 'send', hue: 'teal' },
    { title: 'QPS Fetch', desc: 'View QPS fetch data', icon: 'search', hue: 'amber', view: 'qps-fetch', api: 'QPS', fetch: true },
    { title: 'QPS Push', desc: 'View QPS push data', icon: 'upload', hue: 'blue' },
  ];

  const $ = (id) => document.getElementById(id);
  // Every HTML string this page renders goes through DOMPurify (assets/vendor/purify.min.js) before it
  // reaches the DOM, on top of esc()/text() on every SAP value, and is inserted as DOM nodes.
  // Table sections are parsed inside a <table> so their <tr>/<th>/<td> survive parsing.
  function setHtml(el, html) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'thead' || tag === 'tbody' || tag === 'tfoot') {
      const frag = DOMPurify.sanitize('<table><' + tag + '>' + String(html ?? '') + '</' + tag + '></table>', { RETURN_DOM_FRAGMENT: true });
      const section = frag.querySelector(tag);
      el.replaceChildren(...(section ? section.childNodes : []));
    } else {
      el.replaceChildren(DOMPurify.sanitize(String(html ?? ''), { RETURN_DOM_FRAGMENT: true }));
    }
  }
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---- hub session ----
  function getCurrentUserEmail() {
    try {
      return localStorage.getItem(HUB_EMAIL_STORAGE_KEY) || null;
    } catch {
      return null;
    }
  }
  function hasHubSession() {
    try {
      return Boolean(localStorage.getItem(HUB_TOKEN_STORAGE_KEY) && getCurrentUserEmail());
    } catch {
      return false;
    }
  }
  // Same sign-out as Dev Tracker's clearHubSessionAndRedirect (AccountBar.jsx): clear the hub's
  // keys, then SSO users go through the hub's SAML logout, everyone else back to the hub.
  function signOut() {
    let method = null;
    const email = getCurrentUserEmail();
    try {
      method = localStorage.getItem(HUB_LOGIN_METHOD_KEY);
      ['emami_apps_is_logged_in', HUB_EMAIL_STORAGE_KEY, HUB_TOKEN_STORAGE_KEY, HUB_LOGIN_METHOD_KEY].forEach((k) => localStorage.removeItem(k));
    } catch {
      /* ignore */
    }
    window.location.href = method === 'sso'
      ? `${HUB_AUTH_API_BASE}/hub-auth/saml/logout?email=${encodeURIComponent(email || '')}`
      : '/';
  }

  // The hub only stores the email, so the display name is derived from it
  // (abhishek.tripathi@… → "Abhishek Tripathi") until the profile lookup below answers.
  function nameParts(email) {
    return email.split('@')[0].split(/[._-]+/).filter(Boolean);
  }
  function displayName(email) {
    return nameParts(email).map((p) => p[0].toUpperCase() + p.slice(1).toLowerCase()).join(' ') || email;
  }
  function initialsOf(words) {
    return ((words[0]?.[0] || '') + (words[1]?.[0] || '')).toUpperCase() || '?';
  }
  // Real name (GET /me) and this app's role from Manage Access (GET /access/me) — the same two
  // lookups Dev Tracker's useDevTrackerSession makes. Either failing just leaves the fallback.
  async function getJson(url) {
    try {
      const res = await fetch(url);
      return res.ok ? await res.json() : null;
    } catch {
      return null;
    }
  }
  function loadIdentity(email) {
    const q = `?email=${encodeURIComponent(email)}`;
    getJson(`${ACCESS_API_BASE}/me${q}`).then((data) => {
      const name = data?.success ? data.profile?.name?.trim() : '';
      if (!name) return;
      $('userName').textContent = name;
      $('userInitials').textContent = initialsOf(name.split(/\s+/));
    });
    getJson(`${ACCESS_API_BASE}/access/me${q}`).then((data) => {
      const role = data?.success ? (data.apps || []).find((a) => a.appId === APP_ID)?.role : null;
      if (role) $('userRole').textContent = role;
    });
  }

  let toastTimer;
  function toast(message) {
    const el = $('toast');
    el.textContent = message;
    el.classList.add('is-open');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-open'), 2600);
  }

  // ---- rendering ----
  function renderNav(activeId) {
    setHtml($('nav'), NAV.map((n) => `
      ${n.section ? `<div class="sidebar-section">${n.section}</div>` : ''}
      <button type="button" class="sidebar-link${n.id === activeId ? ' is-active' : ''}" data-nav="${n.id}" style="--item:${n.color}"${n.id === activeId ? ' aria-current="page"' : ''}>
        <span class="sidebar-link-chip">${icon(n.icon, 15)}</span><span>${n.label}</span>
      </button>`).join(''));
    $('mobilePage').textContent = NAV.find((n) => n.id === activeId)?.label || '';
  }

  function renderGrid(el, items, query) {
    const q = query.trim().toLowerCase();
    const shown = items.filter((d) => !q || d.title.toLowerCase().includes(q) || d.desc.toLowerCase().includes(q));
    setHtml(el, shown.length
      ? shown.map((d, i) => `
          <button type="button" class="card" style="--hue:${HUES[d.hue]}; --i:${i}" data-title="${esc(d.title)}"${d.view ? ` data-view="${d.view}"` : ''}>
            <span class="card-icon">${icon(d.icon, 18)}</span>
            <span class="card-text">
              <span class="card-title">${esc(d.title)}</span>
              <span class="card-desc">${esc(d.desc)}</span>
            </span>
            <span class="card-corner">${icon('arrowRight', 11)}</span>
          </button>`).join('')
      : '<div class="empty">No datasets match your search.</div>');
    return shown.length;
  }

  function render(query = '') {
    const m = renderGrid($('masterGrid'), MASTER, query);
    const t = renderGrid($('transGrid'), TRANSACTIONAL, query);
    const label = (n, total) => (query.trim() ? `${n} of ${total}` : `${total} datasets`);
    $('masterCount').textContent = label(m, MASTER.length);
    $('transCount').textContent = label(t, TRANSACTIONAL.length);
  }

  function tickClock() {
    const now = new Date();
    const date = now.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
    const [weekday, ...rest] = date.split(' ');
    $('clockDate').textContent = `${weekday.replace(',', '')}, ${rest.join(' ')}`;
    $('clockTime').textContent = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }

  // ---- drawer (phones / tablets) ----
  function openDrawer() { document.body.classList.add('nav-open'); $('menuBtn').setAttribute('aria-expanded', 'true'); }
  function closeDrawer() { document.body.classList.remove('nav-open'); $('menuBtn').setAttribute('aria-expanded', 'false'); }

  // ---- user menu ----
  function setUserMenu(open) {
    $('userMenu').hidden = !open;
    $('userBtn').setAttribute('aria-expanded', String(open));
  }

  // Each sidebar entry is its own view, kept in the URL hash (#master / #transactional; none for
  // Home) so Back/Forward and a refresh land on the same panel. Every master tile opens the shared
  // dataset view under its own hash (#pricing, #batch, …); the Master Data entry stays highlighted.
  // Transactional tiles likewise (#qps-fetch, …), under Transactional Data.
  const DATASET_VIEWS = Object.fromEntries([
    ...MASTER.map((m) => [m.view, { parent: 'master', label: m.title, api: m.api }]),
    ...TRANSACTIONAL.filter((t) => t.view).map((t) => [t.view, { parent: 'transactional', label: t.title, api: t.api, fetch: Boolean(t.fetch) }]),
  ]);
  function viewFromHash() {
    const id = window.location.hash.slice(1);
    return NAV.some((n) => n.id === id) || DATASET_VIEWS[id] ? id : 'home';
  }
  function setView(id) {
    document.body.dataset.view = DATASET_VIEWS[id] ? 'dataset' : id;
    renderNav(DATASET_VIEWS[id]?.parent || id);
    if (DATASET_VIEWS[id]) { $('mobilePage').textContent = DATASET_VIEWS[id].label; openDataset(id); }
    window.scrollTo(0, 0);
  }
  function goTo(id) {
    closeDrawer();
    if (id === viewFromHash()) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (id === 'home') history.pushState(null, '', window.location.pathname + window.location.search);
    else window.location.hash = id;
    setView(id); // pushState doesn't fire hashchange; for a hash change this just repeats it harmlessly
  }

  // ---- Master datasets ----
  // Rows come from the SAP OData entity set SClogSet (ZSALESCODE_ODATA_SRV_SRV, entity type SClog,
  // key ApiTyp + Erdat + Ertim): SAP's log of each batch it pushed to Salescode. Every master tile
  // has its own API type (MASTER[].api — PRC pricing, BCH batch, TAX tax, …); each log row's
  // Request is the JSON SAP sent, { <msgType>Req: { type, records: [...] } }, and its records are
  // the lines shown here (see recordsFromLog). Read straight from the browser through the shared
  // Azure NGD proxy — the same direct-to-SAP pattern Non-CTC Expense uses
  // (embedded-apps/non-ctc-expense/src/config/api.ts): no backend of our own to deploy, and the
  // proxy signs in to SAP itself and allows emamiapps.in origins (CORS). Access is gated here on
  // the viewer's Salescode grant in Manage Access (see requireSalescodeAccess).
  // backend/salescode.js keeps an older server route (GET /salescode/invoices, Pricing_dataSet)
  // for a later move to server-side enforcement; nothing calls it today.
  //
  // Only the landscape segment changes between environments — same host, same service name:
  //   Development (NGD) — ACTIVE, where ZSALESCODE_ODATA_SRV_SRV is registered today.
  //   Quality (NGQ):    …/api/NGQ/ZSALESCODE_ODATA_SRV_SRV
  //   Production (NWP): …/api/NWP/ZSALESCODE_ODATA_SRV_SRV — needs the service transported and
  //                     activated in /IWFND/MAINT_SERVICE there first.
  const SAP_BASE_URL = 'https://emdcindpwebapp1-bag2gfhjd9d4gkh6.centralindia-01.azurewebsites.net/api/NGD/ZSALESCODE_ODATA_SRV_SRV';
  const MAX_RANGE_DAYS = 93; // SClogSet can't page, so one fetch is capped
  const PREFS_KEY = 'salescode_grid_prefs'; // hidden columns (per master), page size, density, format — per browser
  const OLD_PREFS_KEY = 'salescode_pricing_prefs'; // before every master had a view; hidden = Pricing's

  // OData v2 JSON: Edm.DateTime arrives as "/Date(ms)/" (SAP dates are UTC midnight), Edm.Time as
  // "PT13H45M10S", Edm.Decimal as a string. SAP also zero-pads numeric keys (ALPHA conversion).
  function odataDate(v) { const m = /\/Date\((-?\d+)/.exec(String(v || '')); return m ? new Date(Number(m[1])) : null; }
  function fmtDay(d, opts = { day: '2-digit', month: 'short', year: 'numeric' }) { return d ? d.toLocaleDateString('en-GB', { ...opts, timeZone: 'UTC' }) : '—'; }
  const fmtDate = (v) => fmtDay(odataDate(v));
  function isoDate(v) { const d = odataDate(v); return d ? d.toISOString().slice(0, 10) : ''; }
  function fmtTime(v) {
    const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(String(v || ''));
    return m && v ? `${String(m[1] || 0).padStart(2, '0')}:${String(m[2] || 0).padStart(2, '0')}:${String(m[3] || 0).padStart(2, '0')}` : '';
  }
  const moneyFmt = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const qtyFmt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 3 });
  const num = (v) => { const n = Number(v); return v === '' || v == null || !Number.isFinite(n) ? null : n; };
  const unpad = (v) => String(v ?? '').replace(/^0+(?=\d)/, '');
  const blank = (v) => v == null || String(v).trim() === '' || /^0+$/.test(String(v).trim());
  const text = (v) => (v == null || String(v).trim() === '' ? '—' : esc(String(v)));
  const isFree = (r) => !blank(r.FreeLineItemNo) || !blank(r.MainMaterial);
  function gstType(r) { return (num(r.IgstPct) || 0) > 0 ? 'IGST (inter-state)' : 'CGST + SGST (intra-state)'; }

  // One SClog row → its record lines. Payloads use camelCase names, plain YYYY-MM-DD / HH:MM:SS
  // strings and space-padded values; keys are capitalised (invoiceNumber → InvoiceNumber, the
  // Pricing_data style the column configs use), values trimmed, dates and times turned into the
  // OData shapes the grid renders ("/Date(ms)/", "PT..H..M..S"; SAP's empty 0000-00-00 → blank),
  // and each line is tagged with the push it came in. Only records are kept — the payload's
  // accessToken is dropped.
  // Fetch logs (PIF, PIR, ECL, QPS — SAP pulling from Salescode) are the other way round: the
  // Request is only the query (startTime/endTime window) and the lines are the Response's
  // { <msgType>: { data: [...] } }. A data entry with header + items[] (+ conditions[], paired by
  // position) is a document, flattened to one line per item carrying its header's fields.
  const PUSH_STATUS = { S: 'Success', E: 'Error', W: 'Warning', I: 'Info', A: 'Aborted' };
  const payloadBody = (json) => Object.values(json || {}).find((v) => v && typeof v === 'object' && !Array.isArray(v)) || {};
  function fetchLines(doc) {
    if (!Array.isArray(doc?.items)) return [{ fields: doc, raw: doc }];
    return doc.items.map((item, i) => {
      const { itmNumber, ...cond } = doc.conditions?.[i] || {};
      return { fields: { ...(doc.header || {}), ...cond, ...item }, raw: { header: doc.header, item, condition: doc.conditions?.[i] } };
    });
  }
  const logWhen = (s) => (typeof s === 'string' && s ? s.replace('T', ' ').slice(0, 16) : '');
  function recordsFromLog(log) {
    let req = null; let resp = null;
    try { req = JSON.parse(log.Request); } catch { /* unreadable payload: no lines */ }
    try { resp = JSON.parse(log.Response); } catch { /* optional */ }
    const reqBody = payloadBody(req);
    const respBody = payloadBody(resp);
    const fetched = !Array.isArray(reqBody.records) && Array.isArray(respBody.data);
    const lines = fetched ? respBody.data.flatMap(fetchLines) : (reqBody.records || []).map((rec) => ({ fields: rec, raw: rec }));
    const shape = (v, k) => {
      if (typeof v !== 'string') return v;
      const s = v.trim();
      if (s === '0000-00-00' || s === 'null') return '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `/Date(${Date.parse(`${s}T00:00:00Z`)})/`;
      // SAP-style YYYYMMDD (e.g. PIR's purchDate) — only on *Date fields, so 8-digit codes stay codes.
      const d8 = /Date$/.test(k) && /^(\d{4})(\d{2})(\d{2})$/.exec(s);
      if (d8 && !Number.isNaN(Date.parse(`${d8[1]}-${d8[2]}-${d8[3]}T00:00:00Z`))) return `/Date(${Date.parse(`${d8[1]}-${d8[2]}-${d8[3]}T00:00:00Z`)})/`;
      const t = /^(\d{2}):(\d{2}):(\d{2})$/.exec(s);
      return t ? `PT${t[1]}H${t[2]}M${t[3]}S` : s;
    };
    const cap = (k) => k[0].toUpperCase() + k.slice(1);
    return lines.map(({ fields, raw }) => {
      const row = {};
      Object.entries(fields || {}).forEach(([k, v]) => { if (k !== 'controller' && k && (v === null || typeof v !== 'object')) row[cap(k)] = shape(v, k); });
      row.SentOn = log.Erdat;
      row.SentAt = log.Ertim;
      row.PushStatus = PUSH_STATUS[log.MsgTyp] || log.MsgTyp || '';
      row.PushMessage = log.Message || '';
      if (fetched) {
        row.WindowFrom = logWhen(reqBody.startTime);
        row.WindowTo = logWhen(reqBody.endTime);
      } else {
        row.BatchId = respBody.batchId || '';
      }
      // The record line untouched, for the JSON view. Non-enumerable so search, CSV and the
      // column inference below never see it.
      Object.defineProperty(row, 'raw', { value: raw });
      return row;
    });
  }

  // Per-master config: column groups (the band above the headers), columns keyed by the
  // capitalised payload field, filters and search fields. `core` = kept by "Key columns"; all show
  // by default; `pinned` sticks to the left. Payload fields a config doesn't list are still shown,
  // after its columns, with inferred labels and types — and a master with no columns configured
  // (Product, Distributor: no pushes logged yet to model them on) is built that way entirely.
  // Every master also gets the Salescode push columns (PUSH_COLS) and a push-status filter.
  const PUSH_GROUP = { push: { label: 'Salescode push', color: '#0891B2' } };
  const PUSH_COLS = [
    { key: 'SentOn', label: 'Sent on', type: 'date', group: 'push', core: true },
    { key: 'SentAt', label: 'Sent at', type: 'time', group: 'push' },
    { key: 'PushStatus', label: 'Push status', type: 'tag', group: 'push', core: true },
    { key: 'PushMessage', label: 'SAP message', type: 'text', group: 'push', wide: true },
    { key: 'BatchId', label: 'Salescode batch', type: 'code', group: 'push' },
  ];
  const PUSH_FILTER = { key: 'PushStatus', label: 'Push status' };
  // Fetch datasets get these instead: when SAP fetched, how it went and the window it asked for.
  // SAP re-runs a fetch over an overlapping window, so the same claim can come in more than one
  // run — the Fetch run filter narrows to one.
  const FETCH_GROUP = { push: { label: 'Salescode fetch', color: '#0891B2' } };
  const FETCH_COLS = [
    { key: 'SentOn', label: 'Fetched on', type: 'date', group: 'push', core: true },
    { key: 'SentAt', label: 'Fetched at', type: 'time', group: 'push', core: true },
    { key: 'PushStatus', label: 'Fetch status', type: 'tag', group: 'push', core: true },
    { key: 'PushMessage', label: 'SAP message', type: 'text', group: 'push', wide: true },
    { key: 'WindowFrom', label: 'Window from', type: 'text', group: 'push' },
    { key: 'WindowTo', label: 'Window to', type: 'text', group: 'push' },
  ];
  const FETCH_FILTERS = [
    { key: 'PushStatus', label: 'Fetch status' },
    { key: 'run', label: 'Fetch run', value: (r) => `${isoDate(r.SentOn)} ${fmtTime(r.SentAt)}`, option: (v) => `${fmtDay(utc(v.slice(0, 10)))} · ${v.slice(11)}` },
  ];
  const logCols = (fetch) => (fetch ? FETCH_COLS : PUSH_COLS);
  const col = (key, label, type, group, extra) => ({ key, label, type, group, ...extra });
  // E-Claim and QPS fetches share one claim-line layout; only the pinned key and noun differ.
  const claimDataset = ({ noun, sub, pinned, placeholder }) => ({
    noun, sub,
    groups: {
      claim: { label: 'Claim', color: '#9333EA' }, cust: { label: 'Distributor', color: '#2563EB' }, geo: { label: 'Geography', color: '#0D9488' },
      mat: { label: 'Material', color: '#EA580C' }, value: { label: 'Value', color: '#16A34A' }, audit: { label: 'Workflow', color: '#64748B' },
    },
    cols: [
      col(pinned, pinned === 'PromoId' ? 'Promo ID' : 'Claim ID', 'code', 'claim', { core: true, pinned: true }),
      col(pinned === 'PromoId' ? 'ClaimId' : 'PromoId', pinned === 'PromoId' ? 'Claim ID' : 'Promo ID', 'code', 'claim', { core: true }),
      col('Indicator', 'Indicator', 'tag', 'claim'), col('ClaimStatus', 'Status', 'tag', 'claim', { core: true }),
      col('Consumption', 'Consumption', 'tag', 'claim', { core: true }),
      col('Year', 'Year', 'code', 'claim'), col('Month', 'Month', 'code', 'claim', { core: true }),
      col('DbCode', 'Distributor', 'code', 'cust', { core: true }), col('DistributorName', 'Distributor name', 'text', 'cust', { core: true, wide: true }),
      col('SalesOrg', 'Sales org.', 'tag', 'cust'),
      col('Zone', 'Zone', 'text', 'geo'), col('Region', 'Region', 'tag', 'geo', { core: true }), col('CommonRegion', 'State', 'text', 'geo', { core: true }), col('Depot', 'Depot', 'tag', 'geo'),
      col('MaterialNo', 'Material', 'code', 'mat', { core: true }), col('Qty', 'Qty', 'qty', 'mat'),
      col('SecondarySalesValue', 'Secondary sales', 'money', 'value', { core: true }),
      col('InitialClaimAmount', 'Initial claim', 'money', 'value'),
      col('FinalClaimAmount', 'Final claim', 'money', 'value', { core: true, strong: true }),
      col('CreatedOn', 'Created on', 'date', 'audit', { core: true }), col('CreatedAt', 'Created at', 'text', 'audit'),
      col('PostingDate', 'Posted on', 'date', 'audit'), col('VerifiedBy', 'Verified by', 'code', 'audit'), col('ApprovedBy', 'Approved by', 'code', 'audit'),
      col('Narration', 'Narration', 'text', 'audit', { wide: true }),
    ],
    filters: [
      { key: 'ClaimStatus', label: 'Status' }, { key: 'Consumption', label: 'Consumption' },
      { key: 'DbCode', label: 'Distributor', option: (v, r) => `${unpad(v)} · ${r.DistributorName || ''}` },
      { key: 'Region', label: 'Region' }, { key: 'CommonRegion', label: 'State' }, { key: 'Month', label: 'Month' },
      { key: 'PromoId', label: 'Promo ID' }, { key: 'MaterialNo', label: 'Material', option: (v) => unpad(v) },
    ],
    search: ['ClaimId', 'PromoId', 'DbCode', 'DistributorName', 'MaterialNo'], placeholder,
    totals: { SecondarySalesValue: 'money', InitialClaimAmount: 'money', FinalClaimAmount: 'money' },
    bar: 'FinalClaimAmount',
  });
  const DATASETS = {
    product: {
      noun: 'product record', sub: 'Product master records SAP sent to Salescode in a date range, straight from SAP.',
    },
    distributor: {
      noun: 'distributor record', sub: 'Distributor master records SAP sent to Salescode in a date range, straight from SAP.',
    },
    tax: {
      noun: 'tax rule', sub: 'GST rates by HSN code that SAP sent to Salescode in a date range — CGST, SGST and IGST, straight from SAP.',
      groups: { hsn: { label: 'HSN', color: '#4F3FD6' }, gst: { label: 'GST', color: '#EA580C' } },
      cols: [
        col('HsnCode', 'HSN code', 'code', 'hsn', { core: true, pinned: true }),
        col('Cgst', 'CGST %', 'pct', 'gst', { core: true }), col('Sgst', 'SGST %', 'pct', 'gst', { core: true }), col('Igst', 'IGST %', 'pct', 'gst', { core: true }),
      ],
      filters: [
        { key: 'Igst', label: 'IGST %', option: (v) => `${qtyFmt.format(num(v) ?? 0)}%` },
        { key: 'Cgst', label: 'CGST %', option: (v) => `${qtyFmt.format(num(v) ?? 0)}%` },
      ],
      search: ['HsnCode'], placeholder: 'Search HSN code…',
    },
    batch: {
      noun: 'batch', sub: 'Batches SAP sent to Salescode in a date range — material, plant, manufacture and expiry dates, straight from SAP.',
      groups: { batch: { label: 'Batch', color: '#EA580C' }, life: { label: 'Shelf life', color: '#0D9488' } },
      cols: [
        col('BatchCode', 'Batch', 'code', 'batch', { core: true, pinned: true }), col('MaterialCode', 'Material', 'code', 'batch', { core: true }),
        col('Plant', 'Plant', 'tag', 'batch', { core: true }),
        col('MfdDate', 'Manufactured on', 'date', 'life', { core: true }), col('ExpiryDate', 'Expires on', 'date', 'life', { core: true }),
      ],
      filters: [{ key: 'Plant', label: 'Plant' }, { key: 'MaterialCode', label: 'Material', option: (v) => unpad(v) }],
      search: ['BatchCode', 'MaterialCode'], placeholder: 'Search batch or material…',
    },
    'mt-channel': {
      noun: 'channel discount', sub: 'MT channel-wise retailer discounts SAP sent to Salescode in a date range — condition, outlet category, SKU group and validity, straight from SAP.',
      groups: { cond: { label: 'Condition', color: '#0D9488' }, item: { label: 'Item', color: '#2563EB' }, disc: { label: 'Discount', color: '#9333EA' } },
      cols: [
        col('CondType', 'Condition type', 'tag', 'cond', { core: true, pinned: true }), col('OutletCategory', 'Outlet category', 'tag', 'cond', { core: true }),
        col('CrsSkuGroupCode', 'SKU group', 'code', 'item', { core: true }), col('MaterialCode', 'Material', 'code', 'item', { core: true }),
        col('DiscountPct', 'Discount', 'qty', 'disc', { core: true }), col('Uom', 'Unit', 'text', 'disc', { core: true }),
        col('ValidFrom', 'Valid from', 'date', 'disc', { core: true }), col('ValidTo', 'Valid to', 'date', 'disc', { core: true }),
      ],
      filters: [{ key: 'CondType', label: 'Condition type' }, { key: 'OutletCategory', label: 'Outlet category' }, { key: 'Uom', label: 'Unit' }],
      search: ['CrsSkuGroupCode', 'MaterialCode', 'OutletCategory', 'CondType'], placeholder: 'Search SKU group, material, outlet category…',
    },
    nsv: {
      noun: 'NSV rate', sub: 'Provisional net sales value rates by SKU group SAP sent to Salescode in a date range, straight from SAP.',
      groups: { org: { label: 'Organisation', color: '#2563EB' }, sku: { label: 'SKU group', color: '#0D9488' }, period: { label: 'Period', color: '#EA580C' }, rate: { label: 'Rate', color: '#16A34A' } },
      cols: [
        col('CrsSkuGroupCode', 'SKU group', 'code', 'sku', { core: true, pinned: true }), col('CrsSkuGroupName', 'SKU group name', 'text', 'sku', { core: true, wide: true }),
        col('SalesOrg', 'Sales org.', 'tag', 'org', { core: true }), col('DistChannel', 'Distr. channel', 'tag', 'org', { core: true }), col('CompanyCode', 'Company code', 'tag', 'org'),
        col('FiscalYear', 'Fiscal year', 'code', 'period', { core: true }), col('Period', 'Period', 'code', 'period', { core: true }), col('ObjectVersion', 'Version', 'code', 'period'),
        col('NetRateProv', 'Net rate (provisional)', 'money', 'rate', { core: true, strong: true }),
      ],
      filters: [{ key: 'SalesOrg', label: 'Sales org.' }, { key: 'DistChannel', label: 'Distr. channel' }, { key: 'FiscalYear', label: 'Fiscal year' }, { key: 'Period', label: 'Period', option: (v) => unpad(v) }],
      search: ['CrsSkuGroupCode', 'CrsSkuGroupName'], placeholder: 'Search SKU group code or name…',
    },
    'nsv-actual': {
      noun: 'NSV actual rate', sub: 'Actual net sales value rates by SKU group SAP sent to Salescode in a date range, straight from SAP.',
      groups: { org: { label: 'Organisation', color: '#2563EB' }, sku: { label: 'SKU group', color: '#0D9488' }, period: { label: 'Period', color: '#EA580C' }, rate: { label: 'Rate', color: '#16A34A' } },
      cols: [
        col('CrsSkuGroupCode', 'SKU group', 'code', 'sku', { core: true, pinned: true }), col('CrsSkuGroupName', 'SKU group name', 'text', 'sku', { core: true, wide: true }),
        col('SalesOrg', 'Sales org.', 'tag', 'org', { core: true }), col('DistChannel', 'Distr. channel', 'tag', 'org', { core: true }),
        col('CustomerGroup', 'Customer group', 'tag', 'org', { core: true }), col('CompanyCode', 'Company code', 'tag', 'org'),
        col('FiscalYear', 'Fiscal year', 'code', 'period', { core: true }), col('Period', 'Period', 'code', 'period', { core: true }), col('ObjectVersion', 'Version', 'code', 'period'),
        col('NetRateActual', 'Net rate (actual)', 'money', 'rate', { core: true, strong: true }),
      ],
      filters: [{ key: 'SalesOrg', label: 'Sales org.' }, { key: 'DistChannel', label: 'Distr. channel' }, { key: 'CustomerGroup', label: 'Customer group' }, { key: 'FiscalYear', label: 'Fiscal year' }, { key: 'Period', label: 'Period', option: (v) => unpad(v) }],
      search: ['CrsSkuGroupCode', 'CrsSkuGroupName'], placeholder: 'Search SKU group code or name…',
    },
    pricing: {
      noun: 'invoice line', sub: 'Pricing on every invoice line SAP sent to Salescode in a date range — MRP, base rate, margins, discounts, GST and net value, straight from SAP.',
      idle: 'Choose From and To dates (or a quick range) and fetch — you’ll get the pricing on every invoice line SAP sent to Salescode in that period: MRP, base rate, margins, discounts, GST and net value.',
      groups: {
        doc: { label: 'Document', color: '#4F3FD6' }, cust: { label: 'Customer', color: '#2563EB' }, mat: { label: 'Material', color: '#0D9488' },
        price: { label: 'Pricing', color: '#9333EA' }, gst: { label: 'GST', color: '#EA580C' }, value: { label: 'Value', color: '#16A34A' },
        audit: { label: 'Audit', color: '#64748B' },
      },
      cols: [
        col('InvoiceNumber', 'Billing document', 'code', 'doc', { core: true, pinned: true }),
        col('ItemNo', 'Item', 'code', 'doc', { core: true }),
        col('InvoiceDate', 'Billing date', 'date', 'doc', { core: true }),
        col('BillType', 'Billing type', 'tag', 'doc'),
        col('BillNumber', 'Reference', 'text', 'doc'),
        col('OrderNumber', 'Sales document', 'code', 'doc'),
        col('DistributorCode', 'Customer', 'code', 'cust', { core: true }),
        col('SalesOrg', 'Sales org.', 'tag', 'cust'),
        col('DistChannel', 'Distr. channel', 'tag', 'cust'),
        col('CustomerGroup', 'Customer group', 'tag', 'cust'),
        col('MaterialCode', 'Material', 'code', 'mat', { core: true }),
        col('MaterialDesc', 'Description', 'text', 'mat', { wide: true, core: true }),
        col('BatchCode', 'Batch', 'code', 'mat', { core: true }),
        col('Qty', 'Invoiced qty', 'qty', 'mat', { core: true }),
        col('Uom', 'Sales unit', 'text', 'mat', { core: true }),
        col('ItemCategory', 'Item category', 'tag', 'mat'),
        col('FreeLineItemNo', 'Free line item', 'code', 'mat'),
        col('MainMaterial', 'Main material', 'code', 'mat'),
        col('Ratio', 'Ratio %', 'pct', 'mat'),
        col('Mrp', 'MRP', 'money', 'price', { core: true }),
        col('BaseRate', 'Base rate', 'money', 'price', { core: true }),
        col('DistMarginPct', 'Dist. margin %', 'pct', 'price', { core: true }),
        col('SsMarginPct', 'SS margin %', 'pct', 'price'),
        col('RetailerMarginPct', 'Retailer margin %', 'pct', 'price', { core: true }),
        col('TradeDiscountPct', 'Trade discount %', 'pct', 'price', { core: true }),
        col('CgstPct', 'CGST %', 'pct', 'gst'),
        col('SgstPct', 'SGST %', 'pct', 'gst'),
        col('IgstPct', 'IGST %', 'pct', 'gst'),
        col('NetAmount', 'Net value', 'money', 'value', { strong: true, core: true }),
        col('Tax', 'Tax', 'money', 'value', { core: true }),
        col('CreationDate', 'Created on', 'date', 'audit'),
        col('CreationTime', 'Created at', 'time', 'audit'),
      ],
      filters: [
        { key: 'DistributorCode', label: 'Customer', option: (v) => unpad(v) },
        { key: 'MaterialCode', label: 'Material', option: (v, r) => `${unpad(v)} · ${r.MaterialDesc || ''}` },
        { key: 'BatchCode', label: 'Batch' },
        { key: 'SalesOrg', label: 'Sales org.' },
        { key: 'DistChannel', label: 'Distr. channel' },
        { key: 'CustomerGroup', label: 'Customer group' },
        { key: 'ItemCategory', label: 'Item category' },
        { key: 'BillType', label: 'Billing type' },
        { key: 'gst', label: 'GST type', value: gstType },
        { key: 'free', label: 'Line type', value: (r) => (isFree(r) ? 'Free goods' : 'Billed') },
      ],
      search: ['InvoiceNumber', 'MaterialCode', 'MaterialDesc', 'BatchCode', 'OrderNumber', 'BillNumber', 'DistributorCode'],
      placeholder: 'Search invoice, material, batch, order…',
      // Totals row (over every filtered line); Qty only sums when the unit is shared.
      totals: { NetAmount: 'money', Tax: 'money', Qty: 'qty' },
      bar: 'NetAmount', // net-value data bars
      rowClass: (r) => (isFree(r) ? 'is-free' : ''),
      tieBreak: (a, b) => String(a.InvoiceNumber).localeCompare(String(b.InvoiceNumber)) || (Number(a.ItemNo) - Number(b.ItemNo)),
    },
    credit: {
      noun: 'credit record', sub: 'Distributor credit positions SAP sent to Salescode in a date range — credit limit, receivables and special liability, straight from SAP.',
      groups: { cust: { label: 'Distributor', color: '#2563EB' }, credit: { label: 'Credit', color: '#16A34A' } },
      cols: [
        col('DistributorCode', 'Distributor', 'code', 'cust', { core: true, pinned: true }), col('SalesOrg', 'Sales org.', 'tag', 'cust', { core: true }),
        col('CreditLimit', 'Credit limit', 'money', 'credit', { core: true, strong: true }), col('Receivables', 'Receivables', 'money', 'credit', { core: true }),
        col('SpecialLiability', 'Special liability', 'money', 'credit', { core: true }),
      ],
      filters: [{ key: 'SalesOrg', label: 'Sales org.' }, { key: 'DistributorCode', label: 'Distributor', option: (v) => unpad(v) }],
      search: ['DistributorCode'], placeholder: 'Search distributor…',
      totals: { CreditLimit: 'money', Receivables: 'money', SpecialLiability: 'money' },
      bar: 'CreditLimit',
    },

    // ---- Transactional ----
    'primary-fetch': {
      // No fetches logged on NGD yet to model columns on — built from the payload, like Product.
      noun: 'primary line', sub: 'Primary data SAP fetched from Salescode in a date range, straight from SAP’s fetch log.',
    },
    'primary-returns': {
      noun: 'return line', sub: 'Primary return documents SAP fetched from Salescode in a date range — one line per returned item, with its return header, straight from SAP’s fetch log.',
      groups: { doc: { label: 'Return', color: '#EA580C' }, cust: { label: 'Distributor', color: '#2563EB' }, item: { label: 'Item', color: '#0D9488' }, value: { label: 'Value', color: '#16A34A' } },
      cols: [
        col('PurchNoC', 'Return reference', 'code', 'doc', { core: true, pinned: true }), col('DocType', 'Doc. type', 'tag', 'doc', { core: true }),
        col('PurchDate', 'Return date', 'date', 'doc', { core: true }), col('PrimaryInvoiceNumber', 'Primary invoice', 'code', 'doc', { core: true }),
        col('DistributorCode', 'Distributor', 'code', 'cust', { core: true }), col('SalesOrg', 'Sales org.', 'tag', 'cust'), col('DistrChan', 'Distr. channel', 'tag', 'cust'),
        col('ItmNumber', 'Item', 'code', 'item'), col('Material', 'Material', 'code', 'item', { core: true }), col('Plant', 'Plant', 'tag', 'item'),
        col('TargetQty', 'Qty', 'qty', 'item', { core: true }), col('SalesUnit', 'Unit', 'text', 'item', { core: true }),
        col('CondValue', 'Condition value', 'money', 'value', { core: true, strong: true }),
      ],
      filters: [
        { key: 'DocType', label: 'Doc. type' }, { key: 'DistributorCode', label: 'Distributor', option: (v) => unpad(v) },
        { key: 'Material', label: 'Material', option: (v) => unpad(v) }, { key: 'SalesUnit', label: 'Unit' },
      ],
      search: ['PurchNoC', 'PrimaryInvoiceNumber', 'Material', 'DistributorCode'], placeholder: 'Search return reference, invoice, material…',
      totals: { CondValue: 'money' },
    },
    'sale-order-push': {
      noun: 'order', sub: 'Sale order numbers SAP sent back to Salescode in a date range — the Salescode order and the SAP sales order created for it, straight from SAP.',
      groups: { order: { label: 'Order', color: '#0D9488' } },
      cols: [
        col('OrderNumber', 'Salescode order', 'code', 'order', { core: true, pinned: true }),
        col('SapOrderNumber', 'SAP sales order', 'code', 'order', { core: true }),
      ],
      search: ['OrderNumber', 'SapOrderNumber'], placeholder: 'Search Salescode or SAP order…',
    },
    'return-order-push': {
      noun: 'credit note', sub: 'Credit notes SAP sent to Salescode for returns and claims in a date range — source, SAP references and credit note, straight from SAP.',
      groups: { src: { label: 'Source', color: '#DC2626' }, sap: { label: 'SAP documents', color: '#4F3FD6' }, cust: { label: 'Distributor', color: '#2563EB' } },
      cols: [
        col('ReferenceNumber', 'Salescode reference', 'code', 'src', { core: true, pinned: true }), col('SourceType', 'Source type', 'tag', 'src', { core: true }),
        col('ErpReferenceNumber', 'SAP return order', 'code', 'sap', { core: true }), col('CreditNoteNumber', 'Credit note', 'code', 'sap', { core: true }),
        col('CreditNoteDate', 'Credit note date', 'date', 'sap', { core: true }), col('AccountingNumber', 'Accounting doc.', 'code', 'sap', { core: true }),
        col('DistributorCode', 'Distributor', 'code', 'cust', { core: true }), col('Month', 'Month', 'code', 'cust'), col('Year', 'Year', 'code', 'cust'),
      ],
      filters: [{ key: 'SourceType', label: 'Source type' }, { key: 'DistributorCode', label: 'Distributor', option: (v) => unpad(v) }, { key: 'Year', label: 'Year' }, { key: 'Month', label: 'Month' }],
      search: ['ReferenceNumber', 'ErpReferenceNumber', 'CreditNoteNumber', 'AccountingNumber', 'DistributorCode'], placeholder: 'Search reference, credit note, SAP document…',
    },
    'eclaim-fetch': claimDataset({
      noun: 'e-claim line', pinned: 'ClaimId', placeholder: 'Search claim, promo, distributor, material…',
      sub: 'E-claims SAP fetched from Salescode in a date range — claim, distributor, secondary sales and claim amounts, straight from SAP’s fetch log.',
    }),
    'qps-fetch': claimDataset({
      noun: 'QPS claim line', pinned: 'PromoId', placeholder: 'Search promo, claim, distributor, material…',
      sub: 'QPS claims SAP fetched from Salescode in a date range — scheme, distributor, secondary sales and claim amounts, straight from SAP’s fetch log.',
    }),
  };

  // Fields a config doesn't cover: "crsSkuGroupCode" → "Crs sku group code", typed from the values.
  function humanize(key) {
    const words = key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/_/g, ' ').trim().toLowerCase();
    return words[0].toUpperCase() + words.slice(1);
  }
  function inferType(rows, key) {
    const vals = rows.map((r) => r[key]).filter((v) => v != null && String(v).trim() !== '').slice(0, 200);
    if (!vals.length) return 'text';
    if (vals.every((v) => /^\/Date\(/.test(String(v)))) return 'date';
    if (vals.every((v) => /^PT\d/.test(String(v)))) return 'time';
    if (vals.every((v) => typeof v === 'number' || /^-?\d+\.\d+$/.test(String(v)))) return 'qty';
    if (vals.every((v) => /^\d+$/.test(String(v)))) return 'code';
    return 'text';
  }
  function buildColumns(conf, rows, fetch) {
    const known = new Set([...(conf.cols || []), ...logCols(fetch)].map((c) => c.key));
    const extra = [];
    rows.slice(0, 500).forEach((r) => Object.keys(r).forEach((k) => { if (!known.has(k)) { known.add(k); extra.push(k); } }));
    const auto = extra.map((k) => ({ key: k, label: humanize(k), type: inferType(rows, k), group: 'data', core: true }));
    const cols = [...(conf.cols || []), ...auto, ...logCols(fetch)];
    if (!cols.some((c) => c.pinned)) cols[0] = { ...cols[0], pinned: true };
    return cols;
  }

  const NUMERIC = new Set(['qty', 'money', 'pct']);
  function cell(c, r) {
    const v = r[c.key];
    switch (c.type) {
      case 'code': return blank(v) ? '<span class="muted">—</span>' : `<span class="mono">${esc(unpad(v))}</span>`;
      case 'tag': return blank(v) && v !== '00' ? '<span class="muted">—</span>' : `<span class="tag${c.key === 'ItemCategory' && isFree(r) ? ' is-free' : ''}">${esc(String(v))}</span>`;
      case 'date': return fmtDate(v);
      case 'time': return fmtTime(v) || '—';
      case 'qty': return num(v) === null ? '—' : qtyFmt.format(num(v));
      case 'money': { const n = num(v); const s = n === null ? '—' : moneyFmt.format(n); return c.strong ? `<span class="strong">${s}</span>` : s; }
      case 'pct': return num(v) === null ? '—' : `${qtyFmt.format(num(v))}%`;
      default: return text(v);
    }
  }
  function sortValue(c, r) {
    const v = r[c.key];
    if (c.type === 'date') return odataDate(v)?.getTime() || 0;
    if (c.type === 'time') return fmtTime(v);
    if (NUMERIC.has(c.type)) return num(v) ?? -Infinity;
    if (c.type === 'code') return /^\d+$/.test(String(v || '')) ? Number(v) : String(v || '').toLowerCase();
    return String(v || '').toLowerCase();
  }
  function csvValue(c, r) {
    const v = r[c.key];
    if (c.type === 'date') return isoDate(v);
    if (c.type === 'time') return fmtTime(v);
    return v ?? '';
  }

  // ---- state ----
  // Grid preferences are per browser: page size, density and Table/JSON for every master, hidden
  // columns per master. Each master keeps its own loaded rows, range, sort, filters and search for
  // the page's lifetime, so going Pricing → Batch → Pricing doesn't refetch.
  const prefs = (() => {
    const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
    const p = read(PREFS_KEY) || read(OLD_PREFS_KEY) || {};
    if (Array.isArray(p.hidden)) p.hidden = { pricing: p.hidden };
    return p;
  })();
  const ui = {
    pageSize: [25, 50, 100, 0].includes(prefs.pageSize) ? prefs.pageSize : 50,
    density: prefs.density === 'compact' ? 'compact' : 'comfortable',
    format: prefs.format === 'json' ? 'json' : 'table',
    hidden: prefs.hidden && typeof prefs.hidden === 'object' ? prefs.hidden : {},
  };
  function savePrefs() {
    ui.hidden[ds.id] = [...ds.hidden];
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(ui)); } catch (e) {
      toast(e && e.name === 'QuotaExceededError'
        ? 'Couldn’t save your view settings: browser storage is full'
        : 'Couldn’t save your view settings in this browser');
    }
  }
  const states = {};
  function datasetState(id) {
    const conf = DATASETS[id] || {};
    const { api, label, parent, fetch = false } = DATASET_VIEWS[id];
    states[id] ||= {
      id, conf, api, title: label, parent, fetch,
      groups: { ...(conf.groups || {}), data: { label: 'Record', color: '#4F3FD6' }, ...(fetch ? FETCH_GROUP : PUSH_GROUP) },
      cols: buildColumns(conf, [], fetch), filters: [...(conf.filters || []), ...(fetch ? FETCH_FILTERS : [PUSH_FILTER])].map((f) => ({ value: (r) => r[f.key], ...f })),
      rows: [], range: null, fetchedAt: null, sort: { key: 'SentOn', dir: -1 }, filterValues: {}, search: '', controller: null, page: 1,
      stateHtml: null, hidden: new Set(Array.isArray(ui.hidden[id]) ? ui.hidden[id] : []),
    };
    return states[id];
  }
  let ds = datasetState('pricing');
  const visibleCols = () => ds.cols.filter((c) => c.pinned || !ds.hidden.has(c.key));
  const sentVerb = () => (ds.fetch ? 'fetched from Salescode' : 'sent to Salescode');
  const nouns = () => { const n = ds.conf.noun || 'record'; return /(s|x|ch|sh)$/.test(n) ? `${n}es` : `${n}s`; }; // batch → batches

  // Switch the shared dataset view to another master: header text, then whatever that master
  // last showed (its rows, its error/empty card) or the "pick a range" card.
  function openDataset(id) {
    if (ds.id !== id) {
      ds.controller?.abort();
      ds = datasetState(id);
    }
    const noun = nouns();
    $('dsCrumb').textContent = ds.title;
    $('dsTitle').textContent = ds.title;
    $('dsSub').textContent = ds.conf.sub || `${ds.title} records SAP ${sentVerb()} in a date range, straight from SAP.`;
    $('dsParent').dataset.nav = ds.parent;
    $('dsParent').textContent = NAV.find((n) => n.id === ds.parent).label;
    $('datasetView').style.setProperty('--item', ds.parent === 'master' ? 'var(--master)' : 'var(--trans)');
    $('rangeLabel').textContent = ds.fetch ? 'Fetched on' : 'Sent on';
    $('dsSource').textContent = `SAP ECC · SClogSet · ${ds.api}`;
    $('dsSource').title = `SAP OData service ZSALESCODE_ODATA_SRV_SRV, entity set SClogSet, API type ${ds.api}`;
    $('dsRowsLabel').textContent = noun[0].toUpperCase() + noun.slice(1);
    $('dsSearch').placeholder = ds.conf.placeholder || 'Search…';
    $('dsSearch').value = ds.search;
    $('filterPanel').hidden = true;
    $('filtersBtn').setAttribute('aria-expanded', 'false');
    if (ds.range) setRangeInputs([utc(ds.range.from), utc(ds.range.to)]);
    else if (!$('fromDate').value) setRangeInputs(presetRange('month'));
    setHeaderMeta();
    if (ds.rows.length) { setDsState(''); buildFilterPanel(); renderDataset(); }
    else if (ds.stateHtml) setDsState(ds.stateHtml);
    else idleState();
  }

  // ---- date range ----
  const today = () => { const d = new Date(); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); };
  const ymd = (d) => d.toISOString().slice(0, 10);
  const addDays = (d, n) => new Date(d.getTime() + n * 86400000);
  const utc = (s) => new Date(`${s}T00:00:00Z`);
  function presetRange(p) {
    const t = today();
    if (p === 'today') return [t, t];
    if (p === '7') return [addDays(t, -6), t];
    if (p === '30') return [addDays(t, -29), t];
    if (p === 'month') return [new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1)), t];
    if (p === 'lastMonth') return [new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - 1, 1)), new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 0))];
    return null;
  }
  function markPreset() {
    const from = $('fromDate').value; const to = $('toDate').value;
    document.querySelectorAll('.preset').forEach((b) => {
      const r = presetRange(b.dataset.preset);
      b.classList.toggle('is-on', Boolean(r) && ymd(r[0]) === from && ymd(r[1]) === to);
    });
  }
  function setRangeInputs([from, to]) {
    $('fromDate').value = ymd(from);
    $('toDate').value = ymd(to);
    clearRangeError();
    markPreset();
  }
  const RANGE_HINT = `Both days included · up to ${MAX_RANGE_DAYS} days per fetch.`;
  function rangeError(msg, field) {
    $('rangeHint').textContent = msg;
    $('rangeHint').classList.add('is-error');
    document.querySelector('.date-range').classList.add('is-invalid');
    $(field === 'toDate' ? 'toDate' : 'fromDate').focus();
  }
  function clearRangeError() {
    $('rangeHint').textContent = RANGE_HINT;
    $('rangeHint').classList.remove('is-error');
    document.querySelector('.date-range').classList.remove('is-invalid');
  }

  // ---- states ----
  function setDsState(html) {
    ds.stateHtml = html || null;
    setHtml($('dsState'), html);
    $('dsResults').hidden = Boolean(html);
  }
  function stateCard({ iconName, title, body, error = false, retry = false }) {
    return `<div class="state-card${error ? ' is-error' : ''}">
      <span class="state-icon">${icon(iconName, 24)}</span>
      <p class="state-title">${title}</p><p class="state-text">${body}</p>
      ${retry ? `<button type="button" class="btn-ghost" id="dsRetry">${icon('redo', 14)}Try again</button>` : ''}
    </div>`;
  }
  function idleState() {
    setDsState(stateCard({ iconName: 'calendar', title: `Pick a ${ds.fetch ? 'fetched-on' : 'sent-on'} date range`,
      body: ds.conf.idle || `Choose From and To dates (or a quick range) and fetch — you’ll get every ${esc(ds.conf.noun || 'record')} SAP ${sentVerb()} for ${esc(ds.title)} in that period.` }));
    ds.stateHtml = null; // the idle card isn't a result to come back to
  }
  function loadingState() {
    const cols = visibleCols().slice(0, 12);
    setDsState('');
    $('dsCount').textContent = '';
    $('filterChips').hidden = true;
    setHtml($('dsTable').tHead, `<tr>${cols.map((c) => `<th class="${NUMERIC.has(c.type) ? 'num' : ''}" style="top:0">${c.label}</th>`).join('')}</tr>`);
    setHtml($('dsTable').tBodies[0], Array.from({ length: 8 }, () => `<tr>${cols.map(() => '<td><span class="skel"></span></td>').join('')}</tr>`).join(''));
    $('dsTable').tFoot.replaceChildren();
    $('dsJson').replaceChildren();
    $('pageInfo').textContent = '';
    $('pageNum').textContent = '';
  }
  function setHeaderMeta() {
    const has = Boolean(ds.fetchedAt);
    $('freshChip').hidden = !has;
    if (has) $('freshText').textContent = `Updated ${ds.fetchedAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} · ${fmtDay(utc(ds.range.from))} – ${fmtDay(utc(ds.range.to))}`;
    $('refreshBtn').disabled = !ds.range;
    $('dsExport').disabled = !ds.rows.length;
  }

  // ---- fetch ----
  // Salescode grant from Manage Access, checked once per page load. Fails closed: if the check
  // can't be made, nothing is loaded (the viewer can retry).
  let accessCheck = null;
  function requireSalescodeAccess() {
    accessCheck ||= fetch(`${ACCESS_API_BASE}/access/me?email=${encodeURIComponent(getCurrentUserEmail() || '')}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(Object.assign(new Error('access check failed'), { kind: 'access-check' }))))
      .then((data) => {
        if (!data?.success || !(data.apps || []).some((a) => a.appId === APP_ID)) throw Object.assign(new Error('no grant'), { kind: 'no-access' });
        return true;
      })
      .catch((err) => { accessCheck = null; throw err.kind ? err : Object.assign(err, { kind: 'access-check' }); });
    return accessCheck;
  }

  async function fetchDataset(range) {
    const from = range?.from ?? $('fromDate').value;
    const to = range?.to ?? $('toDate').value;
    if (!from || !to) return rangeError(!from && !to ? 'Choose a From and a To date.' : !from ? 'Choose a From date.' : 'Choose a To date.', !from ? 'fromDate' : 'toDate');
    if (from > to) return rangeError('From must be on or before To.', 'fromDate');
    const days = (utc(to) - utc(from)) / 86400000 + 1;
    if (days > MAX_RANGE_DAYS) return rangeError(`That’s ${days} days — pick ${MAX_RANGE_DAYS} days or fewer.`, 'fromDate');
    clearRangeError();

    const st = ds;
    st.controller?.abort();
    const controller = new AbortController();
    st.controller = controller;
    $('rangeSubmit').disabled = true;
    $('refreshBtn').classList.add('is-spinning');
    loadingState();
    try {
      await requireSalescodeAccess();
      // SClogSet requires both an Erdat range (the day SAP sent the batch, both ends inclusive) and
      // an ApiTyp, and its ABAP reads them in that order — with ApiTyp first SAP answers "ApiTyp
      // filter is mandatory", so keep Erdat first. from/to are the date inputs' own YYYY-MM-DD
      // values (validated above) and the API type comes from MASTER, so both are safe inside the
      // literals. encodeURIComponent keeps spaces as %20, the form the proxy takes.
      const filter = `Erdat ge datetime'${from}T00:00:00' and Erdat le datetime'${to}T00:00:00' and ApiTyp eq '${st.api}'`;
      const res = await fetch(`${SAP_BASE_URL}/SClogSet?$filter=${encodeURIComponent(filter)}&$format=json`, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!res.ok) throw Object.assign(new Error(`SAP responded ${res.status}`), { kind: 'sap', status: res.status });
      const body = await res.json().catch(() => { throw Object.assign(new Error('bad JSON'), { kind: 'sap' }); });
      st.rows = (body?.d?.results ?? []).flatMap(recordsFromLog);
      st.cols = buildColumns(st.conf, st.rows, st.fetch);
      st.range = { from, to };
      st.fetchedAt = new Date();
      st.filterValues = {};
      st.search = '';
      st.page = 1;
      if (st !== ds) return; // viewer moved to another master meanwhile; this one shows when they come back
      $('dsSearch').value = '';
      setHeaderMeta();
      if (!st.rows.length) {
        setDsState(stateCard({ iconName: 'search', title: `No ${esc(nouns())} in this range`,
          body: `SAP ${st.fetch ? 'fetched no' : 'sent no'} ${esc(st.title)} data (API type ${st.api}) ${st.fetch ? 'from' : 'to'} Salescode between ${fmtDay(utc(from))} and ${fmtDay(utc(to))}. Try a wider range.` }));
        return;
      }
      setDsState('');
      buildFilterPanel();
      renderDataset();
    } catch (err) {
      if (err.name === 'AbortError' || st !== ds) return;
      const { kind, status } = err;
      const msg = kind === 'no-access' ? 'Your account doesn’t have Salescode access yet. Ask an Emami Apps admin to grant Salescode in Manage Access.'
        : kind === 'access-check' ? 'Couldn’t confirm your Salescode access with Emami Apps. Check your connection and try again.'
        : kind === 'sap' && status === 400 ? `SAP rejected this request. Check that SClogSet accepts an Erdat range with ApiTyp ${st.api}.`
        : kind === 'sap' && status === 404 ? 'The SAP Salescode service wasn’t found on this system. It may not be registered or activated yet.'
        : kind === 'sap' ? `SAP didn’t return ${esc(st.title)} data for this range${status ? ` (error ${status})` : ''}. It may be busy — try again in a moment.`
        : 'Couldn’t reach SAP. Check your connection and try again.';
      setDsState(stateCard({ iconName: 'x', title: `Couldn’t load ${esc(st.title)}`, body: msg, error: true, retry: kind !== 'no-access' }));
    } finally {
      if (st.controller === controller) {
        st.controller = null;
        if (st === ds) {
          $('rangeSubmit').disabled = false;
          $('refreshBtn').classList.remove('is-spinning');
        }
      }
    }
  }

  // ---- filter / sort / columns ----
  // Options are built from the loaded rows, so each list only holds values that actually occur
  // in this date range.
  function buildFilterPanel() {
    setHtml($('filterGrid'), ds.filters.map((f) => {
      const seen = new Map();
      ds.rows.forEach((r) => { const v = f.value(r); if (v != null && String(v).trim() !== '' && !seen.has(v)) seen.set(v, r); });
      const opts = [...seen.entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0]), undefined, { numeric: true }));
      return `<label><span>${f.label}</span><select data-filter="${f.key}"${opts.length < 2 ? ' disabled' : ''}>
        <option value="">All${opts.length ? ` (${opts.length})` : ''}</option>
        ${opts.map(([v, r]) => `<option value="${esc(String(v))}">${esc(f.option ? f.option(v, r) : String(v))}</option>`).join('')}
      </select></label>`;
    }).join(''));
  }
  function filteredRows() {
    const q = ds.search.trim().toLowerCase();
    const active = ds.filters.filter((f) => ds.filterValues[f.key] != null);
    const searchKeys = ds.conf.search || ds.cols.filter((c) => c.type === 'code' || c.type === 'text' || c.type === 'tag').map((c) => c.key);
    const rows = ds.rows.filter((r) => {
      if (active.some((f) => String(f.value(r)) !== ds.filterValues[f.key])) return false;
      if (!q) return true;
      return searchKeys.some((k) => { const v = String(r[k] ?? '').toLowerCase(); return v.includes(q) || unpad(v).includes(q); });
    });
    const c = ds.cols.find((x) => x.key === ds.sort.key) || ds.cols[0];
    const dir = ds.sort.dir;
    const tie = ds.conf.tieBreak || (() => 0);
    return rows.sort((a, b) => {
      const x = sortValue(c, a); const y = sortValue(c, b);
      if (x < y) return -dir;
      if (x > y) return dir;
      return tie(a, b);
    });
  }
  function setSort(key, dir) {
    const c = ds.cols.find((x) => x.key === key);
    ds.sort = { key, dir: dir ?? (ds.sort.key === key ? -ds.sort.dir : (c.type === 'date' || NUMERIC.has(c.type) ? -1 : 1)) };
    ds.page = 1;
    renderDataset();
  }
  const colGroups = () => Object.entries(ds.groups).filter(([g]) => ds.cols.some((c) => c.group === g));
  function renderSortControls() {
    setHtml($('sortField'), colGroups().map(([g, meta]) => `<optgroup label="${meta.label}">${ds.cols.filter((c) => c.group === g).map((c) => `<option value="${c.key}"${c.key === ds.sort.key ? ' selected' : ''}>${c.label}</option>`).join('')}</optgroup>`).join(''));
    const c = ds.cols.find((x) => x.key === ds.sort.key) || ds.cols[0];
    const up = ds.sort.dir > 0;
    $('sortDir').textContent = c.type === 'date' ? (up ? '↑ Oldest' : '↓ Newest') : NUMERIC.has(c.type) ? (up ? '↑ Low–high' : '↓ High–low') : (up ? '↑ A–Z' : '↓ Z–A');
  }
  function renderColumnsList() {
    setHtml($('columnsList'), colGroups().map(([g, meta]) => `<div class="col-group"><div class="col-group-title">${meta.label}</div>${ds.cols.filter((c) => c.group === g).map((c) => `<label><input type="checkbox" data-col="${c.key}"${c.pinned || !ds.hidden.has(c.key) ? ' checked' : ''}${c.pinned ? ' disabled' : ''}><span>${c.label}</span></label>`).join('')}</div>`).join(''));
    $('columnsCount').textContent = `${visibleCols().length}/${ds.cols.length}`;
  }
  function renderDensity() {
    $('dsTable').classList.toggle('is-compact', ui.density === 'compact');
    document.querySelectorAll('[data-density]').forEach((b) => b.classList.toggle('is-on', b.dataset.density === ui.density));
  }

  // ---- grid ----
  function renderDataset() {
    const all = ds.rows;
    const rows = filteredRows();
    const cols = visibleCols();
    const noun = nouns();
    $('dsCount').textContent = rows.length === all.length ? `${qtyFmt.format(all.length)} ${noun}` : `${qtyFmt.format(rows.length)} of ${qtyFmt.format(all.length)} ${noun}`;

    // filters: badge, highlighted selects, chips
    const active = ds.filters.filter((f) => ds.filterValues[f.key] != null);
    $('filterBadge').hidden = !active.length;
    $('filterBadge').textContent = active.length;
    document.querySelectorAll('#filterGrid select').forEach((s) => { s.value = ds.filterValues[s.dataset.filter] ?? ''; s.classList.toggle('is-set', Boolean(s.value)); });
    $('filterChips').hidden = !active.length;
    setHtml($('filterChips'), active.map((f) => {
      const sample = ds.rows.find((r) => String(f.value(r)) === ds.filterValues[f.key]);
      const shown = f.option && sample ? f.option(ds.filterValues[f.key], sample) : ds.filterValues[f.key];
      return `<span class="chip">${f.label}: <b>${esc(shown)}</b><button type="button" data-unfilter="${f.key}" aria-label="Remove ${f.label} filter">${icon('x', 12)}</button></span>`;
    }).join('') + (active.length > 1 ? '<button type="button" class="btn-link" id="chipsClear">Clear all</button>' : ''));

    renderSortControls();
    renderColumnsList();
    renderDensity();

    // Group band: the pinned first column gets its own cell (a wide sticky cell would slide over
    // its neighbours), then one cell per run of visible columns in the same group.
    const runs = [];
    cols.forEach((c, i) => {
      const last = runs[runs.length - 1];
      if (i > 0 && last && last.group === c.group && !(i === 1 && cols[0].pinned)) last.span++;
      else runs.push({ group: c.group, span: 1, cont: i === 1 && cols[0].pinned && cols[0].group === c.group });
    });
    const starts = new Set(); let idx = 0;
    runs.forEach((r) => { if (!r.cont) starts.add(idx); idx += r.span; });
    const groupRow = `<tr class="groups">${runs.map((r) => `<th colspan="${r.span}" style="--g:${ds.groups[r.group].color}${r.cont ? ';border-left:none' : ''}">${r.cont ? '' : `<span>${ds.groups[r.group].label}</span>`}</th>`).join('')}</tr>`;
    const headRow = `<tr>${cols.map((c, i) => {
      const on = ds.sort.key === c.key;
      return `<th class="${NUMERIC.has(c.type) ? 'num' : ''}${on ? ' is-sorted' : ''}${i && starts.has(i) ? ' g-start' : ''}" data-sort="${c.key}" title="Sort by ${c.label}" aria-sort="${on ? (ds.sort.dir > 0 ? 'ascending' : 'descending') : 'none'}">${c.label}${on ? `<span class="sort-ind">${ds.sort.dir > 0 ? '↑' : '↓'}</span>` : ''}</th>`;
    }).join('')}</tr>`;
    setHtml($('dsTable').tHead, groupRow + headRow);
    const pin = $('dsTable').querySelector('thead tr:not(.groups) th');
    $('dsTable').style.setProperty('--pin-w', `${pin ? pin.offsetWidth : 0}px`);

    // page
    const size = ui.pageSize || rows.length || 1;
    const pages = Math.max(1, Math.ceil(rows.length / size));
    ds.page = Math.min(Math.max(1, ds.page), pages);
    const startRow = (ds.page - 1) * size;
    const pageRows = rows.slice(startRow, startRow + size);
    const bar = ds.conf.bar;
    const maxBar = bar ? Math.max(...rows.map((r) => num(r[bar]) || 0), 1) : 1;
    setHtml($('dsTable').tBodies[0], pageRows.length
      ? pageRows.map((r, ri) => { const cls = ds.conf.rowClass?.(r); return `<tr style="--r:${ri}"${cls ? ` class="${cls}"` : ''}>${cols.map((c, i) => {
        let content = cell(c, r) + (c.key === 'InvoiceNumber' && isFree(r) ? '<span class="free-tag">FREE</span>' : '');
        if (c.type === 'date') { const d = odataDate(r[c.key]); if (d) content = `<span class="cell-date"><b>${fmtDay(d)}</b><small>${fmtDay(d, { weekday: 'long' })}</small></span>`; }
        if (c.key === bar) { const n = num(r[bar]) || 0; content = `<span class="databar${n ? '' : ' is-zero'}" style="--w:${Math.max(0, (n / maxBar) * 100)}%">${moneyFmt.format(n)}</span>`; }
        return `<td class="${NUMERIC.has(c.type) ? 'num' : ''}${c.wide ? ' wide' : ''}${i && starts.has(i) ? ' g-start' : ''}"${c.wide ? ` title="${text(r[c.key])}"` : ''}>${content}</td>`;
      }).join('')}</tr>`; }).join('')
      : `<tr><td colspan="${cols.length}" class="muted" style="text-align:center;padding:32px">No ${noun} match the current search and filters.</td></tr>`);
    renderJson(pageRows);

    // Totals over every filtered line (not just this page), for the master's `totals` columns.
    // A qty total only sums when the unit is shared.
    const units = new Set(rows.map((r) => r.Uom).filter(Boolean));
    const totals = { ...(ds.conf.totals || {}) };
    if (totals.Qty && units.size !== 1) delete totals.Qty;
    setHtml($('dsTable').tFoot, rows.length ? `<tr>${cols.map((c, i) => {
      if (i === 0) return `<td><span class="tfoot-label">Total · ${qtyFmt.format(rows.length)} ${noun}</span></td>`;
      const kind = totals[c.key];
      if (!kind) return `<td class="${i && starts.has(i) ? 'g-start' : ''}"></td>`;
      const s = rows.reduce((a, r) => a + (num(r[c.key]) || 0), 0);
      return `<td class="num${starts.has(i) ? ' g-start' : ''}">${kind === 'money' ? moneyFmt.format(s) : `${qtyFmt.format(s)} <span class="unit">${esc([...units][0])}</span>`}</td>`;
    }).join('')}</tr>` : '');

    $('pageSize').value = String(ui.pageSize);
    $('pageInfo').textContent = rows.length ? `${qtyFmt.format(startRow + 1)}–${qtyFmt.format(startRow + pageRows.length)} of ${qtyFmt.format(rows.length)}` : '0 of 0';
    $('pageNum').textContent = `${ds.page} / ${pages}`;
    $('pageFirst').disabled = $('pagePrev').disabled = ds.page <= 1;
    $('pageNext').disabled = $('pageLast').disabled = ds.page >= pages;
  }
  (() => {
    const wrap = $('dsTable').closest('.table-wrap');
    wrap.addEventListener('scroll', () => {
      wrap.classList.toggle('is-scrolled-y', wrap.scrollTop > 2);
      wrap.classList.toggle('is-scrolled-x', wrap.scrollLeft > 2);
    }, { passive: true });
    $('dsTable').tBodies[0].addEventListener('click', (e) => {
      const tr = e.target.closest('tr');
      if (!tr || !tr.parentElement) return;
      const was = tr.classList.contains('is-selected');
      tr.parentElement.querySelectorAll('tr.is-selected').forEach((x) => x.classList.remove('is-selected'));
      if (!was) tr.classList.add('is-selected');
    });
  })();
  function goPage(p) { ds.page = p; renderDataset(); $('dsTable').closest('.table-wrap').scrollTop = 0; $('dsJson').parentElement.scrollTop = 0; }

  // ---- JSON view ----
  // The same lines the table shows (search, filters, sort and page all apply), but as the record
  // lines from SAP's Request payload, unmodified — padding and all. The text is valid JSON, so it
  // can be copied straight out of the view as well as with Copy JSON (which takes every filtered
  // line, not just this page).
  function highlightJson(json) {
    return esc(json).replace(/(&quot;(?:[^&\\]|\\.|&(?!quot;))*&quot;)(\s*:)?|\b(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null)\b|([{}[\],])/g,
      (m, str, colon, lit, punct) => (str ? `<span class="${colon ? 'jk' : 'js'}">${str}</span>${colon || ''}` : lit ? `<span class="jn">${lit}</span>` : `<span class="jp">${punct}</span>`));
  }
  function renderJson(pageRows) {
    setHtml($('dsJson'), pageRows.length
      ? highlightJson(JSON.stringify(pageRows.map((r) => r.raw), null, 2))
      : `<span class="json-head">No ${nouns()} match the current search and filters.</span>`);
  }
  function renderFormat() {
    document.querySelector('#dsResults .grid-card').classList.toggle('is-json', ui.format === 'json');
    document.querySelectorAll('[data-format]').forEach((b) => { const on = b.dataset.format === ui.format; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
  }
  async function copyJson() {
    const recs = filteredRows().map((r) => r.raw);
    try {
      await navigator.clipboard.writeText(JSON.stringify(recs, null, 2));
      toast(`Copied ${qtyFmt.format(recs.length)} record line${recs.length === 1 ? '' : 's'} as JSON`);
    } catch {
      toast('Couldn’t copy — select the JSON and copy it instead');
    }
  }

  // Spreadsheet formula-injection guard (CWE-1236, VAPT round 2), same rule as the other apps'
  // spreadsheetSafe helpers: a text cell starting with = + - @ tab or CR gets a leading ' so Excel
  // treats it as text. Plain numbers, amounts, percentages and a lone "-" are left as they are.
  const FORMULA_START = /^[=+\-@\t\r]/;
  const PLAIN_VALUE = /^(?:[+-]?\d[\d ,]*(?:\.\d+)?(?: ?[A-Za-z%]{1,4})?|-)$/;
  function sanitizeCell(value) {
    if (typeof value !== 'string' || !FORMULA_START.test(value) || PLAIN_VALUE.test(value)) return value;
    return `'${value}`;
  }

  function exportCsv() {
    const rows = filteredRows();
    const cols = visibleCols();
    const q = (v) => { const s = v == null ? '' : String(sanitizeCell(v)); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const csv = [cols.map((c) => q(c.label)).join(','), ...rows.map((r) => cols.map((c) => q(csvValue(c, r))).join(','))].join('\r\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `${ds.id}-${ds.range.from}-to-${ds.range.to}.csv` });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function setColumnsPop(open) { $('columnsPop').hidden = !open; $('columnsBtn').setAttribute('aria-expanded', String(open)); }

  // ---- wiring ----
  document.querySelectorAll('[data-icon]').forEach((el) => {
    setHtml(el, icon(el.dataset.icon, Number(el.dataset.size) || 20));
    el.style.display = 'inline-flex';
  });
  setView(viewFromHash());
  render();
  tickClock();
  setInterval(tickClock, 30000);
  window.addEventListener('hashchange', () => setView(viewFromHash()));
  window.addEventListener('popstate', () => setView(viewFromHash()));

  $('search').addEventListener('input', (e) => render(e.target.value));

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#userBox')) setUserMenu(false);
    if (!e.target.closest('.pop-anchor')) setColumnsPop(false);
    const card = e.target.closest('.card');
    if (card) {
      if (card.dataset.view) goTo(card.dataset.view);
      else toast(`${card.dataset.title} is coming soon — the SAP connection is being set up.`);
      return;
    }
    const th = e.target.closest('#dsTable th[data-sort]');
    if (th) { setSort(th.dataset.sort); return; }
    if (e.target.closest('#dsRetry')) { fetchDataset(); return; }
    const preset = e.target.closest('.preset');
    if (preset) { setRangeInputs(presetRange(preset.dataset.preset)); return; }
    const unfilter = e.target.closest('[data-unfilter]');
    if (unfilter) { delete ds.filterValues[unfilter.dataset.unfilter]; ds.page = 1; renderDataset(); return; }
    if (e.target.closest('#chipsClear, #filtersClear')) { ds.filterValues = {}; ds.page = 1; renderDataset(); return; }
    const nav = e.target.closest('[data-nav]');
    if (nav) goTo(nav.dataset.nav);
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('search').focus(); }
    if (e.key === 'Escape') { closeDrawer(); setUserMenu(false); setColumnsPop(false); }
  });

  $('dsForm').addEventListener('submit', (e) => { e.preventDefault(); fetchDataset(); });
  ['fromDate', 'toDate'].forEach((id) => $(id).addEventListener('change', () => { clearRangeError(); markPreset(); }));
  $('refreshBtn').addEventListener('click', () => ds.range && fetchDataset(ds.range));
  $('dsSearch').addEventListener('input', (e) => { ds.search = e.target.value; ds.page = 1; renderDataset(); });
  $('filtersBtn').addEventListener('click', () => {
    const open = $('filterPanel').hidden;
    $('filterPanel').hidden = !open;
    $('filtersBtn').setAttribute('aria-expanded', String(open));
  });
  $('filterGrid').addEventListener('change', (e) => {
    const sel = e.target.closest('select[data-filter]');
    if (!sel) return;
    if (sel.value) ds.filterValues[sel.dataset.filter] = sel.value; else delete ds.filterValues[sel.dataset.filter];
    ds.page = 1;
    renderDataset();
  });
  $('sortField').addEventListener('change', (e) => setSort(e.target.value));
  $('sortDir').addEventListener('click', () => setSort(ds.sort.key, -ds.sort.dir));
  $('columnsBtn').addEventListener('click', () => setColumnsPop($('columnsPop').hidden));
  $('columnsList').addEventListener('change', (e) => {
    const key = e.target.dataset.col;
    if (!key) return;
    if (e.target.checked) ds.hidden.delete(key); else ds.hidden.add(key);
    savePrefs();
    renderDataset();
  });
  $('colsAll').addEventListener('click', () => { ds.hidden.clear(); savePrefs(); renderDataset(); });
  $('colsCore').addEventListener('click', () => { ds.hidden = new Set(ds.cols.filter((c) => !c.core).map((c) => c.key)); savePrefs(); renderDataset(); });
  document.querySelectorAll('[data-density]').forEach((b) => b.addEventListener('click', () => { ui.density = b.dataset.density; savePrefs(); renderDensity(); }));
  document.querySelectorAll('[data-format]').forEach((b) => b.addEventListener('click', () => { ui.format = b.dataset.format; savePrefs(); renderFormat(); if (ui.format === 'json') setColumnsPop(false); }));
  $('jsonCopy').addEventListener('click', copyJson);
  renderFormat();
  $('pageSize').addEventListener('change', (e) => { ui.pageSize = Number(e.target.value); savePrefs(); goPage(1); });
  $('pageFirst').addEventListener('click', () => goPage(1));
  $('pagePrev').addEventListener('click', () => goPage(ds.page - 1));
  $('pageNext').addEventListener('click', () => goPage(ds.page + 1));
  $('pageLast').addEventListener('click', () => goPage(Infinity));
  $('dsExport').addEventListener('click', exportCsv);
  $('menuBtn').addEventListener('click', openDrawer);
  $('closeBtn').addEventListener('click', closeDrawer);
  $('backdrop').addEventListener('click', closeDrawer);
  $('bellBtn').addEventListener('click', () => toast('No new notifications.'));
  $('userBtn').addEventListener('click', () => setUserMenu($('userMenu').hidden));
  $('signOut').addEventListener('click', signOut);
  // "Back": the previous page in this tab's history, or the Emami Apps hub when there is none.
  $('backPrev').addEventListener('click', () => {
    if (window.history.length > 1) window.history.back();
    else window.location.href = '/';
  });

  if (!hasHubSession()) {
    window.location.href = '/';
  } else {
    const email = getCurrentUserEmail();
    $('userInitials').textContent = initialsOf(nameParts(email));
    $('userName').textContent = displayName(email);
    $('userRole').textContent = 'Salescode';
    $('userEmail').textContent = email;
    document.body.classList.add('is-authed');
    loadIdentity(email);
  }
