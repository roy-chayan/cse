// Makes offline-files.js: the list of files the site saves for offline use, each with its fingerprint (SHA-256).
// Run from the project folder after any change to the site, before committing:  node tools/offline.mjs
// tools/check-site.mjs reports when the list is out of date.
import fs from "node:fs";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";

const root = new URL("../", import.meta.url);
const js = dir => fs.readdirSync(new URL(dir, root)).filter(f => f.endsWith(".js")).sort().map(f => dir + f);

export function offlineList() {
  const html = fs.readFileSync(new URL("index.html", root), "utf8");
  // Everything index.html names itself, then what app.js loads only when a page needs it.
  const named = [...html.replace(/<!--[\s\S]*?-->/g, "").matchAll(/ (?:src|href)="([^"#]+)"/g)].map(m => m[1]).filter(u => !/^[a-z]+:/i.test(u));
  const css = [...fs.readFileSync(new URL("style.css", root), "utf8").matchAll(/url\(["']?([^"')#]+)["']?\)/g)].map(m => m[1]).filter(u => !/^[a-z]+:/i.test(u));
  const icons = JSON.parse(fs.readFileSync(new URL("manifest.webmanifest", root), "utf8")).icons.map(i => i.src);
  const paths = [...new Set(["index.html", ...named, ...css, ...icons, ...js("mcq/"), ...js("notes/"), ...js("answers/paper/")])].sort();
  const files = Object.fromEntries(paths.map(p => [p, crypto.createHash("sha256").update(fs.readFileSync(new URL(p, root))).digest("base64")]));
  const version = crypto.createHash("sha256").update(JSON.stringify(files)).digest("hex").slice(0, 12);
  return { count: paths.length, text: `// Made by tools/offline.mjs; don't edit. Every file saved for offline use (see sw.js).\nself.OFFLINE = ${JSON.stringify({ version, files }, null, 1)};\n` };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { count, text } = offlineList();
  fs.writeFileSync(new URL("offline-files.js", root), text);
  console.log(`offline-files.js: ${count} files`);
}
