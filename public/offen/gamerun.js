// One owl for every place (the plan "Orte nach Fragenkatalog und GameRun", step 1). A place gives its GameRun as
// data (positions in order, at most `most` questions each, `min` to `max` questions in all) and its Fragenkatalog
// (questions that offer themselves for the scene); this planner chooses the questions of one run with the same
// rules everywhere:
//
//   - only skills in the child's Fragenkatalog (skills.js asks): open, not gemeistert, or a Stichprobe due;
//   - per position, each question that fits comes with the chance of its skill's stand (often(): practised
//     almost always, sicher about every fourth run, gemeistert only for its Stichprobe), times its own chance;
//   - the owl plays the run ahead on a copy of the world: a chosen question's events change what later positions
//     see (a frog hops over, the pads are made fair);
//   - a run is filled up to `min` only with skills being practised (an empty run takes one other question) and cut
//     at `max` (the most needed kept, or with `cut: "first"` the first positions); the questions stay in the order of the positions.
//
// What makes a place different is in its data: how a question offers itself (`offer`), not in its own planner.
// Pure: a chance source `rnd` (0 to 1) and `now` come in, so the checks can play thousands of runs.

import { stand, often, asks } from "./skills.js";

const DRAN = ["neu", "uebt", "wackelt"];
export const dran = (rec, id, now = Date.now()) => DRAN.includes(stand(rec, id, now));

/**
 * Plan one run.
 *   run     { positions: [{ id, questions: [id], most }], min, max, shuffle? }   shuffle: questions of a position
 *           in a new order each run (otherwise in the order given)
 *   o.rec   the child's record; o.rnd, o.now
 *   o.world a world with `state`, `send(e)` and `fork()`; it is not changed (the plan runs on a fork)
 *   o.offer (q, state, chosen, at) => [{ skill, p, chance?, always?, last?, free? }]: how the question would be
 *           asked in this scene; empty: it does not fit. `free`: not a question but a scene step (skill null),
 *           always taken and not counted. `always`: taken whenever its skill is in the catalogue (it
 *           follows another question); `last`: filled up with only when nothing else is left. Entries of one offer are taken together ("Wie viele?" on both pads).
 *           `chosen` so far, so a question can follow another (the total after one pad was counted).
 *   o.byId  the catalogue by id
 *   o.events (q, state, p) => events the question sends before it is asked; played on the copy of the world
 * Returns [{ q, skill, p, at }] in the order of the positions.
 */
export function plan(run, o) {
  const { rec, rnd = Math.random, now = Date.now() } = o;
  const ahead = o.world.fork();
  const chosen = [];
  const spare = [];
  const scene = [];
  const order = (ids) => {
    if (!run.shuffle) return ids;
    const a = [...ids];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  run.positions.forEach((pos, at) => {
    let here = 0;
    for (const id of order(pos.questions)) {
      if (here >= pos.most) break;
      const q = o.byId[id];
      const all = o.offer(q, ahead.state, chosen, at) ?? [];
      // A scene step (`free`): something the world does at this position, no question (the wind shakes the
      // apples down). Always taken, not counted for most, min or max.
      if (all.length && all.every((c) => c.free)) {
        for (const c of all) {
          scene.push({ q, skill: null, p: c.p, at });
          for (const e of o.events?.(q, ahead.state, c.p) ?? []) ahead.send(e);
        }
        continue;
      }
      const offered = all.filter((c) => c.skill && asks(rec, c.skill, now));
      if (!offered.length) continue;
      const need = Math.max(...offered.map((c) => often(rec, c.skill, now))) + rnd() * 0.2;
      const take = offered.map((c) => ({ q, skill: c.skill, p: c.p, at, need, last: !!c.last }));
      const chance = offered[0].chance ?? 1;
      if (offered[0].always || rnd() < often(rec, offered[0].skill, now) * chance) {
        for (const c of take.slice(0, pos.most - here)) {
          chosen.push(c);
          here++;
          for (const e of o.events?.(q, ahead.state, c.p) ?? []) ahead.send(e);
        }
      } else spare.push(...take);
    }
  });
  // Fill up to min only with skills being practised (the main goal, 29.11.: a question about what the child can
  // already do costs time and helps nothing; it may even shake a sicher skill). Not enough of them: the run is
  // shorter. Only an empty run takes one other question, so a round never passes without one (the week's check
  // of a sicher skill needs answers too); the ones marked `last` only then.
  const room = (c) => chosen.filter((x) => x.at === c.at).length < run.positions[c.at].most;
  const same = (a, b) => a.q === b.q && a.p === b.p;
  while (chosen.length < run.min) {
    const left = spare.filter((c) => !chosen.some((x) => same(x, c)) && room(c));
    const practised = left.filter((c) => dran(rec, c.skill, now));
    const needed = practised.some((c) => !c.last) ? practised.filter((c) => !c.last) : practised;
    if (needed.length) {
      chosen.push(needed[Math.floor(rnd() * needed.length)]);
      continue;
    }
    if (!chosen.length && left.length) {
      const others = left.filter((c) => !c.last);
      const from = others.length ? others : left;
      chosen.push(from[Math.floor(rnd() * from.length)]);
    }
    break;
  }
  // At most max: the most needed are kept, then back into the order of the positions.
  const kept = run.cut === "first" ? [...chosen].sort((a, b) => a.at - b.at).slice(0, run.max) : [...chosen].sort((a, b) => b.need - a.need).slice(0, run.max);
  return [...kept, ...scene].sort((a, b) => a.at - b.at || chosen.indexOf(a) - chosen.indexOf(b)).map(({ q, skill, p, at }) => ({ q, skill, p, at }));
}

/** One of `ids`, weighted by how often each should come now (a question that can count for several skills). */
export function weighted(rec, ids, rnd = Math.random, now = Date.now()) {
  const weights = ids.map((id) => often(rec, id, now) + 0.02);
  let r = rnd() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ids.length; i++) if ((r -= weights[i]) < 0) return ids[i];
  return ids.at(-1);
}
