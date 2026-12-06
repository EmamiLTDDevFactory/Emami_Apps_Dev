'use strict';
const crypto = require('crypto');
const { pool } = require('../db/pool');
const { storage, storageInfo, safeRef } = require('./storage');
const { fail, setting } = require('./util');

/*
   2026-12-06: a picture per service catalogue item (picture cards in self-service, New ticket and the portal).

   - No new table: the picture's storage reference lives in the settings row 'catalog.images' ({ itemId: { ref, type, size, v } });
     the bytes go to the attachment storage (lib/storage.js - SFTP on the servers), never to Postgres.
   - Admins only upload PNG, JPEG or WebP, at most 500 KB, checked by content (magic bytes), whatever the name or the browser
     says. SVG, GIF and anything else is refused (an SVG can carry script).
   - Served without sign-in (the portal has none) by item id, only for active items, with the stored type, nosniff and a
     "default-src 'none'" policy. The address carries a version (?v=) so browsers may cache it; a new picture gets a new one.
     The admin screen says pictures are visible to every requester (no confidential content).
*/

const KEY = 'catalog.images';
// 2026-12-06: 500 KB (was 1 MB) - a catalogue card is about 400 x 200 px; a compressed 800 x 400 JPEG / WebP is 50 - 150 KB.
const MAX_BYTES = 500 * 1024;
const TYPES = [
    { type: 'image/png', ext: 'png', is: (b) => b.length > 8 && b[0] === 0x89 && b.subarray(1, 4).toString('latin1') === 'PNG' && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a },
    { type: 'image/jpeg', ext: 'jpg', is: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
    { type: 'image/webp', ext: 'webp', is: (b) => b.length > 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP' },
];

// Small in-memory cache: the storage is SFTP on the servers and a catalogue page shows many pictures. At most 40 pictures and 8 MB.
const cache = new Map();
const CACHE_MAX = 40;
const CACHE_BYTES = 8 * 1024 * 1024;
function remember(ref, buf) {
    cache.delete(ref);
    cache.set(ref, buf);
    let bytes = 0;
    for (const b of cache.values()) bytes += b.length;
    while (cache.size > 1 && (cache.size > CACHE_MAX || bytes > CACHE_BYTES)) { const k = cache.keys().next().value; bytes -= cache.get(k).length; cache.delete(k); }
}

async function imageMap() {
    const v = await setting(KEY).catch(() => null);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
}

/** { [itemId]: version } for the lists (the client builds the address from it). */
async function imageVersions() {
    const all = await imageMap();
    return Object.fromEntries(Object.entries(all).map(([id, x]) => [id, Number(x?.v) || null]));
}

/** Adds `image` (version or null) to catalogue rows. */
async function withImages(items) {
    const v = await imageVersions();
    return items.map((i) => ({ ...i, image: v[String(i.id)] ?? null }));
}

async function writeMap(all) {
    await pool.query('INSERT INTO samadhan.settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value', [KEY, JSON.stringify(all)]);
}

async function loadItem(itemId) {
    if (!Number.isInteger(itemId) || itemId <= 0) throw fail(404, 'Catalogue item not found.');
    const row = (await pool.query('SELECT id, name, active FROM samadhan.service_catalog_items WHERE id = $1', [itemId])).rows[0];
    if (!row) throw fail(404, 'Catalogue item not found.');
    return row;
}

/** Saves (or replaces) an item's picture. Returns { image: version }. */
async function saveImage(itemId, buffer) {
    await loadItem(itemId);
    const store = storage();
    if (!store) throw fail(503, `Pictures need file storage. ${storageInfo().reason || ''}`.trim());
    if (!Buffer.isBuffer(buffer) || !buffer.length) throw fail(400, 'Send the picture as the request body.');
    if (buffer.length > MAX_BYTES) throw fail(413, 'The picture is larger than 500 KB. Please use a smaller one (e.g. 800 x 400 pixels, JPG or WebP).');
    const kind = TYPES.find((t) => t.is(buffer));
    if (!kind) throw fail(400, 'Use a PNG, JPG or WebP picture.');
    const v = Date.now();
    const ref = safeRef(`samadhan/catalog/${itemId}-${v}-${crypto.randomUUID().slice(0, 8)}.${kind.ext}`);
    const { ref: stored } = await store.put(ref, buffer, { contentType: kind.type });
    const all = await imageMap();
    const old = all[String(itemId)];
    all[String(itemId)] = { ref: stored, type: kind.type, size: buffer.length, v };
    await writeMap(all);
    remember(stored, buffer);
    if (old?.ref) { cache.delete(old.ref); await store.del(old.ref).catch(() => {}); }
    return { image: v };
}

async function removeImage(itemId) {
    await loadItem(itemId);
    const all = await imageMap();
    const old = all[String(itemId)];
    if (!old) return;
    delete all[String(itemId)];
    await writeMap(all);
    cache.delete(old.ref);
    const store = storage();
    if (store && old.ref) await store.del(old.ref).catch(() => {});
}

/** The picture of an active item: { buffer, type } or null. */
async function readImage(itemId) {
    if (!Number.isInteger(itemId) || itemId <= 0) return null;
    const x = (await imageMap())[String(itemId)];
    if (!x?.ref || !TYPES.some((t) => t.type === x.type)) return null;
    const active = (await pool.query('SELECT 1 FROM samadhan.service_catalog_items WHERE id = $1 AND active', [itemId])).rows.length;
    if (!active) return null;
    let buf = cache.get(x.ref);
    if (!buf) {
        const store = storage();
        if (!store) return null;
        buf = await store.get(safeRef(x.ref)).catch(() => null);
        if (!buf) return null;
        remember(x.ref, buf);
    }
    return { buffer: buf, type: x.type };
}

module.exports = { MAX_BYTES, imageVersions, readImage, removeImage, saveImage, withImages };
