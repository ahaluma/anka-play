// Gemeisterte Skills leave the Fragenkatalog (decided 29.11.: "Ausnehmen mit Auffrischung"), public/offen/skills.js:
//   - sicher for a week (lange), then the next 2 answers right: gemeistert; a wrong one starts the check again;
//   - a gemeistert skill is not in the catalogue (asks) and is never wanted (often 0), but for a Stichprobe now and
//     then (2 to 6 weeks, spread out, 29.11.), only at the highest gemeistert level; right there: out until the
//     next one, the levels below too; wrong: back in the catalogue (wackelt), sicher again after 6 right in a row,
//     and the level below is checked next;
//   - no GameRun asks a question of a gemeistert skill: the pond (placement and run), the meadow, the apple tree,
//     and every other place's plan; a pond whose skills are all gemeistert starts freely and asks nothing.
// Run: node tools/check-katalog.mjs
import * as S from "../public/offen/skills.js";
import * as Owl from "../public/offen/owl.js";
import * as World from "../public/offen/world.js";
import { RUNS } from "../public/offen/runs.js";
import { skillOf } from "../public/offen/questions.js";
import { SKILLS_AT } from "../public/offen/tal.js";
import * as A from "../public/offen/apfel.js";
import * as Wiese from "../public/offen/wiese-welt.js";

let failed = 0;
const check = (ok, t) => ok || (failed++, console.error("FAIL " + t));
const DAY = 864e5;
const T0 = Date.UTC(2026, 0, 1);
function seeded(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const sure = (rec, id, now) => {
  for (let i = 0; i < 20; i++) S.answer(rec, id, true, now);
};
/** Sicher at T0, the week's check passed a week later: gemeistert at T0 + 7 days. */
const master = (rec, id) => {
  sure(rec, id, T0);
  S.answer(rec, id, true, T0 + 7 * DAY);
  S.answer(rec, id, true, T0 + 7 * DAY);
};

// The rule.
{
  const rec = S.valid(null);
  sure(rec, "zaehlen5", T0);
  check(S.stand(rec, "zaehlen5", T0) === "sicher" && S.asks(rec, "zaehlen5", T0), "sicher: still in the catalogue");
  S.answer(rec, "zaehlen5", true, T0 + 3 * DAY);
  check(S.stand(rec, "zaehlen5", T0 + 3 * DAY) === "sicher", "before a week no check counts");
  const W = T0 + 7 * DAY;
  check(S.stand(rec, "zaehlen5", W) === "lange", "a week sicher: lange, the check runs");
  S.answer(rec, "zaehlen5", true, W);
  S.answer(rec, "zaehlen5", false, W);
  S.answer(rec, "zaehlen5", true, W);
  check(S.stand(rec, "zaehlen5", W) === "lange", "a wrong answer starts the check again");
  S.answer(rec, "zaehlen5", true, W);
  check(S.stand(rec, "zaehlen5", W) === "gemeistert", "two right in a row after a week: gemeistert");
  check(!S.asks(rec, "zaehlen5", W) && S.often(rec, "zaehlen5", W) === 0, "gemeistert: out of the catalogue");
  check(S.isSure(rec, "zaehlen5", W) && S.isOpen(rec, "zaehlen10", W), "gemeistert counts as sicher for what builds on it");
  const spot = rec.skills.zaehlen5.spot;
  check(spot >= W + S.SPOT_MIN * DAY && spot <= W + S.SPOT_MAX * DAY, "the Stichprobe is between 2 and 6 weeks later");
  check(!S.asks(rec, "zaehlen5", spot - DAY), "no Stichprobe before its day");
  check(S.asks(rec, "zaehlen5", spot) && S.often(rec, "zaehlen5", spot) === 1, "on its day: one Stichprobe");
  const R = spot;
  S.answer(rec, "zaehlen5", true, R);
  check(S.stand(rec, "zaehlen5", R) === "gemeistert" && !S.asks(rec, "zaehlen5", R + (S.SPOT_MIN - 1) * DAY), "Stichprobe right: out until the next one");
  const F = rec.skills.zaehlen5.spot;
  S.answer(rec, "zaehlen5", false, F);
  check(S.stand(rec, "zaehlen5", F) === "wackelt" && S.asks(rec, "zaehlen5", F) && S.often(rec, "zaehlen5", F) > 0.5, "Auffrischung wrong: back in the catalogue, practised");
  for (let i = 0; i < 5; i++) S.answer(rec, "zaehlen5", true, F);
  check(S.stand(rec, "zaehlen5", F) === "wackelt", "5 right after forgetting: not yet sicher");
  S.answer(rec, "zaehlen5", true, F);
  check(S.stand(rec, "zaehlen5", F) === "sicher", "6 right in a row after forgetting: sicher again");
}

// Stichproben: spread out, and only the highest gemeistert level is checked.
{
  const rec = S.valid(null);
  const ids = ["zaehlen5", "mehr", "gleich", "legen", "stein", "pfeil", "formen", "koerper"];
  for (const id of ids) master(rec, id);
  const days = new Set(ids.map((id) => Math.round((rec.skills[id].spot - T0) / DAY)));
  check(days.size >= 5, "the Stichproben of skills gemeistert together fall on different days");
  master(rec, "zaehlen10");
  const late = T0 + 100 * DAY;
  check(!S.asks(rec, "zaehlen5", late) && S.asks(rec, "zaehlen10", late), "counting to 10 gemeistert: only it is checked, not counting to 5");
  S.answer(rec, "zaehlen10", true, late);
  check(rec.skills.zaehlen5.mastered === late && rec.skills.zaehlen5.spot > late, "right at the higher level: the level below counts as checked too");
  const later = late + 100 * DAY;
  S.answer(rec, "zaehlen10", false, later);
  check(S.stand(rec, "zaehlen10", later) === "wackelt" && S.asks(rec, "zaehlen10", later), "wrong at the higher level: it is practised again");
  check(S.asks(rec, "zaehlen5", later) && S.stand(rec, "zaehlen5", later) === "gemeistert", "and the level below is checked next");
  // Every gemeistert skill is checked within SPOT_MAX days, itself or through its highest level.
  const all = S.valid(null);
  for (const { id } of S.SKILLS) master(all, id);
  const end = T0 + 7 * DAY + S.SPOT_MAX * DAY;
  const top = S.SKILLS.map((k) => k.id).filter((id) => !S.LEVELS.some((c) => c.indexOf(id) >= 0 && c.indexOf(id) < c.length - 1));
  check(top.every((id) => S.asks(all, id, end)), "every highest level comes back within 6 weeks");
}

// The pond: a run never asks a gemeistert skill; everything gemeistert: a free start and no questions.
{
  const now = T0 + 8 * DAY;
  const half = S.valid(null);
  for (const id of ["zaehlen5", "mehr", "gleich", "legen"]) master(half, id);
  const all = S.valid(null);
  for (const id of SKILLS_AT.teich) master(all, id);
  const rnd = seeded(3);
  for (const [rec, name] of [[half, "half"], [all, "all"]])
    for (let e = 0; e < 400; e++) {
      const p = Owl.placement(rec, rnd, now);
      if (name === "all") check(p.kind === "free", `all gemeistert: the pond starts freely (${p.kind})`);
      if (p.kind === "make") check(S.asks(rec, "legen", now), "make while legen is gemeistert");
      if (p.kind === "share" || p.kind === "rest") check(S.asks(rec, "verteilen", now), "share while verteilen is gemeistert");
      const world = World.create();
      world.send({ type: "kommen", n: p.n });
      const a = Math.floor(rnd() * (p.n + 1));
      for (let i = 0; i < p.n; i++) world.send({ type: "huepf", from: "shore", to: i < a ? "rot" : "gruen" });
      const steps = Owl.plan(RUNS.teich, rec, world.state, rnd, now);
      if (name === "all") check(steps.length === 0, `all gemeistert: no questions at the pond (${steps.map((s) => s.q.id)})`);
      for (const { q, p: pp } of steps) check(S.asks(rec, skillOf(q, world.state, pp), now), `the pond asked ${q.id} of a gemeistert skill`);
    }
}

// The meadow and the apple tree.
{
  const now = T0 + 8 * DAY;
  const rnd = seeded(5);
  const rec = S.valid(null);
  for (const id of ["stein", "reihe10", "erster"]) master(rec, id);
  let state = Wiese.empty();
  for (let r = 0; r < 200; r++) {
    const p = Wiese.plan(rec, state, rnd, now);
    for (const st of p.steps) check(S.asks(rec, st.skill, now), `the meadow asked ${st.id} (${st.skill}) while gemeistert`);
  }
  const tree = S.valid(null);
  for (const id of ["legen", "zaehlen5", "zaehlen10", "dazu", "teilen", "rest", "verteilen", "gleich", "mehr"]) master(tree, id);
  for (let r = 0; r < 300; r++) {
    const p = A.plan(tree, rnd, now);
    check(p.fall, "legen gemeistert: the apples fall by themselves, no picking asked");
    check(A.questions(p) === 0, `everything gemeistert at the apple tree: no questions (${A.questions(p)})`);
  }
  // Every skill of the tree stays reachable when the others are gemeistert (29.11.: "rest" was only asked after
  // sharing, so with sharing gemeistert it waited weeks for a Stichprobe of sharing).
  const ALL = ["legen", "zaehlen5", "zaehlen10", "dazu", "teilen", "rest", "verteilen", "gleich", "mehr"];
  for (const left of ["legen", "teilen", "rest", "zaehlen10", "dazu"]) {
    const r = S.valid(null);
    for (const id of ALL) if (id !== left) master(r, id);
    sure(r, left, now);
    let asked = 0;
    for (let i = 0; i < 40; i++) asked += A.plan(r, rnd, now).steps.filter((x) => x.skill === left).length;
    check(asked >= 4, `apple tree: ${left} is the only one left and asked ${asked} times in 40 rounds`);
  }
}

// Every other place: all its skills gemeistert, its plan asks nothing.
for (const [file, place] of [["bach", "bach"], ["hasenhaus", "hasenhaus"], ["huegel", "huegel"], ["spielplatz", "spielplatz"], ["werkstatt", "werkstatt"], ["waldrand", "waldrand"]]) {
  const M = await import(`../public/offen/${file}-welt.js`);
  const now = T0 + 8 * DAY;
  const rec = S.valid(null);
  for (const id of SKILLS_AT[place]) master(rec, id);
  const rnd = seeded(7);
  for (let r = 0; r < 100; r++) {
    let p;
    try {
      p = M.plan(rec, M.empty(), rnd, now);
    } catch {
      continue; // a plan that needs the round's first action is checked in tools/check-offen.mjs
    }
    const asked = (p.steps ?? []).filter((s) => !s.plain);
    check(asked.every((s) => S.asks(rec, s.skill, now)), `${place}: asked a gemeistert skill (${asked.map((s) => s.id)})`);
  }
}

if (failed) process.exit(1);
console.log("ok: gemeisterte Skills leave the Fragenkatalog: the rule, the Stichproben, the pond, the meadow, the apple tree, the other places");
