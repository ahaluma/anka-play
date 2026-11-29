// Checks the parents' page (public/eltern/) without a browser:
//   - every skill of the Tal is listed under at least one place, and every place of the ring is in the report
//     with its name, a sentence on what happens there and a name for each of its skills;
//   - the report of a child: an empty record shows nothing played; answers count at every place that practises
//     the skill, but once in the totals; the stars are the record's;
//   - the memory levels: only tables played, 1-based, never above the table's top;
//   - the backup: a packed file unpacks to the same entries; anything else, or a think-lab file, is refused.
// Run: node tools/check-eltern.mjs

import * as S from "../public/offen/skills.js";
import { PLACES } from "../public/offen/places.js";
import { SKILLS_AT } from "../public/offen/tal.js";
import { TABLES, LADDERS } from "../public/memory/deck.js";
import { progress, memoryLevels } from "../public/eltern/report.js";
import * as backup from "../public/engine/backup.js";
import E from "../public/eltern/lang/de.js";
import O from "../public/offen/lang/de.js";

let failed = 0;
const check = (ok, text) => {
  if (!ok) {
    failed++;
    console.error("FAIL " + text);
  }
};

// ---- Every skill has a place, every place its texts.
const listed = new Set(Object.values(SKILLS_AT).flat());
for (const k of S.SKILLS) check(listed.has(k.id), `${k.id} is under no place`);
for (const id of listed) check(S.SKILLS.some((k) => k.id === id), `${id} is listed but not a skill`);
for (const p of PLACES) {
  check(SKILLS_AT[p.id]?.length, `${p.id} has no skills listed`);
  check(O.places[p.id], `${p.id} has no name`);
  check(E.about[p.id], `${p.id} has no sentence for parents`);
  for (const k of SKILLS_AT[p.id] ?? []) check(E.skills[k], `no parents' name for ${k}`);
}
check(E.about.memory, "the memory world has no sentence for parents");

// ---- The report.
{
  const empty = progress(S.valid(null));
  check(empty.places.length === PLACES.length && empty.places.every((p) => !p.played && p.sure === 0), "an empty record shows something played");
  check(empty.answers === 0 && empty.stars === 0 && empty.skills === S.SKILLS.length, "an empty record has answers, stars or the wrong number of skills");

  const rec = S.valid(null);
  const t0 = Date.UTC(2026, 10, 1);
  for (let i = 0; i < 20; i++) S.answer(rec, "zaehlen5", true, t0); // sicher, practised at the pond and the apple tree
  S.answer(rec, "pfeil", false, t0);
  const r = progress(rec, t0);
  const at = (id) => r.places.find((p) => p.id === id);
  check(at("teich").played && at("teich").sure === 1, "the pond does not show zaehlen5 sicher");
  check(at("apfelbaum").played && at("apfelbaum").sure === 1, "the apple tree does not show zaehlen5, learnt at the pond");
  check(at("garten").played && at("garten").sure === 0, "the garden does not show its wrong answer");
  check(!at("wiese").played, "the meadow shows something played");
  check(r.sure === 1 && r.answers === 21 && r.stars === 20, `totals wrong: ${JSON.stringify({ sure: r.sure, answers: r.answers, stars: r.stars })}`);
  const line = at("teich").skills.find((s) => s.id === "zaehlen5");
  check(line.right === 20 && line.lastRight === 20 && line.lastN === 20 && line.stand === "sicher", "the line of zaehlen5 is wrong");
}

// ---- Memory levels.
{
  check(memoryLevels(null).length === 0, "memory without a record shows tables");
  const m = memoryLevels({ zahlen: 0, rechnen: LADDERS.rechnen.length - 1, junk: 3 });
  check(m.length === 2 && m[0].id === "zahlen" && m[0].level === 1, "memory: the first level is not 1");
  check(m.every((x) => TABLES.includes(x.id) && x.level <= x.of), "memory: a level above the top");
}

// ---- The backup.
{
  const data = { "anka:profiles": JSON.stringify({ v: 1, kids: [] }), "anka:offen:k1": JSON.stringify({ stars: 3 }) };
  const file = JSON.parse(JSON.stringify(backup.pack(data, "2026-11-29")));
  check(JSON.stringify(backup.unpack(file).data) === JSON.stringify(data), "a backup does not unpack to what was packed");
  check(backup.unpack(null).error === "bad" && backup.unpack({ data: {} }).error === "bad", "a bad file is taken");
  check(backup.unpack({ app: "AnkaPlay", format: "anka", v: 1, data: { "other:x": "1" } }).error === "bad", "a file with foreign keys is taken");
  check(backup.unpack({ data: { "thinklab:x": "1" } }).error === "thinklab", "a think-lab file is not recognised");
  // read() and write() on a stand-in storage: the language stays when the file has none.
  const mem = new Map([["anka:lang", '"ne"'], ["anka:old", "1"], ["other", "x"]]);
  const storage = {
    get length() { return mem.size; },
    key: (i) => [...mem.keys()][i] ?? null,
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => mem.set(k, v),
    removeItem: (k) => mem.delete(k),
  };
  backup.write(data, storage);
  check(mem.get("anka:lang") === '"ne"' && !mem.has("anka:old") && mem.get("other") === "x" && mem.get("anka:offen:k1") === data["anka:offen:k1"], "write() does not replace only AnkaPlay's entries");
}

if (failed) {
  console.error(`${failed} check(s) failed`);
  process.exit(1);
}
console.log(`ok: parents' page: ${PLACES.length} places, ${S.SKILLS.length} skills, memory levels, backup`);
