// The garden of the open Tal (#/garten) as a simulated world, the same way as the pond and the meadow: the state,
// the events that change it, the question catalogue and the run, all in one file. Pure, no screen: garten.js
// draws it, tools/check-offen.mjs plays it in Node.
//
// The skills here are new in the Tal: directions and ways, an early step into planning and programming. Not
// counting, adding, comparing or sharing amounts (that is the pond), not where something sits (auf, unter: the
// hill), not the order of numbers (the meadow): here the child reads arrows, tells links from rechts, reads a
// way of several arrows ahead, lays a way itself, and finds the wrong arrow in a way.
//
// The starting situation: a garden of beds, 3 × 3 (4 × 4 once ways of arrows are sicher). A mole lives under it.
// The first thing the child does is free and cannot be wrong: it steers the mole with four arrow buttons, and he
// digs from bed to bed (at the edge he bumps and stays). So the child finds out by itself what the arrows do.
//
// Rule (28.11.): the state a question asks about is made first by a change of the state before it, and each run
// builds on itself: the mole stays where the last step left him, the vegetables stay until the harvest. The
// changes take turns: sometimes the child acts (steers the mole, lays a way), sometimes something happens that the
// owl announces before ("Jetzt wächst eine Karotte."). A question never sets up a fresh scene.
//
// State:
//   n        the garden is n × n beds (3, later 4)
//   maul     where the mole is: { x, y } (x from the left, y from the top), or null before he came
//   beete    what grows where: { "x,y": ding }
//   zettel   the mole's plan, a row of arrows: ["rechts", "hoch", …], or null
// Events:
//   { type: "groesse", n }          the garden gets bigger
//   { type: "auftauchen", x, y }    the mole comes up at a bed (at the start, or when the owl sets him back)
//   { type: "graben", dir }         the mole digs one bed on: hoch | runter | links | rechts (refused at the edge)
//   { type: "wachsen", x, y, ding } a vegetable grows on an empty bed (not where the mole is)
//   { type: "zettel", pfeile }      a plan of 1 to 6 arrows lies by the garden
//   { type: "ablaufen" }            the mole digs the plan, arrow by arrow; an arrow over the edge: he bumps, stays
//   { type: "korrigieren", i, dir } one arrow of the plan is turned the right way
//   { type: "ernte" }               the run ends: the vegetables are harvested, the plan goes away

import { isOpen, often, stand } from "./skills.js";

export const MIN_Q = 3;
export const MAX_Q = 5;
export const GEMUESE = ["karotte", "salat", "radieschen", "kuerbis"];
export const DIRS = { hoch: [0, -1], runter: [0, 1], links: [-1, 0], rechts: [1, 0] };
export const DIR_IDS = Object.keys(DIRS);
const BACK = { hoch: "runter", runter: "hoch", links: "rechts", rechts: "links" };
/** The skills of the garden, in the order the parents' table shows them. */
export const SKILLS = ["pfeil", "linksrechts", "pfeilweg", "planen", "pfeilfehler"];
/** How many taps the free steering at the start of a run has. */
export const FREE_STEPS = 5;

const between = (rnd, lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
export function shuffled(rnd, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const wasSure = (rec, id) => !!rec.skills[id]?.wasSure;
const answers = (rec, id) => (rec.skills[id] ? rec.skills[id].right + rec.skills[id].wrong : 0);

export const key = (c) => `${c.x},${c.y}`;
export const cell = (k) => {
  const [x, y] = k.split(",").map(Number);
  return { x, y };
};
const inside = (s, c) => Number.isInteger(c.x) && Number.isInteger(c.y) && c.x >= 0 && c.y >= 0 && c.x < s.n && c.y < s.n;
const step = (c, dir) => ({ x: c.x + DIRS[dir][0], y: c.y + DIRS[dir][1] });
const same = (a, b) => a.x === b.x && a.y === b.y;
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** Where a plan ends from c, arrow by arrow; an arrow over the edge is a bump (he stays). Also every bed passed. */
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
/** Does the plan stay inside the garden, every arrow a real step? */
const fitsIn = (s, from, pfeile) => {
  let c = from;
  for (const d of pfeile) {
    c = step(c, d);
    if (!inside(s, c)) return false;
  }
  return true;
};

export const empty = () => ({ n: 3, maul: null, beete: {}, zettel: null });

const RULES = {
  groesse: (s, e) => (e.n > s.n ? { ...s, n: e.n } : null),
  auftauchen: (s, e) => (inside(s, e) && !s.beete[key(e)] ? { ...s, maul: { x: e.x, y: e.y } } : null),
  graben: (s, e) => {
    if (!s.maul || !DIRS[e.dir]) return null;
    const c = step(s.maul, e.dir);
    return inside(s, c) ? { ...s, maul: c } : null;
  },
  wachsen: (s, e) => (inside(s, e) && GEMUESE.includes(e.ding) && !s.beete[key(e)] && !(s.maul && same(s.maul, e)) ? { ...s, beete: { ...s.beete, [key(e)]: e.ding } } : null),
  zettel: (s, e) => (Array.isArray(e.pfeile) && e.pfeile.length >= 1 && e.pfeile.length <= 6 && e.pfeile.every((d) => DIRS[d]) ? { ...s, zettel: [...e.pfeile] } : null),
  ablaufen: (s) => (s.maul && s.zettel ? { ...s, maul: walk(s, s.maul, s.zettel).at(-1) } : null),
  korrigieren: (s, e) => (s.zettel && e.i >= 0 && e.i < s.zettel.length && DIRS[e.dir] ? { ...s, zettel: s.zettel.map((d, i) => (i === e.i ? e.dir : d)) } : null),
  ernte: (s) => ({ ...s, beete: {}, zettel: null }),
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

/** The size of the garden for this child: 3 × 3, 4 × 4 once ways of arrows were sicher. */
export const sizeFor = (rec) => (wasSure(rec, "pfeilweg") ? 4 : 3);

// ---- Helpers for the catalogue ------------------------------------------------------------------------------
const cells = (s) => Array.from({ length: s.n * s.n }, (_, i) => ({ x: i % s.n, y: Math.floor(i / s.n) }));
const free = (s) => cells(s).filter((c) => !s.beete[key(c)] && !(s.maul && same(s.maul, c)));
const newDing = (s, rnd, not = []) => {
  const used = new Set([...Object.values(s.beete), ...not]);
  const left = GEMUESE.filter((g) => !used.has(g));
  return pick(rnd, left.length ? left : GEMUESE.filter((g) => !not.includes(g)));
};
/** Arrows that make a real step from c. */
const can = (s, c) => DIR_IDS.filter((d) => inside(s, step(c, d)));
/** A random way of `len` arrows from c inside the garden, never straight back, not ending where it began. */
function randomWay(s, from, len, rnd) {
  for (let t = 0; t < 60; t++) {
    const way = [];
    let c = from;
    for (let i = 0; i < len; i++) {
      const ds = can(s, c).filter((d) => d !== BACK[way.at(-1)]);
      const d = pick(rnd, ds);
      way.push(d);
      c = step(c, d);
    }
    if (!same(c, from)) return way;
  }
  return null;
}
/** A shortest way from a to b, its arrows in a random but tidy order (first one direction, then the other). */
export function shortest(a, b, rnd = Math.random) {
  const xs = Array.from({ length: Math.abs(b.x - a.x) }, () => (b.x > a.x ? "rechts" : "links"));
  const ys = Array.from({ length: Math.abs(b.y - a.y) }, () => (b.y > a.y ? "runter" : "hoch"));
  return rnd() < 0.5 ? [...xs, ...ys] : [...ys, ...xs];
}
/** The arrows of a plan that, turned the right way, would bring the mole from `from` to `goal` inside the garden. */
export function fixable(s, from, pfeile, goal) {
  return pfeile
    .map((_, i) => i)
    .filter((i) => DIR_IDS.some((d) => d !== pfeile[i] && fitsIn(s, from, pfeile.map((x, j) => (j === i ? d : x))) && same(walk(s, from, pfeile.map((x, j) => (j === i ? d : x))).at(-1), goal)));
}
const len = (ctx, id, lo) => (ctx.sure(id) ? between(ctx.rnd, lo + 1, lo + 2) : ctx.answers(id) >= 10 ? between(ctx.rnd, lo, lo + 1) : lo);

// ---- The question catalogue --------------------------------------------------------------------------------
//   id        unique name
//   position  where in a run it fits (RUN)
//   skill     the skill it counts for
//   fits      (s, ctx) => may it be asked now, in this state, for this child?
//   params    (s, rnd, ctx) => p: chosen when the run is planned, on the world as it is then (null: does not fit)
//   events    (s, p) => what happens first, announced by the owl, so the state the question asks about is there
//   act       (s, p) => what the child does as the answer when it is right (an action); the owl does the same
//             after a wrong answer, so the world goes on the same either way
//   answer    (s, p) => the right answer, read from the world after `events`
//   after     (s, p) => what the world does once the question is answered (the mole digs the plan, …)
//   form      how the screen asks: beet (tap a bed) | gemuese (tap a vegetable) | pfeil (tap an arrow button) |
//             plan (lay arrows, then the tick) | zettel (tap an arrow on the plan)

export const QUESTIONS = [
  // ---- Pfeil: a plan of one arrow. "In welchem Beet kommt der Maulwurf raus?" Then he digs there.
  {
    id: "ein-pfeil",
    position: "pfeil",
    skill: "pfeil",
    fits: (s) => !!s.maul,
    params: (s, rnd) => ({ pfeile: [pick(rnd, can(s, s.maul))] }),
    events: (s, p) => [{ type: "zettel", pfeile: p.pfeile }],
    answer: (s) => key(walk(s, s.maul, s.zettel).at(-1)),
    after: () => [{ type: "ablaufen" }],
    form: "beet",
  },
  // ---- Links und rechts. Where the mole stands at the edge, the child digs him in by the word: "Grab einen Schritt
  // nach rechts!" The child acts, and that changes the state for what comes next.
  {
    id: "nach-wort",
    position: "seite",
    skill: "linksrechts",
    fits: (s) => !!s.maul,
    params: (s, rnd) => ({ dir: pick(rnd, can(s, s.maul).filter((d) => d === "links" || d === "rechts")) }),
    events: () => [],
    answer: (s, p) => p.dir,
    act: (s, p) => [{ type: "graben", dir: p.dir }],
    after: () => [],
    form: "pfeil",
  },
  // Where the mole has a bed on both sides: a vegetable grows on each side (announced), "Welches Gemüse wächst
  // links vom Maulwurf?" What already grows there stays and is asked about.
  {
    id: "was-seite",
    position: "seite",
    skill: "linksrechts",
    fits: (s) => !!s.maul && s.maul.x > 0 && s.maul.x < s.n - 1,
    params: (s, rnd) => {
      const l = { x: s.maul.x - 1, y: s.maul.y };
      const r = { x: s.maul.x + 1, y: s.maul.y };
      const dl = s.beete[key(l)] ?? newDing(s, rnd, [s.beete[key(r)]].filter(Boolean));
      const dr = s.beete[key(r)] ?? newDing(s, rnd, [dl]);
      if (dl === dr) return null;
      return { seite: rnd() < 0.5 ? "links" : "rechts", grow: [[l, dl], [r, dr]].filter(([c]) => !s.beete[key(c)]).map(([c, ding]) => ({ ...c, ding })) };
    },
    events: (s, p) => p.grow.map((g) => ({ type: "wachsen", ...g })),
    answer: (s, p) => key(step(s.maul, p.seite)),
    after: () => [],
    form: "gemuese",
  },
  // ---- Planen: a vegetable grows a few beds away (announced), or one that grows already: "Leg mit den Pfeilen den
  // Weg zur Karotte!" The child lays the arrows and taps the tick, the mole digs them.
  {
    id: "weg-legen",
    position: "planen",
    skill: "planen",
    fits: (s) => !!s.maul,
    params: (s, rnd, ctx) => {
      const d = Math.min(len(ctx, "planen", 1) + (ctx.answers("planen") >= 10 ? 1 : 0), 2 * s.n - 2);
      const there = Object.keys(s.beete).map(cell).filter((c) => dist(c, s.maul) === d);
      if (there.length && rnd() < 0.5) return { ziel: pick(rnd, there), grow: null };
      const spots = free(s).filter((c) => dist(c, s.maul) === d);
      if (!spots.length) return there.length ? { ziel: pick(rnd, there), grow: null } : null;
      const ziel = pick(rnd, spots);
      return { ziel, grow: { ...ziel, ding: newDing(s, rnd) } };
    },
    events: (s, p) => (p.grow ? [{ type: "wachsen", ...p.grow }] : []),
    answer: (s, p) => key(p.ziel),
    act: (s, p) => [{ type: "zettel", pfeile: shortest(s.maul, p.ziel) }, { type: "ablaufen" }],
    after: () => [],
    form: "plan",
  },
  // ---- Weg lesen: a plan of two to four arrows. "In welchem Beet kommt der Maulwurf raus?" Then he digs it.
  {
    id: "weg-wo",
    position: "weg",
    skill: "pfeilweg",
    fits: (s) => !!s.maul,
    params: (s, rnd, ctx) => {
      const pfeile = randomWay(s, s.maul, len(ctx, "pfeilweg", 2), rnd);
      return pfeile && { pfeile };
    },
    events: (s, p) => [{ type: "zettel", pfeile: p.pfeile }],
    answer: (s) => key(walk(s, s.maul, s.zettel).at(-1)),
    after: () => [{ type: "ablaufen" }],
    form: "beet",
  },
  // The same with the vegetables: "Zu welchem Gemüse gräbt der Maulwurf?" Once the child has read a few ways. If
  // nothing grows where the way ends, something grows there first (announced), and one more somewhere else.
  {
    id: "weg-gemuese",
    position: "weg",
    skill: "pfeilweg",
    fits: (s, ctx) => !!s.maul && ctx.answers("pfeilweg") >= 6,
    params: (s, rnd, ctx) => {
      const pfeile = randomWay(s, s.maul, len(ctx, "pfeilweg", 2), rnd);
      if (!pfeile) return null;
      const end = walk(s, s.maul, pfeile).at(-1);
      const grow = [];
      if (!s.beete[key(end)]) grow.push({ ...end, ding: newDing(s, rnd) });
      if (Object.keys(s.beete).length + grow.length < 2) {
        const other = free(s).filter((c) => !same(c, end));
        if (other.length) {
          const c = pick(rnd, other);
          grow.push({ ...c, ding: newDing(s, rnd, grow.map((g) => g.ding)) });
        }
      }
      return { pfeile, grow };
    },
    events: (s, p) => [...p.grow.map((g) => ({ type: "wachsen", ...g })), { type: "zettel", pfeile: p.pfeile }],
    answer: (s) => key(walk(s, s.maul, s.zettel).at(-1)),
    after: () => [{ type: "ablaufen" }],
    form: "gemuese",
  },
  // ---- Fehler finden: something grows (announced), the mole has a plan to it with one arrow wrong. He digs and
  // ends up somewhere else (seen). "Ein Pfeil auf dem Zettel ist falsch. Welcher?" Then the arrow is turned, the
  // mole goes back and digs the right way.
  {
    id: "falscher-pfeil",
    position: "fehler",
    skill: "pfeilfehler",
    fits: (s) => !!s.maul,
    params: (s, rnd, ctx) => {
      for (let t = 0; t < 80; t++) {
        const d = len(ctx, "pfeilfehler", 2);
        const spots = cells(s).filter((c) => dist(c, s.maul) === d && !same(c, s.maul));
        if (!spots.length) return null;
        const ziel = pick(rnd, spots);
        const right = shortest(s.maul, ziel, rnd);
        const i = between(rnd, 0, right.length - 1);
        const wrong = right.map((x, j) => (j === i ? pick(rnd, DIR_IDS.filter((y) => y !== x)) : x));
        // The wrong way stays in the garden and ends neither at the vegetable nor back where it began.
        if (!fitsIn(s, s.maul, wrong) || same(walk(s, s.maul, wrong).at(-1), ziel) || same(walk(s, s.maul, wrong).at(-1), s.maul)) continue;
        const fix = fixable(s, s.maul, wrong, ziel);
        if (fix.length !== 1 || fix[0] !== i) continue;
        const grow = s.beete[key(ziel)] ? null : { ...ziel, ding: newDing(s, rnd) };
        if (grow && !free(s).some((c) => same(c, ziel))) continue;
        return { ziel, start: { ...s.maul }, wrong, i, dir: right[i], grow };
      }
      return null;
    },
    events: (s, p) => [...(p.grow ? [{ type: "wachsen", ...p.grow }] : []), { type: "zettel", pfeile: p.wrong }, { type: "ablaufen" }],
    answer: (s, p) => p.i,
    after: (s, p) => [{ type: "korrigieren", i: p.i, dir: p.dir }, { type: "auftauchen", ...p.start }, { type: "ablaufen" }],
    form: "zettel",
  },
];

export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

/** The run of the garden: positions in order, so the changes take turns. The owl's one-arrow plan moves the mole
 *  (announced by the plan), the child digs by a word or the owl lets vegetables grow, the child lays a way, the
 *  owl's longer plan, the plan with a wrong arrow. Each starts where the one before left the mole. */
export const RUN = {
  positions: [
    { id: "pfeil", questions: ["ein-pfeil"], most: 2 },
    { id: "seite", questions: ["nach-wort", "was-seite"], most: 1 },
    { id: "planen", questions: ["weg-legen"], most: 1 },
    { id: "weg", questions: ["weg-wo", "weg-gemuese"], most: 2 },
    { id: "fehler", questions: ["falscher-pfeil"], most: 1 },
  ],
  min: MIN_Q,
  max: MAX_Q,
};

/** What a question's `fits` and `params` may ask about the child. */
export const context = (rec, rnd = Math.random, now = Date.now()) => ({
  sure: (id) => wasSure(rec, id),
  answers: (id) => answers(rec, id),
  easy: rec.wrongRow >= 3,
  dran: (id) => ["neu", "uebt", "wackelt"].includes(stand(rec, id, now)),
  rnd,
});

/** What happens before the free steering: the garden grows, the mole comes up in the middle. */
export function start(rec, state = empty()) {
  const events = [];
  const n = Math.max(sizeFor(rec), state.n);
  if (n > state.n) events.push({ type: "groesse", n });
  if (!state.maul) events.push({ type: "auftauchen", x: Math.floor((n - 1) / 2), y: Math.floor((n - 1) / 2) });
  return events;
}

/**
 * Plan one run on the world as it is after the free steering. Returns
 *   { steps: [{ id, position, skill, form, p, events, act, answer, after }], end: [events] }
 * The owl plays the run ahead on a copy of the world, position by position, so each question's state is made by
 * a change of the state the one before left; its events can happen and its answer is read from the world after
 * them. Per position, each fitting question whose skill is open comes with the chance of its skill's stand
 * (practised 90 %, sicher 25 %, a week sicher 10 %); when that gives fewer than MIN_Q, the owl plans again and
 * takes more; never more than MAX_Q.
 */
export function plan(rec, state, rnd = Math.random, now = Date.now()) {
  const ctx = context(rec, rnd, now);
  let steps = [];
  for (let boost = 1; boost <= 64 && steps.length < MIN_Q; boost *= 2) steps = attempt(rec, state, ctx, rnd, now, boost >= 64 ? Infinity : boost);
  return { steps, end: [{ type: "ernte" }] };
}

function attempt(rec, state, ctx, rnd, now, boost) {
  const w = create(state);
  const steps = [];
  for (const pos of RUN.positions) {
    let here = 0;
    for (let round = 0; round < pos.most; round++) {
      for (const id of shuffled(rnd, pos.questions)) {
        if (here >= pos.most || steps.length >= MAX_Q) break;
        const q = byId[id];
        if (!isOpen(rec, q.skill, now) || !q.fits(w.state, ctx)) continue;
        // A second question of the same position only now and then.
        // When the run is too short, the owl plans again and takes more: skills being practised first.
        const chance = Math.min(1, often(rec, q.skill, now) * (ctx.dran(q.skill) ? boost : Math.sqrt(boost))) * (here && boost !== Infinity ? 0.35 : 1);
        if (rnd() >= chance) continue;
        const p = q.params(w.state, rnd, ctx);
        if (!p) continue;
        const ahead = w.fork();
        const events = q.events(w.state, p);
        if (!events.every((e) => ahead.send(e))) continue;
        const s = ahead.state;
        const answer = q.answer(s, p);
        const act = q.act?.(s, p) ?? [];
        if (!act.every((e) => ahead.send(e))) continue;
        const after = q.after(ahead.state, p);
        if (!after.every((e) => ahead.send(e))) continue;
        w.state = ahead.state;
        steps.push({ id, position: pos.id, skill: q.skill, form: q.form, p, events, act, answer, after });
        here++;
        break;
      }
    }
  }
  return steps;
}
