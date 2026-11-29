// The child's way (public/offen/weg.js): petals, keepsakes and the owl's tip.
//   - every place has a keepsake that is a figure;
//   - a new child is sent to the pond; the tip never names a place that is done, and walks on round the ring;
//   - once a skill was sicher its petal stays, even when the skill wobbles;
//   - a place is done exactly when all its skills were sicher once; with everything learned there is no tip,
//     unless a week's check or a Stichprobe is due; the end comes once every skill was gemeistert;
//   - the daily play time: minutes by age, extra time once a day, a new day starts fresh, no limit.
// Run: node tools/check-weg.mjs
import * as Weg from "../public/offen/weg.js";
import { SKILLS_AT } from "../public/offen/tal.js";
import { PLACES } from "../public/offen/places.js";
import { valid, answer, isRand, MERGED } from "../public/offen/skills.js";
import { readFileSync } from "node:fs";

let failed = 0;
const check = (ok, t) => ok || (failed++, console.error("FAIL " + t));
const figures = readFileSync(new URL("../public/offen/figures.js", import.meta.url), "utf8");
for (const p of PLACES) check(Weg.KEEPSAKES[p.id] && figures.includes(`id="fig-${Weg.KEEPSAKES[p.id]}"`), `keepsake of ${p.id}`);

const sure = (rec, id) => {
  for (let i = 0; i < 20; i++) answer(rec, id, true);
};
let rec = valid(null);
check(Weg.tip(rec)?.place === "teich" && Weg.tip(rec).why === "start", "a new child starts at the pond");
answer(rec, "zaehlen5", true);
const t1 = Weg.tip(rec, "teich");
check(t1.place !== "teich" && t1.why === "besuch", `after the pond the owl suggests a new place (${t1.place} ${t1.why})`);

// Learn the garden: done, keepsake, no tip to the garden any more.
sure(rec, "pfeil");
check(Weg.growth(rec).find((g) => g.id === "garten").fresh, "pfeilweg opened: something new in the garden");
check(Weg.tip(rec, "teich").why === "neu", "the owl points to what is new");
sure(rec, "pfeilweg");
check(!Weg.growth(rec).find((g) => g.id === "garten").done, "the garden is done before the growing carrot");
for (const id of ["vorher", "tageszeit", "dauer", "muster2", "muster3"]) sure(rec, id);
check(!Weg.growth(rec).find((g) => g.id === "garten").done, "the garden is done before the clapping");
sure(rec, "rhythmus");
const garten = Weg.growth(rec).find((g) => g.id === "garten");
// Rand skills (yesterday and tomorrow, the week, …) do not count for the keepsake (decided 29.11.).
check(garten.done && garten.learned === 8 && garten.total === 8, `the garden is done without its Rand skills (${garten.learned} of ${garten.total})`);
check(Weg.doneWith(rec, "vorher").includes("garten"), "doneWith names the garden");
for (let i = 0; i < 300; i++) check(Weg.tip(rec, PLACES[i % PLACES.length].id)?.place !== "garten", "no tip to a done place");
// A wobble does not take the petal away.
for (let i = 0; i < 6; i++) answer(rec, "pfeil", false);
check(Weg.growth(rec).find((g) => g.id === "garten").learned === 8, "a petal stays when the skill wobbles");

// Everything learned: every place done, no tip.
rec = valid(null);
for (const ids of Object.values(SKILLS_AT)) for (const id of ids) sure(rec, id);
check(Weg.growth(rec).every((g) => g.done), "all places done");
check(Weg.tip(rec, "teich") === null, "no tip once everything is learned");
// Review, 29.11.: the end comes once every skill is gemeistert, and the owl leads to the checks that are due.
const DAY = 864e5;
const week = Date.now() + 8 * DAY;
check(!Weg.allMastered(rec), "sicher everywhere is not the end yet: the week's checks are still to come");
const t2 = Weg.tip(rec, "teich", week);
check(t2 && t2.why === "ueben", "a week later the owl leads to a week's check");
for (const ids of Object.values(SKILLS_AT)) for (const id of ids) if (!isRand(id)) answer(rec, id, true, week), answer(rec, id, true, week);
check(Weg.allMastered(rec), "every week's check passed, Rand left out: the end");
// A week's check of a Rand skill that is due still leads there; once passed, nothing is due.
for (const ids of Object.values(SKILLS_AT)) for (const id of ids) if (isRand(id)) answer(rec, id, true, week), answer(rec, id, true, week);
check(Weg.tip(rec, "teich", week) === null, "nothing due: no tip");
const late = week + 50 * DAY;
check(Weg.tip(rec, "teich", late)?.why === "ueben", "a Stichprobe is due: the owl leads there");

// Merged skills (29.11.): the old id's progress goes to the new one, the further of the two wins.
{
  const old = valid(null);
  for (let i = 0; i < 20; i++) answer(old, "ablauf", true);
  answer(old, "vorher", false);
  const r = valid(JSON.parse(JSON.stringify(old)));
  check(!r.skills.ablauf && r.skills.vorher?.wasSure && MERGED.ablauf === "vorher", "ablauf went into vorher, with its progress");
}

// The daily play time (public/engine/spielzeit.js), on a stand-in for the browser's storage.
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const Z = await import("../public/engine/spielzeit.js");
const small = { id: "a", age: 4 };
const big = { id: "b", age: 8 };
check(Z.minutes(small) === 20 && Z.minutes(big) === 30 && Z.minutes(null) === 20, "by age: 20 minutes under 6, 30 from 6, a guest like under 6");
check(Z.extraStep(small) === 15 && Z.extraStep(big) === 30, "extra: 15 minutes under 6, 30 from 6");
const day = "2026-11-29";
Z.tick(small, 19 * 60000, day);
check(!Z.isUp(small, day), "19 of 20 minutes: not up");
Z.tick(small, 60000, day);
check(Z.isUp(small, day), "20 of 20 minutes: up");
check(Z.giveExtra(small, day) && !Z.giveExtra(small, day), "extra time once a day");
check(!Z.isUp(small, day) && Z.left(small, day) === 15 * 60000, "extra time gives 15 more minutes");
check(Z.played(small, "2026-11-30") === 0 && !Z.isUp(small, "2026-11-30") && Z.extraToday(small, "2026-11-30") === 0, "a new day starts fresh");
Z.setMinutes(big, 0);
Z.tick(big, 999 * 60000, day);
check(!Z.isUp(big, day) && Z.left(big, day) === Infinity, "no limit");
Z.setMinutes(big, null);
check(Z.minutes(big) === 30 && Z.isUp(big, day), "back to by age");

if (failed) process.exit(1);
console.log(`ok: the child's way: ${PLACES.length} places with keepsakes, tips, petals; the daily play time`);
