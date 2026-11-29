// The offline list: public/sw.js keeps a copy of every file of the site on the phone, so AnkaPlay works without
// a connection after the first visit. Its list of files (FILES) is written by this tool. A new, moved or removed
// file means: run it with --write. (No version stamp any more: the app asks the worker to refresh its copies at
// every start, so changing a file does not change sw.js, and parallel pull requests no longer conflict there.)
//
//   node tools/check-offline.mjs           checks that sw.js lists every file
//   node tools/check-offline.mjs --write   writes the list into sw.js

import { readFile, writeFile, readdir } from "node:fs/promises";
import { join, relative } from "node:path";

const root = new URL("../public/", import.meta.url).pathname;
const swPath = join(root, "sw.js");
const SKIP = new Set(["sw.js", "_headers"]);

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

const files = (await walk(root)).map((p) => relative(root, p).split("\\").join("/")).filter((f) => !SKIP.has(f) && !f.endsWith(".md")).sort();
// A page is asked for by its folder ("/datenschutz/"), never as ".../index.html" (Cloudflare redirects that).
const urls = files.map((f) => "/" + f.replace(/(^|\/)index\.html$/, "$1"));

const sw = await readFile(swPath, "utf8");
const list = `const FILES = [\n${urls.map((u) => `  ${JSON.stringify(u)},`).join("\n")}\n];`;
const want = sw.replace(/const FILES = \[[\s\S]*?\n\];/, list);

if (process.argv.includes("--write")) {
  await writeFile(swPath, want);
  console.log(`sw.js: ${urls.length} files.`);
} else if (want !== sw) {
  console.log("PROBLEM: sw.js is not up to date with the files in public/. Run: node tools/check-offline.mjs --write");
  process.exit(1);
} else {
  if (/VERSION/.test(sw.replace(/^\/\/.*$/gm, ""))) {
    console.log("PROBLEM: sw.js has a version stamp again; it makes parallel pull requests conflict.");
    process.exit(1);
  }
  console.log(`sw.js keeps all ${urls.length} files for offline play.`);
}
