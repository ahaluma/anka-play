// The child's way (public/offen/weg.js): petals, keepsakes and the owl's tip.
//   - every place has a keepsake that is a figure;
//   - a new child is sent to the pond; the tip never names a place that is done, and walks on round the ring;
//   - once a skill was sicher its petal stays, even when the skill wobbles;
//   - a place is done exactly when all its skills were sicher once; with everything learned there is no tip.
// Run: node tools/check-weg.mjs
import * as Weg from "../public/offen/weg.js";
import { SKILLS_AT } from "../public/offen/tal.js";
import { PLACES } from "../public/offen/places.js";
import { valid, answer } from "../public/offen/skills.js";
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
const garten = Weg.growth(rec).find((g) => g.id === "garten");
check(garten.done && garten.learned === 2, "the garden is done");
check(Weg.doneWith(rec, "pfeilweg").includes("garten"), "doneWith names the garden");
for (let i = 0; i < 300; i++) check(Weg.tip(rec, PLACES[i % PLACES.length].id)?.place !== "garten", "no tip to a done place");
// A wobble does not take the petal away.
for (let i = 0; i < 6; i++) answer(rec, "pfeil", false);
check(Weg.growth(rec).find((g) => g.id === "garten").learned === 2, "a petal stays when the skill wobbles");

// Everything learned: every place done, no tip.
rec = valid(null);
for (const ids of Object.values(SKILLS_AT)) for (const id of ids) sure(rec, id);
check(Weg.growth(rec).every((g) => g.done), "all places done");
check(Weg.tip(rec, "teich") === null, "no tip once everything is learned");

if (failed) process.exit(1);
console.log(`ok: the child's way: ${PLACES.length} places with keepsakes, tips, petals`);
