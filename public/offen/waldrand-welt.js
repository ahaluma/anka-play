// The beads of the open Tal (#/waldrand; the edge of the wood with its garland, birds and nests until 29.11., asked
// for as a simpler everyday setting for the same run): a necklace the child threads, then the beads are tidied into
// bowls. The words below still say garland, nest and bird for the necklace, the bowls and the owl's hand. A
// simulated world like the pond, the meadow, the garden and the hut. The state, the events that change it, the
// question catalogue and the plan of a round, all in one file. Pure, no screen: waldrand.js draws it,
// tools/check-offen.mjs plays it in Node.
//
// The game is a loop:
//   1. "Tipp auf den Korb!" (said once a visit; after that the basket only nods): every tap hangs the next thing on
//      the garland between the two trees: rot, blau, rot, blau … Free, nothing to get wrong. The garland is
//      the child's trace: it shows the pattern every later question asks about.
//   2. The garland goes on: "Was kommt als Nächstes an die Girlande?" The child's answer is hung up (a wrong
//      one is put right by the owl), so the garland grows by the answers. Later the wind blows one thing away:
//      "Was fehlt an der Girlande?"
//   3. Birds come and take the garland down, one thing each: "In welches Nest gehört der Zapfen?" Each nest has a
//      sign, the thing it collects. The nests stay while the child is here and fill up: their content is the next
//      trace. Once sorting is sicher, the sign falls off a nest that holds two things or more: then only what is
//      inside says where a thing goes (a rule that is not said). And the cuckoo comes: it lays a thing that does
//      not belong into a nest: "Was passt in diesem Nest nicht?"
//   4. Later the owl claps a rhythm, a pattern to listen to: "Hör gut zu! Die Eule klatscht und stampft." Then:
//      "Was kommt jetzt? Klatschen oder stampfen?" Or later: "Hör gut zu und mach es nach!"
//   5. The wind takes the rest of the garland, a new one starts.
// Every question comes right after the event that makes its state; the answer is read from the world.
//
// State:
//   muster    the pattern of this garland (a unit, repeated), e.g. ["rot", "blau"]
//   girlande  what hangs on the string, left to right; null where the wind blew a thing away
//   nester    [{ zeichen, schild, drin }] the nests: the thing they collect, whether the sign still hangs on it,
//             what is inside (oldest first)
//   vogel     the thing a bird holds over the nests, or null
//   takt      the owl's rhythm, { muster, schlaege } (its unit and the beats heard so far), or null
// Events:
//   { type: "anfangen", muster }    a new garland: an empty string, this pattern
//   { type: "haengen", ding }       the next thing is hung at the end (the child's tap, its answer, the owl's fix)
//   { type: "wind", at }            the wind blows the thing at `at` away: a gap
//   { type: "flicken", ding }       the gap is filled again
//   { type: "nest", zeichen }       a new nest with this sign appears (one per kind, four at most)
//   { type: "schild", nest }        the sign falls off a nest
//   { type: "abholen" }             a bird takes the last thing off the garland and holds it over the nests
//   { type: "ablegen", nest }       the bird puts it into this nest
//   { type: "kuckuck", nest, ding, at }   the cuckoo lays a thing into a nest, at place `at` among the others
//   { type: "rauswerfen", nest, at }      the thing at `at` is thrown out of the nest
//   { type: "abwehen" }             the wind takes the rest of the garland
//   { type: "takt", muster }        the owl starts a rhythm: no beat yet
//   { type: "schlag", ding }        the owl claps or stamps: one beat (the next of the rhythm, or the child's)
//   { type: "still" }               the rhythm is over

import { isOpen, often, stand, asks } from "./skills.js";
import * as GameRun from "./gamerun.js";

/** The four kinds of bead: a red ball, a blue cube, a yellow flower, a green drop (colour and shape both tell them apart). */
export const THINGS = ["rot", "blau", "gelb", "gruen"];
/** The skills of the edge of the wood, in the order the parents' page shows them. */
export const SKILLS = ["muster2", "muster3", "rhythmus", "sortieren", "regel"];
/** The two sounds of the owl's rhythm. */
export const KLAENGE = ["klatsch", "stampf"];
/** Beats of a rhythm at most. */
export const TAKT = 10;
/** Things on the garland at most (it must fit a small phone in one line). */
export const LAENGE = 8;
/** Things shown in a nest at most: once more come in, the oldest drops out. */
export const VOLL = 4;
const UNITS2 = [[0, 1], [0, 0, 1], [0, 1, 1]];
const UNITS3 = [[0, 1, 2], [0, 0, 1, 2], [0, 1, 1, 2], [0, 1, 2, 2]];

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
const answers = (rec, id) => (rec.skills[id] ? rec.skills[id].right + rec.skills[id].wrong : 0);
const DRAN = ["neu", "uebt", "wackelt"];

export const empty = () => ({ muster: [], girlande: [], nester: [], vogel: null, takt: null });
/** What belongs at place i of a garland made of `muster`. */
export const nth = (muster, i) => muster[i % muster.length];
/** The kinds of a pattern, in the order they first come. */
export const kinds = (muster) => [...new Set(muster)];
const nestOf = (s, ding) => s.nester.findIndex((n) => n.zeichen === ding);

const RULES = {
  anfangen: (s, e) => (e.muster?.length >= 2 && e.muster.every((d) => THINGS.includes(d)) && !s.vogel ? { ...s, muster: [...e.muster], girlande: [] } : null),
  haengen: (s, e) => (THINGS.includes(e.ding) && s.girlande.length < LAENGE && !s.girlande.includes(null) ? { ...s, girlande: [...s.girlande, e.ding] } : null),
  wind: (s, e) => (s.girlande[e.at] && !s.girlande.includes(null) ? { ...s, girlande: s.girlande.map((d, i) => (i === e.at ? null : d)) } : null),
  flicken: (s, e) => (THINGS.includes(e.ding) && s.girlande.includes(null) ? { ...s, girlande: s.girlande.map((d) => d ?? e.ding) } : null),
  nest: (s, e) => (THINGS.includes(e.zeichen) && nestOf(s, e.zeichen) < 0 && s.nester.length < THINGS.length ? { ...s, nester: [...s.nester, { zeichen: e.zeichen, schild: true, drin: [] }] } : null),
  schild: (s, e) => (s.nester[e.nest]?.schild ? { ...s, nester: s.nester.map((n, i) => (i === e.nest ? { ...n, schild: false } : n)) } : null),
  abholen: (s) => (!s.vogel && s.girlande.length && !s.girlande.includes(null) ? { ...s, girlande: s.girlande.slice(0, -1), vogel: s.girlande.at(-1) } : null),
  ablegen: (s, e) => (s.vogel && s.nester[e.nest] ? { ...s, vogel: null, nester: s.nester.map((n, i) => (i === e.nest ? { ...n, drin: [...n.drin, s.vogel].slice(-VOLL) } : n)) } : null),
  kuckuck: (s, e) => {
    const n = s.nester[e.nest];
    if (!n || !THINGS.includes(e.ding) || e.ding === n.zeichen || !(e.at >= 0 && e.at <= n.drin.length) || n.drin.some((d) => d !== n.zeichen)) return null;
    const drin = [...n.drin];
    drin.splice(e.at, 0, e.ding);
    return { ...s, nester: s.nester.map((x, i) => (i === e.nest ? { ...x, drin } : x)) };
  },
  rauswerfen: (s, e) => (s.nester[e.nest]?.drin[e.at] ? { ...s, nester: s.nester.map((n, i) => (i === e.nest ? { ...n, drin: n.drin.filter((d, j) => j !== e.at) } : n)) } : null),
  abwehen: (s) => (s.vogel ? null : { ...s, girlande: [] }),
  takt: (s, e) => (e.muster?.length >= 2 && e.muster.every((d) => KLAENGE.includes(d)) && new Set(e.muster).size === 2 ? { ...s, takt: { muster: [...e.muster], schlaege: [] } } : null),
  schlag: (s, e) => (s.takt && KLAENGE.includes(e.ding) && s.takt.schlaege.length < TAKT ? { ...s, takt: { ...s.takt, schlaege: [...s.takt.schlaege, e.ding] } } : null),
  still: (s) => (s.takt ? { ...s, takt: null } : null),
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

// ---- The question catalogue --------------------------------------------------------------------------------
//   id       unique name
//   skill    the skill it counts for: a name, or (s, p) => name
//   events   (s, p) => what happens right before it is asked (seen; the screen announces it)
//   answer   (s, p) => the right answer, read from the world after the events
//   after    (s, p, answer) => what happens after it (the right thing is hung up, put into its nest …)
//   form     ding: a thing chosen from cards below | nest: tap a nest | drin: tap a thing in a nest |
//            klang: clap or stamp chosen from two cards | nach: the child claps and stamps the beats back
export const QUESTIONS = [
  // "Was kommt als Nächstes an die Girlande?" The answer is hung up, so the garland grows.
  {
    id: "naechstes",
    skill: (s) => (kinds(s.muster).length >= 3 ? "muster3" : "muster2"),
    events: () => [],
    answer: (s) => nth(s.muster, s.girlande.length),
    after: (s, p, answer) => [{ type: "haengen", ding: answer }],
    form: "ding",
  },
  // "Was fehlt an der Girlande?" The wind blew one thing away, not the first two (they start the pattern).
  {
    id: "luecke",
    skill: (s) => (kinds(s.muster).length >= 3 ? "muster3" : "muster2"),
    events: (s, p) => [{ type: "wind", at: p.at }],
    answer: (s, p) => nth(s.muster, p.at),
    after: (s, p, answer) => [{ type: "flicken", ding: answer }],
    form: "ding",
  },
  // "In welches Nest gehört der Zapfen?" A bird takes the last thing off the garland. While the nest has its sign
  // it is sorting by a sign; once the sign fell off, only what is inside shows it (the rule).
  {
    id: "nest",
    skill: (s) => (s.nester[nestOf(s, s.vogel)]?.schild ? "sortieren" : "regel"),
    events: () => [{ type: "abholen" }],
    answer: (s) => nestOf(s, s.vogel),
    after: (s, p, answer) => [{ type: "ablegen", nest: answer }],
    form: "nest",
  },
  // "Was passt in diesem Nest nicht?" The cuckoo lays a thing of another kind among the others.
  {
    id: "kuckuck",
    skill: "regel",
    events: (s, p) => [{ type: "kuckuck", nest: p.nest, ding: p.ding, at: p.at }],
    answer: (s, p) => p.at,
    after: (s, p) => [{ type: "rauswerfen", nest: p.nest, at: p.at }],
    form: "drin",
  },
  // "Hör gut zu! Die Eule klatscht und stampft." The rhythm twice (and later a little more): "Was kommt jetzt?"
  {
    id: "takt",
    skill: "rhythmus",
    events: (s, p) => [{ type: "takt", muster: p.muster, perlen: p.perlen }, ...Array.from({ length: p.n }, (_, i) => ({ type: "schlag", ding: nth(p.muster, i) }))],
    answer: (s) => nth(s.takt.muster, s.takt.schlaege.length),
    after: (s, p, answer) => [{ type: "schlag", ding: answer }, { type: "still" }],
    form: "klang",
  },
  // "Hör gut zu und mach es nach!" Four beats; the child claps and stamps them back. The answer is the beats.
  {
    id: "nachmachen",
    skill: "rhythmus",
    events: (s, p) => [{ type: "takt", muster: p.muster, perlen: p.perlen }, ...Array.from({ length: 4 }, (_, i) => ({ type: "schlag", ding: nth(p.muster, i) }))],
    answer: (s) => s.takt.schlaege.join(" "),
    after: () => [{ type: "still" }],
    form: "nach",
  },
];
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));
export const skillOf = (q, s, p) => (typeof q.skill === "function" ? q.skill(s, p) : q.skill);

/** Is a skill being practised (new, practised, wobbly)? */
const dran = (rec, id, now) => DRAN.includes(stand(rec, id, now));
/** Comes a question for this skill now? Almost always while it is practised, rarely once it is sicher. */
const want = (rec, id, rnd, now) => isOpen(rec, id, now) && rnd() < often(rec, id, now);

/**
 * The pattern of the next garland. Very easy at first: AB with two kinds. Once AB is sicher now and then AAB or
 * ABB; with muster3 open three kinds (ABC, AABC …), drawn by how much each is practised.
 */
export function muster(rec, rnd = Math.random, now = Date.now()) {
  const three = isOpen(rec, "muster3", now) && (dran(rec, "muster3", now) ? rnd() < 0.7 : rnd() < often(rec, "muster3", now) + 0.2);
  const two = rec.skills.muster2?.wasSure ? pick(rnd, UNITS2) : UNITS2[0];
  const unit = three ? pick(rnd, UNITS3) : two;
  const k = shuffled(rnd, THINGS);
  return unit.map((i) => k[i]);
}

/** The owl's rhythm: AB at first (klatsch, stampf or stampf, klatsch), later AAB or ABB too. */
export function rhythmus(rec, rnd = Math.random) {
  const unit = answers(rec, "rhythmus") < 4 ? UNITS2[0] : pick(rnd, UNITS2);
  const k = shuffled(rnd, KLAENGE);
  return unit.map((i) => k[i]);
}

/** How many the child hangs by tapping: the pattern twice, but the garland keeps room for two answers. */
export const taps = (m) => Math.min(m.length * 2, LAENGE - 2);

/** The skill a question counts for, read on the world right after its events (the bead the bird holds). */
const skillAfter = (q, s, p) => {
  const f = create(s);
  q.events(f.state, p).forEach((e) => f.send(e));
  return skillOf(q, f.state, p);
};

/** What each question of the run asks about, chosen on the world as it is then (null: it does not fit). */
const PARAMS = {
  naechstes: (s) => (s.girlande.length < LAENGE ? {} : null),
  luecke: (s, rnd) => (s.girlande.length >= 4 ? { at: between(rnd, 2, s.girlande.length - 1) } : null),
  nest: (s) => (s.girlande.length ? {} : null),
  kuckuck: (s, rnd) => {
    const ohne = s.nester.map((n, i) => ({ n, i })).filter(({ n }) => !n.schild && n.drin.length >= 2 && n.drin.every((d) => d === n.zeichen));
    if (!ohne.length) return null;
    const { n, i } = pick(rnd, ohne);
    return { nest: i, ding: pick(rnd, THINGS.filter((d) => d !== n.zeichen)), at: between(rnd, 0, n.drin.length) };
  },
  // The owl's rhythm, a pattern to listen to; once it was heard four times, sometimes to clap back. With two kinds
  // of bead it is the necklace's own pattern (the first kind a clap, the other a stamp), so the child hears the
  // same pattern it just threaded (29.11.); while the rhythm is new, only when the necklace is AB.
  takt: (s, rnd, rec, m) => {
    const r = beats(rec, m, rnd);
    return { ...r, n: r.muster.length * 2 + (answers(rec, "rhythmus") < 4 ? 0 : between(rnd, 0, r.muster.length - 1)) };
  },
  nachmachen: (s, rnd, rec, m) => beats(rec, m, rnd),
};
function beats(rec, m, rnd) {
  const ks = kinds(m);
  const fromKette = ks.length === 2 && (answers(rec, "rhythmus") >= 4 || m.length === 2);
  return { muster: fromKette ? m.map((d) => (d === ks[0] ? "klatsch" : "stampf")) : rhythmus(rec, rnd), perlen: fromKette ? m : null };
}

/** The GameRun of the beads (review, 29.11.: planned by the one owl of every place, gamerun.js): the necklace goes
 *  on (once or twice), a gap the wind made, the birds take beads into the bowls (once or twice), the cuckoo, the
 *  owl's rhythm. A round is filled up only with skills being practised; a round with nothing else asks one. */
export const RUN = {
  positions: [
    { id: "kette", questions: ["naechstes"], most: 1 },
    { id: "kette2", questions: ["naechstes"], most: 1 },
    { id: "luecke", questions: ["luecke"], most: 1 },
    { id: "vogel", questions: ["nest"], most: 1 },
    { id: "vogel2", questions: ["nest"], most: 1 },
    { id: "kuckuck", questions: ["kuckuck"], most: 1 },
    { id: "takt", questions: ["nachmachen", "takt"], most: 1 },
  ],
  min: 2,
  max: 4,
};

/**
 * One round on the world as it is (the nests stay from the rounds before). Returns
 *   { before, taps, steps: [{ id, skill, form, p, events, answer, after }], end }
 * `before` makes the new garland and the nests it needs (seen, not said); then the child taps `taps` times,
 * each tap one "haengen" of the pattern (the screen sends them). Each step's events come right before its
 * question, its `after` right after it. The owl plays the round ahead on a copy of the world.
 */
export function plan(rec, state = empty(), rnd = Math.random, now = Date.now()) {
  const w = create(state);
  const m = muster(rec, rnd, now);
  const before = [{ type: "anfangen", muster: m }];
  for (const d of kinds(m)) if (!w.state.nester.some((n) => n.zeichen === d)) before.push({ type: "nest", zeichen: d });
  // Once sorting is sicher and the rule is open, a sign falls off a nest that holds two of its kind or more.
  for (const e of before) w.send(e);
  if (isOpen(rec, "regel", now))
    w.state.nester.forEach((n, i) => {
      if (!n.schild || n.drin.length < 2 || rnd() >= 0.6) return;
      before.push({ type: "schild", nest: i });
      w.send({ type: "schild", nest: i });
    });
  const tapCount = taps(m);
  for (let i = 0; i < tapCount; i++) w.send({ type: "haengen", ding: nth(m, i) });

  const early = answers(rec, "muster2") < 6;
  // Sorting by the sign is gemeistert but the rule is still to learn (found in the review, 29.11.): before the birds
  // come, the owl sorts into nests with a sign herself, without a question, and a sign falls off once its nest
  // holds two. Before, no nest ever filled once sorting had left the Fragenkatalog, so the rule never came again.
  // The same while sorting is sicher and the rule is being practised: then the rule needs nests that fill, not
  // more questions about the signs.
  const owlSorts = asks(rec, "regel", now) && (!asks(rec, "sortieren", now) || (dran(rec, "regel", now) && !dran(rec, "sortieren", now)));
  const nestSkill = (st) => (st.nester[nestOf(st, st.girlande.at(-1))]?.schild ? "sortieren" : "regel");
  const sorting = (st) => {
    const f = create(st);
    const out = [];
    for (let k = 0; owlSorts && k < 3 && f.state.girlande.length > 1 && nestSkill(f.state) === "sortieren"; k++) {
      if (!f.send({ type: "abholen" })) break;
      const nest = nestOf(f.state, f.state.vogel);
      const ev = [{ type: "ablegen", nest }];
      f.send(ev[0]);
      const n = f.state.nester[nest];
      if (n.schild && n.drin.length >= 2) (ev.push({ type: "schild", nest }), f.send(ev[1]));
      out.push([{ type: "abholen" }], ev);
    }
    return out; // [events, after, events, after, ...]
  };
  const SORT = RUN.positions.findIndex((x) => x.id === "vogel") - 1;

  // The round as a GameRun of the one owl of every place (gamerun.js, review 29.11.).
  const memo = new Map();
  const params = (id, st, at) => {
    const k = `${id}@${at}:${JSON.stringify(st)}`;
    if (!memo.has(k)) memo.set(k, PARAMS[id](st, rnd, rec, m));
    return memo.get(k);
  };
  const offer = (q, st, chosen, at) => {
    const pos = RUN.positions[at].id;
    if (early) return (pos === "kette" && q.id === "naechstes") || (pos === "vogel" && q.id === "nest") ? [{ skill: skillAfter(q, st, {}), p: {}, always: true }] : [];
    const p = params(q.id, st, at);
    if (!p) return [];
    const chance = pos === "kette2" || pos === "luecke" ? 0.5 : q.id === "nachmachen" ? (answers(rec, "rhythmus") >= 4 ? 0.4 : 0) : 1;
    return chance ? [{ skill: skillAfter(q, st, p), p, chance }] : [];
  };
  const events = (q, st, p) => {
    const f = create(st);
    const ev = q.events(f.state, p);
    ev.forEach((e) => f.send(e));
    return [...ev, ...q.after(f.state, p, q.answer(f.state, p))];
  };
  const pass = (at, st) => (at === SORT ? sorting(st).flat() : []);
  const chosen = GameRun.plan(RUN, { rec, rnd, now, world: w.fork(), byId, offer, events, pass });

  // The round on the real necklace, in the order of the positions.
  const steps = [];
  let sorted = false;
  const sortNow = () => {
    sorted = true;
    const ev = sorting(w.state);
    for (let i = 0; i < ev.length; i += 2) {
      for (const e of [...ev[i], ...ev[i + 1]]) w.send(e);
      steps.push({ id: "sortiert", plain: true, events: ev[i], after: ev[i + 1] });
    }
  };
  for (const c of [...chosen, null]) {
    if (!sorted && (c === null || c.at > SORT)) sortNow();
    if (!c) break;
    const { q, p } = c;
    const ev = q.events(w.state, p);
    const ahead = w.fork();
    if (!ev.every((e) => ahead.send(e))) continue;
    const skill = skillOf(q, ahead.state, p);
    if (!asks(rec, skill, now)) continue; // only questions in the child's Fragenkatalog
    const answer = q.answer(ahead.state, p);
    const after = q.after(ahead.state, p, answer);
    if (!after.every((e) => ahead.send(e))) continue;
    for (const e of [...ev, ...after]) w.send(e);
    steps.push({ id: q.id, skill, form: q.form, p, events: ev, answer, after });
  }
  return { before, taps: tapCount, steps, end: [{ type: "abwehen" }] };
}
