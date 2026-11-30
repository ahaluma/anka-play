// The garden of the open Tal (#/garten) as a simulated world, the same way as the pond and the meadow: the state,
// the events that change it, the question catalogue and the loop, all in one file. Pure, no screen: garten.js
// draws it, tools/check-offen.mjs plays it in Node.
//
// The skills here are new in the Tal: directions and ways, an early step into planning and programming. Not
// counting or comparing amounts (the picnic), not the order of numbers (the playground): here the child reads an
// arrow, then a way of several arrows, ahead.
//
// The game is a loop (asked for 28.11.): a garden of 4 × 4 beds, a mole under it.
//   1. A carrot grows on a bed (seen, not said: the picture shows it).
//      About every second time a guess comes right away: a plan of arrows lies down, "Kommt der Maulwurf genau bei
//      der Karotte raus?" or "In welchem Beet kommt der Maulwurf raus?", and he digs it. If he lands on the carrot,
//      he eats it and the child does not need to steer.
//   2. "Hilf dem Maulwurf zur Karotte!": the child steers the mole to it with four arrow buttons. That is free and cannot be wrong: at the edge he
//      bumps and stays, and the child steers on until he is there. He eats the carrot.
//   3. One or two guesses: a plan of arrows lies by the garden, "In welchem Beet kommt der Maulwurf raus?", then
//      he digs it. Each guess starts where the one before left him.
//   Then the next carrot, on another bed, from where the mole is now.
// So every question's state comes from a change of the state before: the child's steering, or the owl's plan.
//
// Now and then the carrot grows where the child sees it (moved here from the meadow, 29.11.): a seed goes into the
// bed, a sprout comes up, then the carrot. Right after a step: "Was war vorher?" or "Was kommt danach?" (three
// pictures), or, once the carrot is grown, "Leg die Bilder so hin, wie es passiert ist!". Then the child steers.
//
// State:
//   n        the garden is n × n beds (4)
//   maul     where the mole is: { x, y } (x from the left, y from the top), or null before he came
//   karotte  the bed of the carrot: { x, y }, or null
//   stufe    how far the carrot has grown: 1 seed, 2 sprout, 3 carrot (only a grown carrot can be eaten)
//   zettel   the mole's plan, a row of arrows: ["rechts", "hoch", …], or null
//   spur     the arrows of the steps the child steered since the carrot grew (asked for 28.11.): steering →, →
//            leaves the trail → → on the paper, so the child's own moves are written as arrows
// Events:
//   { type: "auftauchen", x, y }    the mole comes up at a bed (the first time)
//   { type: "wachsen", x, y }       a carrot grows on a bed (not where the mole is; one at a time)
//   { type: "graben", dir }         the mole digs one bed on: hoch | runter | links | rechts (refused at the edge);
//                                   the step is written on the trail
//   { type: "saeen", x, y }         a seed goes into a bed (where a carrot will grow)
//   { type: "spriessen" }           the seed grows one step: sprout, then carrot
//   { type: "fressen" }             the mole is on the carrot's bed and eats the grown carrot
//   { type: "zettel", pfeile }      a plan of 1 to 6 arrows lies by the garden
//   { type: "ablaufen" }            the mole digs the plan, arrow by arrow; an arrow over the edge: he bumps, stays
//   { type: "weglegen" }            the plan is put away

import { isOpen, often, asks, stand } from "./skills.js";
import * as GameRun from "./gamerun.js";

export const N = 4;
export const DIRS = { hoch: [0, -1], runter: [0, 1], links: [-1, 0], rechts: [1, 0] };
export const DIR_IDS = Object.keys(DIRS);
const BACK = { hoch: "runter", runter: "hoch", links: "rechts", rechts: "links" };
/** The skills of the garden, in the order the parents' page shows them. */
export const SKILLS = ["pfeil", "pfeilweg", "vorher", "linksrechts"];
/** How a carrot grows, one picture per step. */
export const STUFEN = ["samen", "keim", "karotte"];

const between = (rnd, lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
const wasSure = (rec, id) => !!rec.skills[id]?.wasSure;
const answers = (rec, id) => (rec.skills[id] ? rec.skills[id].right + rec.skills[id].wrong : 0);

export const key = (c) => `${c.x},${c.y}`;
const inside = (s, c) => Number.isInteger(c.x) && Number.isInteger(c.y) && c.x >= 0 && c.y >= 0 && c.x < s.n && c.y < s.n;
const step = (c, dir) => ({ x: c.x + DIRS[dir][0], y: c.y + DIRS[dir][1] });
const same = (a, b) => !!a && !!b && a.x === b.x && a.y === b.y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** Where a plan leads from c, arrow by arrow; an arrow over the edge is a bump (he stays). Every bed on the way. */
export function walk(s, from, pfeile) {
  const way = [from];
  let c = from;
  for (const d of pfeile) {
    const nxt = step(c, d);
    if (inside(s, nxt)) c = nxt;
    way.push(c);
  }
  return way;
}

export const empty = () => ({ n: N, maul: null, karotte: null, stufe: 0, zettel: null, spur: [] });

const RULES = {
  auftauchen: (s, e) => (inside(s, e) && !s.maul ? { ...s, maul: { x: e.x, y: e.y } } : null),
  wachsen: (s, e) => (inside(s, e) && !s.karotte && !same(s.maul, e) ? { ...s, karotte: { x: e.x, y: e.y }, stufe: 3, spur: [] } : null),
  saeen: (s, e) => (inside(s, e) && !s.karotte && !same(s.maul, e) ? { ...s, karotte: { x: e.x, y: e.y }, stufe: 1, spur: [] } : null),
  spriessen: (s) => (s.karotte && s.stufe < 3 ? { ...s, stufe: s.stufe + 1 } : null),
  graben: (s, e) => {
    if (!s.maul || !DIRS[e.dir]) return null;
    const c = step(s.maul, e.dir);
    return inside(s, c) ? { ...s, maul: c, spur: [...(s.spur ?? []), e.dir] } : null;
  },
  fressen: (s) => (same(s.maul, s.karotte) && (s.stufe ?? 3) === 3 ? { ...s, karotte: null, stufe: 0 } : null),
  zettel: (s, e) => (Array.isArray(e.pfeile) && e.pfeile.length >= 1 && e.pfeile.length <= 6 && e.pfeile.every((d) => DIRS[d]) ? { ...s, zettel: [...e.pfeile], spur: [] } : null),
  ablaufen: (s) => (s.maul && s.zettel ? { ...s, maul: walk(s, s.maul, s.zettel).at(-1) } : null),
  weglegen: (s) => (s.zettel ? { ...s, zettel: null } : null),
};

/** The state after an event, or null when it cannot happen. Pure. */
export function next(state, event) {
  const rule = RULES[event.type];
  return rule ? rule(state, event) : null;
}

/** A world with a state and listeners that hear each change. */
export function create(state = empty()) {
  const listeners = [];
  const w = {
    state: structuredClone(state),
    send(event) {
      const s = next(w.state, event);
      if (!s) return false;
      w.state = s;
      for (const f of listeners) f(event, w.state);
      return true;
    },
    on(f) {
      listeners.push(f);
    },
    fork: () => create(w.state),
  };
  return w;
}

const can = (s, c) => DIR_IDS.filter((d) => inside(s, step(c, d)));
/** A random way of `len` arrows from c inside the garden, never straight back, not ending where it began. */
function randomWay(s, from, len, rnd) {
  for (let t = 0; t < 60; t++) {
    const way = [];
    let c = from;
    for (let i = 0; i < len; i++) {
      const d = pick(rnd, can(s, c).filter((x) => x !== BACK[way.at(-1)]));
      way.push(d);
      c = step(c, d);
    }
    if (!same(c, from)) return way;
  }
  return null;
}

// ---- The question catalogue: the guesses ----------------------------------------------------------------------
//   id       unique name
//   skill    the skill it counts for
//   params   (s, rnd, ctx) => p: the plan of arrows, chosen on the world as it is then (null: does not fit)
//   events   (s, p) => what happens first, so the state the question asks about is there: the plan lies down
//   answer   (s) => the right answer, read from the world after `events`
//   after    (s) => what the world does once it is answered: the mole digs the plan (and eats the carrot if he
//            comes out on it), the plan is put away
//   form     beet: tap a bed | janein: tick or cross
const plan = (s, p) => [{ type: "zettel", pfeile: p.pfeile }];
const end = (s) => walk(s, s.maul, s.zettel).at(-1);
const dig = (s) => [{ type: "ablaufen" }, ...(same(end(s), s.karotte) ? [{ type: "fressen" }] : []), { type: "weglegen" }];
/** How many arrows a way has: two at first, two or three after ten answers, three or four once it is sicher. */
const wayLength = (ctx, rnd) => (ctx.sure("pfeilweg") ? between(rnd, 3, 4) : ctx.answers("pfeilweg") >= 10 ? between(rnd, 2, 3) : 2);
/** A shortest way from a to b, first one direction, then the other (which first, by chance). */
export function shortest(a, b, rnd = Math.random) {
  const xs = Array.from({ length: Math.abs(b.x - a.x) }, () => (b.x > a.x ? "rechts" : "links"));
  const ys = Array.from({ length: Math.abs(b.y - a.y) }, () => (b.y > a.y ? "runter" : "hoch"));
  return rnd() < 0.5 ? [...xs, ...ys] : [...ys, ...xs];
}
const stays = (s, from, pfeile) => walk(s, from, pfeile).every((c, i, way) => i === 0 || !same(c, way[i - 1]));

export const QUESTIONS = [
  // One arrow: "In welchem Beet kommt der Maulwurf raus?"
  { id: "ein-pfeil", skill: "pfeil", params: (s, rnd) => ({ pfeile: [pick(rnd, can(s, s.maul))] }), events: plan, answer: (s) => key(end(s)), after: dig, form: "beet" },
  // A way of arrows: "In welchem Beet kommt der Maulwurf raus?"
  {
    id: "weg-wo",
    skill: "pfeilweg",
    params: (s, rnd, ctx) => {
      const pfeile = randomWay(s, s.maul, wayLength(ctx, rnd), rnd);
      return pfeile && { pfeile };
    },
    events: plan,
    answer: (s) => key(end(s)),
    after: dig,
    form: "beet",
  },
  // Right after a carrot grew (asked for 28.11.): a way of arrows lies down, "Kommt der Maulwurf genau bei der
  // Karotte raus?" Half the time it is the way there, half the time one arrow is different and he misses it.
  {
    id: "trifft",
    skill: "pfeilweg",
    params: (s, rnd, ctx) => {
      if (!s.karotte || dist(s.maul, s.karotte) > wayLength(ctx, () => 0.999)) return null;
      const way = shortest(s.maul, s.karotte, rnd);
      if (rnd() < 0.5) return { pfeile: way };
      for (let t = 0; t < 30; t++) {
        const i = between(rnd, 0, way.length - 1);
        const miss = way.map((d, j) => (j === i ? pick(rnd, DIR_IDS.filter((x) => x !== d)) : d));
        const last = walk(s, s.maul, miss).at(-1);
        if (stays(s, s.maul, miss) && !same(last, s.karotte) && !same(last, s.maul)) return { pfeile: miss };
      }
      return null;
    },
    events: plan,
    answer: (s) => (same(end(s), s.karotte) ? "ja" : "nein"),
    after: dig,
    form: "janein",
  },
];
// The carrot grows (form pic: tap one of three pictures; order: tap the three in the order it happened). Each
// starts with the seed going into the bed the carrot would have grown on; `after` lets it grow to the end.
const sow = (s, p) => [{ type: "saeen", x: p.x, y: p.y }];
const grow = (n) => Array.from({ length: n }, () => ({ type: "spriessen" }));
const growUp = (s) => grow(3 - s.stufe);
export const STORY = [
  // "Was war vorher?": asked at the sprout or at the carrot.
  { id: "vorher", skill: "vorher", params: (s, rnd, ctx, c) => ({ ...c, bis: rnd() < 0.5 ? 2 : 3 }), events: (s, p) => [...sow(s, p), ...grow(p.bis - 1)], answer: (s) => STUFEN[s.stufe - 2], after: growUp, form: "pic" },
  // "Was kommt danach?": always asked at the sprout, so there is one after it.
  { id: "danach", skill: "vorher", params: (s, rnd, ctx, c) => ({ ...c }), events: (s, p) => [...sow(s, p), ...grow(1)], answer: () => STUFEN[2], after: growUp, form: "pic" },
  // "Leg die Bilder so hin, wie es passiert ist!": once the carrot is grown.
  // ✅ "Die Eule sagt: Erst kommt der Samen, dann der Keim. Stimmt das?" (the plan, 29.11.): two pictures in the
  // order the owl says, right or turned round; asked at the sprout, once "vorher" is mostly known.
  {
    id: "stimmt",
    skill: "vorher",
    params: (s, rnd, ctx, c) => {
      if (ctx.answers("vorher") < 6) return null;
      const [a, b] = [["samen", "keim"], ["keim", "karotte"], ["samen", "karotte"]][Math.floor(rnd() * 3)];
      return { ...c, paar: rnd() < 0.5 ? [a, b] : [b, a] };
    },
    events: (s, p) => [...sow(s, p), ...grow(1)],
    answer: (s, p) => (STUFEN.indexOf(p.paar[0]) < STUFEN.indexOf(p.paar[1]) ? "ja" : "nein"),
    after: growUp,
    form: "stimmt",
  },
  { id: "ordnen", skill: "vorher", params: (s, rnd, ctx, c) => (ctx.answers("vorher") >= 6 ? { ...c } : null), events: (s, p) => [...sow(s, p), ...grow(2)], answer: () => STUFEN.join(" "), after: growUp, form: "order" },
];

export const byId = Object.fromEntries([...QUESTIONS, ...STORY].map((q) => [q.id, q]));

export const context = (rec) => ({ sure: (id) => wasSure(rec, id), answers: (id) => answers(rec, id), easy: rec.wrongRow >= 3 });

/** Before the first loop: the mole comes up in the garden. */
export const start = (state = empty()) => (state.maul ? [] : [{ type: "auftauchen", x: 1, y: 1 }]);

/** Where the next carrot grows. At the very start one or two steps from the mole (asked for 28.11.), one to three
 *  after ten guesses, two to five once one arrow is sicher (two or three while it is hard). Once ways of arrows
 *  are open, half the time near enough for a way the child can read, so "Kommt er genau bei der Karotte raus?"
 *  can be asked. */
export function carrot(rec, state, rnd = Math.random, now = Date.now()) {
  const ctx = context(rec);
  const near = isOpen(rec, "pfeilweg", now) && !ctx.easy && rnd() < 0.5;
  const [lo, hi] = !ctx.sure("pfeil") ? (ctx.answers("pfeil") < 10 ? [1, 2] : [1, 3]) : [2, rec.wrongRow >= 3 ? 3 : near ? wayLength(ctx, () => 0.999) : 5];
  const beds = Array.from({ length: state.n * state.n }, (_, i) => ({ x: i % state.n, y: Math.floor(i / state.n) }));
  const spots = beds.filter((c) => dist(c, state.maul) >= lo && dist(c, state.maul) <= hi);
  // Rand, left or right of the mole: while it is practised the carrot often grows in the mole's row, where the
  // question has one answer.
  const row = spots.filter((c) => c.y === state.maul.y);
  const side = asks(rec, "linksrechts", now) && isOpen(rec, "linksrechts", now) && row.length && rnd() < (["neu", "uebt", "wackelt"].includes(stand(rec, "linksrechts", now)) ? 0.4 : 0.15);
  const c = pick(rnd, side ? row : spots);
  return { type: "wachsen", x: c.x, y: c.y };
}

// Rand, right after a carrot grew in the mole's row (the plan, 29.11.: a question the garden's picture carries
// already): "Ist die Karotte rechts vom Maulwurf?" (or links), yes or no.
export const SEITE = {
  id: "seite",
  skill: "linksrechts",
  params: (s, rnd) => (s.karotte && s.maul && s.karotte.y === s.maul.y && s.karotte.x !== s.maul.x ? { frage: rnd() < 0.5 ? "links" : "rechts" } : null),
  events: () => [],
  answer: (s, p) => ((s.karotte.x < s.maul.x ? "links" : "rechts") === p.frage ? "ja" : "nein"),
  after: () => [],
  form: "janein",
};
byId.seite = SEITE;

/** "Ist die Karotte rechts vom Maulwurf?" right after the carrot grew, as often as its skill should come; or null. */
export function seite(rec, state, rnd = Math.random, now = Date.now()) {
  if (!asks(rec, "linksrechts", now) || rec.wrongRow >= 3 || rnd() >= often(rec, "linksrechts", now)) return null;
  const p = SEITE.params(state, rnd);
  return p ? { id: SEITE.id, skill: SEITE.skill, form: SEITE.form, p, events: [], answer: SEITE.answer(state, p), after: [] } : null;
}

/**
 * The carrot grows where the child sees it, as often as "vorher" should come now (practised often, sicher rarely):
 * `c` is the carrot the loop would grow (carrot()); returns a step whose events sow it there and let it grow one
 * or two steps, with its question and the rest of the growing after it. null: the carrot just grows.
 */
export function story(rec, state, c, rnd = Math.random, now = Date.now()) {
  if (!asks(rec, "vorher", now) || rnd() >= often(rec, "vorher", now)) return null;
  const ctx = context(rec);
  const r = rnd();
  const ids = ctx.answers("vorher") >= 6 && r < 0.3 ? ["ordnen"] : ctx.answers("vorher") >= 6 && r < 0.5 ? ["stimmt"] : [rnd() < 0.6 ? "vorher" : "danach"];
  const q = byId[ids[0]];
  const p = q.params(state, rnd, ctx, { x: c.x, y: c.y });
  if (!p) return null;
  const w = create(state);
  const events = q.events(w.state, p);
  if (!events.every((e) => w.send(e))) return null;
  const answer = q.answer(w.state, p);
  const after = q.after(w.state);
  return { id: q.id, skill: q.skill, form: q.form, p, events, answer, after };
}

/** Plan the guesses of one moment with the one owl of every place (gamerun.js, review 29.11.): `run` gives the
 *  positions (each a guess, played one after the other on the world), the owl takes a guess with the chance of its
 *  skill's stand and fills up only with skills being practised. Returns the steps, each played ahead on `w`. */
function guessRun(rec, state, run, rnd, now) {
  const ctx = context(rec);
  const memo = new Map();
  const params = (q, s, at) => {
    const k = `${q.id}@${at}:${JSON.stringify(s)}`;
    if (!memo.has(k)) memo.set(k, q.params(s, rnd, ctx));
    return memo.get(k);
  };
  const offer = (q, s, chosen, at) => {
    if (ctx.easy && q.skill !== "pfeil") return [];
    const p = params(q, s, at);
    return p ? [{ skill: q.skill, p, chance: run.positions[at].chance ?? 1 }] : [];
  };
  const events = (q, s, p) => {
    const f = create(s);
    const ev = q.events(f.state, p);
    ev.forEach((e) => f.send(e));
    return [...ev, ...q.after(f.state)];
  };
  const chosen = GameRun.plan(run, { rec, rnd, now, world: create(state), byId, offer, events });
  const w = create(state);
  const steps = [];
  for (const { q, p } of chosen) {
    const fork = w.fork();
    const ev = q.events(fork.state, p);
    if (!ev.every((e) => fork.send(e))) continue;
    const answer = q.answer(fork.state);
    const after = q.after(fork.state);
    if (!after.every((e) => fork.send(e))) continue;
    w.state = fork.state;
    steps.push({ id: q.id, skill: q.skill, form: q.form, p, events: ev, answer, after });
  }
  return steps;
}

/**
 * Right after a carrot grew, before steering, about every second time: one guess. Either "Kommt der Maulwurf genau
 * bei der Karotte raus?" (once a way of arrows is open and the carrot is near enough for the way) or "In welchem
 * Beet kommt der Maulwurf raus?". Then he digs it; if he comes out on the carrot he eats it and there is nothing
 * to steer. Returns [] or [step].
 */
export function first(rec, state, rnd = Math.random, now = Date.now()) {
  const ctx = context(rec);
  // At the very start the carrot is one or two steps away: steer first, no plan that leads the mole off.
  if (!ctx.sure("pfeil") && ctx.answers("pfeil") < 10) return [];
  const run = { positions: [{ id: "gleich", questions: ["trifft", "ein-pfeil", "weg-wo"], most: 1, chance: 0.5 }], min: 0, max: 1, shuffle: true };
  return guessRun(rec, state, run, rnd, now);
}

/**
 * The guesses after the mole has eaten the carrot: one or two "In welchem Beet kommt der Maulwurf raus?", each on
 * the world the one before left; a way of arrows once one arrow was sicher. Filled up to one only with a skill
 * being practised, or with one other guess when none came. Returns [{ id, skill, form, p, events, answer, after }].
 */
export function guesses(rec, state, rnd = Math.random, now = Date.now()) {
  const pos = (id, chance) => ({ id, questions: ["ein-pfeil", "weg-wo"], most: 1, chance });
  const run = { positions: [pos("eins", 1), pos("zwei", 0.5)], min: 1, max: 2, shuffle: true };
  return guessRun(rec, state, run, rnd, now);
}
