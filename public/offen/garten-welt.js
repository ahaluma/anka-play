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

import { isOpen, often, asks, stand, isRand } from "./skills.js";
import * as GameRun from "./gamerun.js";

export const N = 4;
export const DIRS = { hoch: [0, -1], runter: [0, 1], links: [-1, 0], rechts: [1, 0] };
export const DIR_IDS = Object.keys(DIRS);
const BACK = { hoch: "runter", runter: "hoch", links: "rechts", rechts: "links" };
/** The skills of the garden, in the order the parents' page shows them. */
export const SKILLS = ["pfeil", "pfeilweg", "vorher", "tageszeit", "dauer", "muster2", "muster3", "rhythmus", "linksrechts", "gestern", "woche", "uebertragen", "wachsend"];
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

// ---- The garden's day and its fence (the plan "Orte nach Fragenkatalog", 29.11.) ----------------------------
// Every carrot is one time of the day: the sun rises in the morning, wanders to noon and to the evening, then it is
// night, the mole sleeps, and a new day begins (the hare's house's day, from 29.11. in the garden). Along the fence
// flowers grow in a pattern (the beads' necklace, from 29.11. in the garden): the owl plants it, the child says
// what comes next, finds the gap the mole dug or the flower that does not fit; now and then the owl claps the
// pattern. Rand: the week row at night (yesterday, tomorrow, the days), pots of flowers that grow by one, the
// flower pattern carried to clapping, left or right of the mole.
//
// More state:
//   zeit    0 Morgen, 1 Mittag, 2 Abend, 3 Nacht, or null before the sun rose
//   tag     today, 0 (Montag) to 6 (Sonntag), or -1 before the first day
//   wetter  the weather of each day of this week so far: [sonne | wolke | regen | null] × 7
//   muster  the pattern of the flowers at the fence (a unit, repeated), e.g. ["rot", "gelb"]
//   blumen  the flowers at the fence, left to right; null where the mole dug one out
//   takt    the owl's rhythm, { muster, schlaege }, or null
//   toepfe  pots of flowers that grow by one: [1, 2, 3, …] flowers in each, or null
// More events:
//   { type: "tag", wetter }   a new day with its weather (only before the first or after the night)
//   { type: "auf" }           the sun rises: morning
//   { type: "weiter" }        the sun wanders on: noon, evening, night
//   { type: "anfangen", muster }  a new row at the fence: no flower yet, this pattern
//   { type: "pflanzen", blume }   the next flower is planted at the end of the row
//   { type: "ausgraben", at }     the mole digs the flower at `at` out: a gap
//   { type: "flicken", blume }    the gap is planted again
//   { type: "vertauschen", at, blume }  the owl plants a wrong flower at `at` (instead of the one there)
//   { type: "richten", at }       the flower at `at` is put right again
//   { type: "takt", muster }, { type: "schlag", ding }, { type: "still" }   the owl's rhythm: start, a beat, over
//   { type: "toepfe", n }     n pots appear with 1, 2, … n flowers
//   { type: "topf" }          one more pot, with one more flower than the last
//   { type: "abraeumen" }     the pots go

export const ZEITEN = ["morgen", "mittag", "abend", "nacht"];
/** What the mole does at each time of day (the hare's day, 29.11.): breakfast, play, bath, sleep. */
export const TUN = { morgen: "fruehstueck", mittag: "spielen", abend: "baden", nacht: "schlafen" };
export const WETTER = ["sonne", "wolke", "regen"];
export const TAGE = ["montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag", "sonntag"];
/** The flowers of the fence: shape and colour both tell them apart. */
export const BLUMEN = ["rot", "blau", "gelb", "lila"];
/** The two sounds of the owl's rhythm. */
export const KLAENGE = ["klatsch", "stampf"];
/** Flowers along the fence at most (one line on a small phone). */
export const LAENGE = 8;
/** Beats of a rhythm at most. */
export const TAKT = 10;
/** Units of a pattern of two kinds (AB, AAB, ABB) and of three (ABC). At most three long: the fence shows a
 *  pattern twice before it asks (rule "eindeutig", 29.11.) and still has room for the answers. */
const UNITS2 = [[0, 1], [0, 0, 1], [0, 1, 1]];
const UNITS3 = [[0, 1, 2]];
/** Two things to compare "Was dauert länger?": the first takes longer, always clearly (no pair of two long ones). */
export const DAUER = [
  ["schlafen", "fruehstueck"],
  ["schlafen", "baden"],
  ["wachsen", "fruehstueck"],
  ["wachsen", "baden"],
];

/** What belongs at place i of a row made of `muster`. */
export const nth = (muster, i) => muster[i % muster.length];
/** The kinds of a pattern, in the order they first come. */
export const kinds = (muster) => [...new Set(muster)];

function emptyDay() {
  return { zeit: null, tag: -1, wetter: Array(7).fill(null), muster: [], blumen: [], takt: null, toepfe: null };
}

const full = (s) => s.blumen.length >= LAENGE;
const DAY_RULES = {
  tag: (s, e) => {
    if (!WETTER.includes(e.wetter) || (s.zeit !== null && s.zeit !== 3)) return null;
    const tag = (s.tag + 1) % 7;
    const wetter = tag === 0 ? Array(7).fill(null) : [...s.wetter];
    wetter[tag] = e.wetter;
    return { ...s, tag, zeit: null, wetter };
  },
  auf: (s) => (s.tag >= 0 && s.zeit === null ? { ...s, zeit: 0 } : null),
  weiter: (s) => (s.zeit !== null && s.zeit < 3 ? { ...s, zeit: s.zeit + 1 } : null),
  anfangen: (s, e) => (e.muster?.length >= 2 && e.muster.every((d) => BLUMEN.includes(d)) && new Set(e.muster).size >= 2 ? { ...s, muster: [...e.muster], blumen: [] } : null),
  pflanzen: (s, e) => (BLUMEN.includes(e.blume) && s.muster.length && !full(s) && !s.blumen.includes(null) ? { ...s, blumen: [...s.blumen, e.blume] } : null),
  ausgraben: (s, e) => (s.blumen[e.at] && !s.blumen.includes(null) ? { ...s, blumen: s.blumen.map((d, i) => (i === e.at ? null : d)) } : null),
  flicken: (s, e) => (BLUMEN.includes(e.blume) && s.blumen.includes(null) ? { ...s, blumen: s.blumen.map((d) => d ?? e.blume) } : null),
  vertauschen: (s, e) => (BLUMEN.includes(e.blume) && s.blumen[e.at] && s.blumen[e.at] !== e.blume ? { ...s, blumen: s.blumen.map((d, i) => (i === e.at ? e.blume : d)) } : null),
  richten: (s, e) => (s.blumen[e.at] && s.blumen[e.at] !== nth(s.muster, e.at) ? { ...s, blumen: s.blumen.map((d, i) => (i === e.at ? nth(s.muster, i) : d)) } : null),
  takt: (s, e) => (!s.takt && e.muster?.length >= 2 && e.muster.every((d) => KLAENGE.includes(d)) && new Set(e.muster).size === 2 ? { ...s, takt: { muster: [...e.muster], schlaege: [] } } : null),
  schlag: (s, e) => (s.takt && KLAENGE.includes(e.ding) && s.takt.schlaege.length < TAKT ? { ...s, takt: { ...s.takt, schlaege: [...s.takt.schlaege, e.ding] } } : null),
  still: (s) => (s.takt ? { ...s, takt: null } : null),
  toepfe: (s, e) => (!s.toepfe && Number.isInteger(e.n) && e.n >= 2 && e.n <= 4 ? { ...s, toepfe: Array.from({ length: e.n }, (_, i) => i + 1) } : null),
  topf: (s) => (s.toepfe && s.toepfe.length < 5 ? { ...s, toepfe: [...s.toepfe, s.toepfe.at(-1) + 1] } : null),
  abraeumen: (s) => (s.toepfe ? { ...s, toepfe: null } : null),
};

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

export const empty = () => ({ n: N, maul: null, karotte: null, stufe: 0, zettel: null, spur: [], ...emptyDay() });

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
  ...DAY_RULES,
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

/**
 * The carrot grows where the child sees it, as often as "vorher" should come now (practised often, sicher rarely):
 * `c` is the carrot the loop would grow (carrot()); returns a step whose events sow it there and let it grow one
 * or two steps, with its question and the rest of the growing after it. null: the carrot just grows.
 */
export function story(rec, state, c, rnd = Math.random, now = Date.now()) {
  if (!asks(rec, "vorher", now) || rnd() >= often(rec, "vorher", now)) return null;
  const ctx = context(rec);
  const ids = ctx.answers("vorher") >= 6 && rnd() < 0.3 ? ["ordnen"] : [rnd() < 0.6 ? "vorher" : "danach"];
  const q = byId[ids[0]];
  const p = q.params(state, rnd, ctx, { x: c.x, y: c.y });
  if (!p) return null;
  const w = create(state);
  const events = q.events(w.state, p);
  if (!events.every((e) => w.send(e))) return null;
  const answer = q.answer(w.state);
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

// ---- The day and the fence: questions and the plan of one time of day ----------------------------------------
//   id, skill (a name, or (s) => name), params (s, rnd, ctx) => p or null, events (s, p) before it is asked,
//   answer (s, p) read from the world after them, after (s, p, answer) what happens next, form how it is asked:
//   blume (cards of flowers) | reihe (tap a flower at the fence) | klang (clap or stamp) | nach (clap and stamp
//   back) | uebertragen (clap and stamp the flowers) | toepfe (cards of pots) | tun (cards of what the mole does) |
//   zeit (cards of four skies) | stimmt (the owl's claim, yes or no) | dauer (two cards) | tag (tap a day in the week
//   row) | wetter (cards of the weather)
export function shuffled(rnd, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const musterSkill = (s) => (kinds(s.muster).length >= 3 ? "muster3" : "muster2");
const gap = (s) => s.blumen.includes(null);
/** The pattern can be seen: two whole units at the fence at least (rule "eindeutig", 29.11.). */
const seen = (s) => s.muster.length > 0 && s.blumen.length >= 2 * s.muster.length;
/** Whole units of the row that are as they should be, the one at `at` left out. */
const intact = (s, at) => {
  let n = 0;
  for (let u = 0; (u + 1) * s.muster.length <= s.blumen.length; u++) {
    const from = u * s.muster.length;
    if (at >= from && at < from + s.muster.length) continue;
    if (s.muster.every((d, i) => s.blumen[from + i] === d)) n++;
  }
  return n;
};
/** The owl's rhythm: AB at first, later AAB or ABB too; from the fence's own pattern when it has two kinds, so the
 *  child hears the pattern it sees (the beads' rule, 29.11.). */
function beats(s, rnd, ctx) {
  const ks = kinds(s.muster);
  if (ks.length === 2 && (ctx.answers("rhythmus") >= 4 || s.muster.length === 2)) return { muster: s.muster.map((d) => (d === ks[0] ? "klatsch" : "stampf")), blumen: s.muster };
  const unit = ctx.answers("rhythmus") < 4 ? UNITS2[0] : pick(rnd, UNITS2);
  const k = shuffled(rnd, KLAENGE);
  return { muster: unit.map((i) => k[i]), blumen: null };
}

export const DAY = [
  // "Welche Blume kommt als Nächstes?" The answer is planted, so the row grows by the answers.
  { id: "naechstes", skill: musterSkill, params: (s) => (seen(s) && !full(s) && !gap(s) ? {} : null), events: () => [], answer: (s) => nth(s.muster, s.blumen.length), after: (s, p, a) => [{ type: "pflanzen", blume: a }], form: "blume" },
  // "Der Maulwurf hat eine Blume ausgegraben. Welche Blume fehlt?" Never in the first unit, which starts the pattern.
  {
    id: "luecke",
    skill: musterSkill,
    params: (s, rnd) => (seen(s) && !gap(s) && s.blumen.length > s.muster.length ? { at: between(rnd, s.muster.length, s.blumen.length - 1) } : null),
    events: (s, p) => [{ type: "ausgraben", at: p.at }],
    answer: (s, p) => nth(s.muster, p.at),
    after: (s, p, a) => [{ type: "flicken", blume: a }],
    form: "blume",
  },
  // "Die Eule hat eine falsche Blume gepflanzt. Tipp auf sie!" (Prüfen) Only where two whole units stay right
  // besides it, so exactly one flower is wrong; the wrong one is a flower of the pattern, not a new colour.
  {
    id: "fehler",
    skill: musterSkill,
    params: (s, rnd, ctx) => {
      if (ctx.easy || !seen(s) || gap(s) || ctx.answers(musterSkill(s)) < 6) return null;
      const can = s.blumen.map((_, at) => at).filter((at) => at >= s.muster.length && intact(s, at) >= 2);
      if (!can.length) return null;
      const at = pick(rnd, can);
      return { at, blume: pick(rnd, kinds(s.muster).filter((d) => d !== s.blumen[at])) };
    },
    events: (s, p) => [{ type: "vertauschen", at: p.at, blume: p.blume }],
    answer: (s, p) => p.at,
    after: (s, p) => [{ type: "richten", at: p.at }],
    form: "reihe",
  },
  // "Hör gut zu! Die Eule klatscht und stampft. Was kommt jetzt?" The rhythm twice (later a little more).
  {
    id: "takt",
    skill: "rhythmus",
    params: (s, rnd, ctx) => {
      if (!s.muster.length) return null;
      const r = beats(s, rnd, ctx);
      return { ...r, n: r.muster.length * 2 + (ctx.answers("rhythmus") < 4 ? 0 : between(rnd, 0, r.muster.length - 1)) };
    },
    events: (s, p) => [{ type: "takt", muster: p.muster }, ...Array.from({ length: p.n }, (_, i) => ({ type: "schlag", ding: nth(p.muster, i) }))],
    answer: (s) => nth(s.takt.muster, s.takt.schlaege.length),
    after: (s, p, a) => [{ type: "schlag", ding: a }, { type: "still" }],
    form: "klang",
  },
  // "Hör gut zu und mach es nach!" Four beats; the child claps and stamps them back. The answer is the beats.
  {
    id: "nachmachen",
    skill: "rhythmus",
    params: (s, rnd, ctx) => (s.muster.length && ctx.answers("rhythmus") >= 4 ? beats(s, rnd, ctx) : null),
    events: (s, p) => [{ type: "takt", muster: p.muster }, ...Array.from({ length: 4 }, (_, i) => ({ type: "schlag", ding: nth(p.muster, i) }))],
    answer: (s) => s.takt.schlaege.join(" "),
    after: () => [{ type: "still" }],
    form: "nach",
  },
  // Rand: "Die rote Blume ist Klatschen. Mach die Blumen mit Klatschen und Stampfen!" The first two units of the
  // fence, the first kind a clap (said, so there is one right answer).
  {
    id: "uebertragen",
    skill: "uebertragen",
    params: (s) => (kinds(s.muster).length === 2 && seen(s) && !gap(s) ? {} : null),
    events: () => [],
    answer: (s) => s.blumen.slice(0, 2 * s.muster.length).map((d) => (d === s.muster[0] ? "klatsch" : "stampf")).join(" "),
    after: () => [],
    form: "uebertragen",
  },
  // Rand: pots by the fence with 1, 2, 3 flowers: "Wie viele Blumen kommen in den nächsten Topf?" Then it comes.
  { id: "wachsend", skill: "wachsend", params: (s) => (s.toepfe ? null : { n: 3 }), events: (s, p) => [{ type: "toepfe", n: p.n }], answer: (s) => s.toepfe.at(-1) + 1, after: () => [{ type: "topf" }, { type: "abraeumen" }], form: "toepfe" },
  // "Was macht der Maulwurf als Nächstes?" before the sun wanders on; then it does.
  { id: "tun", skill: "vorher", params: (s, rnd, ctx) => (s.zeit !== null && s.zeit < 3 && s.zeit === ctx.z0 ? {} : null), events: () => [], answer: (s) => TUN[ZEITEN[s.zeit + 1]], after: () => [{ type: "weiter" }], form: "tun" },
  // "Ist es jetzt Morgen, Mittag, Abend oder Nacht?" right after the sun wandered on.
  { id: "jetzt", skill: "tageszeit", params: (s, rnd, ctx) => (s.zeit !== null && s.zeit < 3 && s.zeit === ctx.z0 ? {} : null), events: () => [{ type: "weiter" }], answer: (s) => ZEITEN[s.zeit], after: () => [], form: "zeit" },
  // "Die Eule sagt: Jetzt ist Abend. Stimmt das?" (Prüfen) Half the time she is right.
  {
    id: "jetztSagt",
    skill: "tageszeit",
    params: (s, rnd, ctx) => {
      if (s.zeit === null || s.zeit >= 3 || s.zeit !== ctx.z0 || ctx.easy || ctx.answers("tageszeit") < 6) return null;
      const z = ZEITEN[s.zeit + 1];
      return { sagt: rnd() < 0.5 ? z : pick(rnd, ZEITEN.filter((x) => x !== z)) };
    },
    events: () => [{ type: "weiter" }],
    answer: (s, p) => (ZEITEN[s.zeit] === p.sagt ? "ja" : "nein"),
    after: () => [],
    form: "stimmt",
  },
  // At night. "Was dauert länger?" Two pictures, one clearly longer (DAUER).
  { id: "dauer", skill: "dauer", params: (s, rnd) => (s.zeit === 3 ? { paar: shuffled(rnd, pick(rnd, DAUER)) } : null), events: () => [], answer: (s, p) => DAUER.find((d) => p.paar.includes(d[0]) && p.paar.includes(d[1]))[0], after: () => [], form: "dauer" },
  // Rand, at night, on the week row: "Heute ist Mittwoch. Tipp auf gestern!" ("… auf morgen!").
  {
    id: "gestern",
    skill: "gestern",
    params: (s, rnd) => {
      if (s.zeit !== 3) return null;
      const can = [s.tag >= 1 && "gestern", s.tag <= 5 && "morgen"].filter(Boolean);
      return can.length ? { wann: pick(rnd, can) } : null;
    },
    events: () => [],
    answer: (s, p) => s.tag + (p.wann === "gestern" ? -1 : 1),
    after: () => [],
    form: "tag",
  },
  // Rand: "Wie war das Wetter gestern?" Only when yesterday's weather differs from today's.
  { id: "wetter", skill: "gestern", params: (s) => (s.zeit === 3 && s.tag >= 1 && s.wetter[s.tag - 1] !== s.wetter[s.tag] ? {} : null), events: () => [], answer: (s) => s.wetter[s.tag - 1], after: () => [], form: "wetter" },
  // Rand: "Tipp auf den Freitag!" Any day but today.
  { id: "wochentag", skill: "woche", params: (s, rnd) => (s.zeit === 3 ? { tag: pick(rnd, [0, 1, 2, 3, 4, 5, 6].filter((t) => t !== s.tag)) } : null), events: () => [], answer: (s, p) => p.tag, after: () => [], form: "tag" },
];
// Rand, right after a carrot grew in the mole's row: "Ist die Karotte rechts vom Maulwurf?" (or links), yes or no.
export const SEITE = {
  id: "seite",
  skill: "linksrechts",
  params: (s, rnd) => (s.karotte && s.maul && s.karotte.y === s.maul.y && s.karotte.x !== s.maul.x ? { frage: rnd() < 0.5 ? "links" : "rechts" } : null),
  events: () => [],
  answer: (s, p) => ((s.karotte.x < s.maul.x ? "links" : "rechts") === p.frage ? "ja" : "nein"),
  after: () => [],
  form: "janein",
};
for (const q of [...DAY, SEITE]) byId[q.id] = q;
export const dayById = Object.fromEntries(DAY.map((q) => [q.id, q]));
export const skillOf = (q, s) => (typeof q.skill === "function" ? q.skill(s) : q.skill);

/** The pattern of the next row at the fence (the beads' rule): AB at first; once AB is sicher AAB or ABB too; with
 *  muster3 open three kinds, the more often the more it is practised. */
export function muster(rec, rnd = Math.random, now = Date.now()) {
  const dran = ["neu", "uebt", "wackelt"].includes(stand(rec, "muster3", now));
  const three = isOpen(rec, "muster3", now) && asks(rec, "muster3", now) && (dran ? rnd() < 0.7 : rnd() < often(rec, "muster3", now) + 0.2);
  const unit = three ? pick(rnd, UNITS3) : wasSure(rec, "muster2") ? pick(rnd, UNITS2) : UNITS2[0];
  const k = shuffled(rnd, BLUMEN);
  return unit.map((i) => k[i]);
}
/** The weather of a new day: often the same as the day before, so a different yesterday is worth asking about. */
const weather = (s, rnd) => (s.tag >= 0 && rnd() < 0.3 ? s.wetter[s.tag] : pick(rnd, WETTER));

/**
 * What happens before a carrot grows, without a question: a new day (before the first one, or after the night)
 * with its sunrise, and a new row at the fence (at the start, or once the row is full), planted by the owl two
 * units long so the pattern can be seen. Returns the events.
 */
export function morning(rec, state, rnd = Math.random, now = Date.now()) {
  const w = create(state);
  const out = [];
  const send = (e) => w.send(e) && out.push(e);
  if (w.state.zeit === null || w.state.zeit === 3) {
    send({ type: "tag", wetter: weather(w.state, rnd) });
    send({ type: "auf" });
  }
  if (!w.state.muster.length || full(w.state)) {
    send({ type: "anfangen", muster: muster(rec, rnd, now) });
    for (let i = 0; i < 2 * w.state.muster.length; i++) send({ type: "pflanzen", blume: nth(w.state.muster, i) });
  }
  return out;
}

/** "Ist die Karotte rechts vom Maulwurf?" right after the carrot grew, as often as its skill should come; or null. */
export function seite(rec, state, rnd = Math.random, now = Date.now()) {
  if (!asks(rec, "linksrechts", now) || rec.wrongRow >= 3 || rnd() >= often(rec, "linksrechts", now)) return null;
  const p = SEITE.params(state, rnd);
  return p ? { id: SEITE.id, skill: SEITE.skill, form: SEITE.form, p, events: [], answer: SEITE.answer(state, p), after: [] } : null;
}

/** The positions of the rest of one time of day, after the carrot: the fence (once or twice), the owl's clapping,
 *  the pots, before and after the sun wanders on, the night, and the week row at night (Rand). */
export const DAY_RUN = {
  positions: [
    { id: "zaun", questions: ["fehler", "luecke", "naechstes"], most: 1 },
    { id: "zaun2", questions: ["naechstes"], most: 1, chance: 0.5 },
    { id: "klang", questions: ["nachmachen", "takt", "uebertragen"], most: 1, shuffle: true, chance: 0.5 },
    { id: "toepfe", questions: ["wachsend"], most: 1, chance: 0.5 },
    { id: "vor", questions: ["tun"], most: 1, chance: 0.6 },
    { id: "nach", questions: ["jetztSagt", "jetzt"], most: 1 },
    { id: "nacht", questions: ["dauer"], most: 1 },
    { id: "woche", questions: ["gestern", "wetter", "wochentag"], most: 1, shuffle: true },
  ],
  min: 0,
  max: 3,
};
const ZAUN = new Set(["zaun", "zaun2"]);
/** How often a question comes when its skill is due, on top of its skill's chance: the plain way to ask first, the
 *  gap, the owl's mistake and her claim less often. */
const QCHANCE = { luecke: 0.5, fehler: 0.4, jetztSagt: 0.4 };

/**
 * The rest of one time of day, after the carrot and the guesses, on the world as it is. The one owl of every place
 * (gamerun.js) picks the questions; what is not asked the owl does herself and the child sees it (rule, 29.11.:
 * what a child has learned, the owl does): a flower is planted at each fence position, and the sun wanders on
 * once. While the garden is new to the child, one question at most. Returns the steps, each
 * { id, skill, form, p, events, answer, after } or a plain step { id, plain: true, events }.
 */
export function day(rec, state, rnd = Math.random, now = Date.now()) {
  const base = context(rec);
  const ctx = { ...base, z0: state.zeit };
  const played = SKILLS.reduce((a, k) => a + ctx.answers(k), 0);
  const run = { ...DAY_RUN, max: played < 20 ? 1 : DAY_RUN.max };
  const memo = new Map();
  const params = (q, s, at) => {
    const k = `${q.id}@${at}:${JSON.stringify(s)}`;
    if (!memo.has(k)) memo.set(k, q.params(s, rnd, ctx));
    return memo.get(k);
  };
  const ahead = (q, s, p) => {
    const f = create(s);
    q.events(f.state, p).forEach((e) => f.send(e));
    return f;
  };
  const offer = (q, s, chosen, at) => {
    const p = params(q, s, at);
    if (!p) return [];
    const skill = skillOf(q, ahead(q, s, p).state);
    if (ctx.easy && isRand(skill)) return [];
    // A position's own chance (the second flower, the clapping, the pots) only thins out what is sicher: a skill
    // being practised comes whenever it fits, so it is learned in fewer loops.
    const practised = ["neu", "uebt", "wackelt"].includes(stand(rec, skill, now));
    return [{ skill, p, chance: practised ? 1 : (run.positions[at].chance ?? 1) * (QCHANCE[q.id] ?? 1) }];
  };
  const events = (q, s, p) => {
    const f = ahead(q, s, p);
    const ev = q.events(s, p);
    return [...ev, ...q.after(f.state, p, q.answer(f.state, p))];
  };
  // What the owl does herself at the end of a position: plants a flower, lets the sun wander on.
  const pass = (at, s, before) => {
    const id = run.positions[at].id;
    if (ZAUN.has(id)) return !full(s) && !gap(s) && s.blumen.length === before ? [{ type: "pflanzen", blume: nth(s.muster, s.blumen.length) }] : [];
    if (id === "nach") return s.zeit !== null && s.zeit === ctx.z0 && s.zeit < 3 ? [{ type: "weiter" }] : [];
    return [];
  };
  const lens = [];
  const chosen = GameRun.plan(run, {
    rec,
    rnd,
    now,
    world: create(state),
    byId: dayById,
    offer: (q, s, c, at) => ((lens[at] ??= s.blumen.length), offer(q, s, c, at)),
    events,
    pass: (at, s) => pass(at, s, lens[at] ?? s.blumen.length),
  });
  const w = create(state);
  const steps = [];
  for (let at = 0; at < run.positions.length; at++) {
    const before = w.state.blumen.length;
    for (const c of chosen.filter((x) => x.at === at)) {
      const f = w.fork();
      const ev = c.q.events(f.state, c.p);
      if (!ev.every((e) => f.send(e))) continue;
      const skill = skillOf(c.q, f.state);
      if (!asks(rec, skill, now)) continue;
      const answer = c.q.answer(f.state, c.p);
      const after = c.q.after(f.state, c.p, answer);
      if (!after.every((e) => f.send(e))) continue;
      w.state = f.state;
      steps.push({ id: c.q.id, skill, form: c.q.form, p: c.p, events: ev, answer, after });
    }
    const plain = pass(at, w.state, before);
    if (plain.length && plain.every((e) => w.send(e))) steps.push({ id: "selbst", plain: true, events: plain });
  }
  return steps;
}
