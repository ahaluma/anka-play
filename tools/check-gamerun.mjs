// The one owl of every place (public/offen/gamerun.js): the same rules for every GameRun.
//   - only skills in the child's Fragenkatalog; questions in the order of the positions; at most `most` per
//     position and `max` per run; filled up to `min` while there is something to fill with; `last` at the end;
//   - a chosen question's events change what later positions see (the plan runs on a copy of the world);
//   - the pond and the meadow plan with it.
// Run: node tools/check-gamerun.mjs
import * as S from "../public/offen/skills.js";
import * as G from "../public/offen/gamerun.js";

let failed = 0;
const check = (ok, t) => ok || (failed++, console.error("FAIL " + t));
function seeded(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
// A tiny world: a counter the questions can raise.
const world = (state = { n: 0 }) => ({ state, send(e) { this.state = { n: this.state.n + e.by }; return true; }, fork() { return world({ ...this.state }); } });
const byId = {
  a: { id: "a", skill: "zaehlen5" },
  b: { id: "b", skill: "mehr" },
  c: { id: "c", skill: "gleich", up: 1 },
  d: { id: "d", skill: "legen", needs: 1 },
  e: { id: "e", skill: "stein" },
};
const run = { positions: [{ id: "eins", questions: ["a", "b"], most: 1 }, { id: "zwei", questions: ["c"], most: 1 }, { id: "drei", questions: ["d", "e"], most: 2 }], min: 3, max: 4 };
const offer = (q, s) => (q.needs && s.n < q.needs ? [] : [{ skill: q.skill, p: null }]);
const events = (q) => (q.up ? [{ by: q.up }] : []);
const now = Date.now();

{
  const rec = S.valid(null);
  let withD = 0;
  for (let i = 0; i < 500; i++) {
    const rnd = seeded(i + 1);
    const steps = G.plan(run, { rec, rnd, now, world: world(), byId, offer, events });
    check(steps.length >= run.min && steps.length <= run.max, `a run of ${steps.length}`);
    check(steps.every((s, k) => k === 0 || steps[k - 1].at <= s.at), "out of the order of the positions");
    for (const pos of run.positions.keys()) check(steps.filter((s) => s.at === pos).length <= run.positions[pos].most, "too many at one position");
    const d = steps.find((s) => s.q.id === "d");
    if (d) withD++, check(steps.some((s) => s.q.id === "c"), "d asked without the event of c before it");
  }
  check(withD > 0, "d never asked");
}
// Gemeistert skills are not asked; with everything gemeistert, no question at all.
{
  const rec = S.valid(null);
  const T0 = now - 9 * 864e5;
  for (const k of ["zaehlen5", "mehr", "gleich", "legen", "stein"]) {
    for (let i = 0; i < 20; i++) S.answer(rec, k, true, T0);
    S.answer(rec, k, true, T0 + 7 * 864e5);
    S.answer(rec, k, true, T0 + 7 * 864e5);
  }
  const at = T0 + 8 * 864e5;
  for (let i = 0; i < 100; i++) check(G.plan(run, { rec, rnd: seeded(i), now: at, world: world(), byId, offer, events }).length === 0, "a gemeistert skill asked");
}
// `last` comes only to fill up, after everything else; `always` follows.
{
  const ids = { x: { id: "x", skill: "zaehlen5" }, y: { id: "y", skill: "mehr" } };
  const r = { positions: [{ id: "p", questions: ["x", "y"], most: 2 }], min: 2, max: 2 };
  const rec = S.valid(null);
  const steps = G.plan(r, { rec, rnd: () => 0.99, now, world: world(), byId: ids, offer: (q) => [{ skill: q.skill, p: null, last: q.id === "x", always: q.id === "y" }] });
  check(steps.length === 2 && steps[1].q.id === "x" ? true : steps.some((s) => s.q.id === "y"), "always taken, last filled");
}

if (failed) process.exit(1);
console.log("ok: one owl for every place: catalogue only, order, most, min and max, planned ahead");
