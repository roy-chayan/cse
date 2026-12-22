/* Offline use. The browser runs this file in the background once app.js has registered it (see OFFLINE there).
   It keeps a copy of the whole site, so every page opens without internet.
     - With internet, files come from the network first, so readers always see the newest version.
     - With no internet, or when the network takes longer than WAIT, the saved copy is used.
   offline-files.js lists every file and its fingerprint; it is made by tools/offline.mjs. When that list changes,
   the browser installs again and downloads only the files that changed. */
"use strict";
importScripts("offline-files.js");   // sets OFFLINE = { version, files: { path: sha256 } }

// Cache names are shared with the other sites on this address, so only names starting with "khata-" are touched.
const PREFIX = "khata-site-", CACHE = PREFIX + OFFLINE.version, FONTS = "khata-fonts";
const RECORD = "__files";            // saved last in each cache: which fingerprint each saved file has
const WAIT = 3000;
const SCOPE = self.registration.scope;
const at = path => new URL(path, SCOPE).href;

self.addEventListener("install", e => {
  e.waitUntil(Promise.all([saveSite(), saveFonts().catch(() => {})]).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});

async function saveSite() {
  // Complete copies from earlier versions: a file with the same fingerprint is copied, not downloaded.
  const old = [];
  for (const name of await caches.keys()) {
    if (!name.startsWith(PREFIX)) continue;
    const c = await caches.open(name), rec = await c.match(at(RECORD));
    if (rec) old.push({ c, files: await rec.json() });
  }
  const cache = await caches.open(CACHE), saved = {};
  await Promise.all(Object.entries(OFFLINE.files).map(async ([path, hash]) => {
    for (const o of old) {
      const hit = o.files[path] === hash && await o.c.match(at(path));
      if (hit) { await cache.put(at(path), hit); saved[path] = hash; return; }
    }
    let res;
    try { res = await fetch(at(path), { cache: "no-cache", integrity: "sha256-" + hash }); saved[path] = hash; }
    catch (err) {                    // the list is out of date for this file: keep what the server has, and fetch it again next version
      res = await fetch(at(path), { cache: "no-cache" }); saved[path] = "";
    }
    if (!res.ok) throw new Error(`${path}: ${res.status}`);   // the install fails and is tried again on a later visit
    await cache.put(at(path), res);
  }));
  await cache.put(at(RECORD), new Response(JSON.stringify(saved)));
}

/* Google Fonts: the style sheet index.html links to, and the font files it names (not the Cyrillic ones). */
async function saveFonts() {
  const cache = await caches.open(FONTS);
  const page = await (await fetch(at("index.html"))).text();
  const link = page.match(/href="(https:\/\/fonts\.googleapis\.com\/css2[^"]+)"/);
  if (!link) return;
  const href = link[1].replace(/&amp;/g, "&"), res = await fetch(href);
  if (!res.ok) return;
  const css = await res.clone().text();
  const urls = css.split("/*").filter(s => !/^ (cyrillic|vietnamese)/.test(s)).flatMap(s => [...s.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]));
  await Promise.all(urls.map(async u => { if (!await cache.match(u)) await cache.add(u); }));
  await cache.put(href, res);
  for (const r of await cache.keys()) if (r.url !== href && !urls.includes(r.url)) await cache.delete(r);
}

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") return e.respondWith(font(req));
  if (!url.href.startsWith(SCOPE)) return;
  const path = url.pathname.slice(new URL(SCOPE).pathname.length) || "index.html";
  if (path in OFFLINE.files) e.respondWith(site(req, path));
});

async function font(req) {
  const hit = await (await caches.open(FONTS)).match(req.url);
  return hit || fetch(req);
}

let stalledUntil = 0;                // after one file times out, the next ones don't each wait again
async function site(req, path) {
  const hit = await (await caches.open(CACHE)).match(at(path));
  if (!hit) return fetch(req);
  if (!navigator.onLine || Date.now() < stalledUntil) return hit;
  const network = fetch(req).then(r => (r.status >= 500 ? hit : r), () => hit);
  let timer;
  const late = new Promise(done => { timer = setTimeout(() => { stalledUntil = Date.now() + 20000; done(hit); }, WAIT); });
  return Promise.race([network, late]).finally(() => clearTimeout(timer));
}
