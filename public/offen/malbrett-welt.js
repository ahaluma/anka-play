// The drawing boards of the open Tal (#/malbrett, the plan "Orte nach Fragenkatalog", 30.11.): two little boards side
// by side, each with nine fields (three by three): the owl's on the left, the child's on the right. A simulated world
// like the picnic: the state, the events that change it, the question catalogue and the plan of a round, all in one
// file. Pure, no screen: malbrett.js draws it, tools/check-offen.mjs plays it in Node.
//
// The setup never changes (asked for 30.11.: "easy setup, like the picnic"): two boards, red and blue chalk. Only the
// dots on them change. A round has up to three looks, each starts with clean boards:
//   1. the owl draws on her board: copy it exactly (genau)
//   2. both boards drawn, nearly alike: find what differs (vergleichen)
//   3. Rand: half a picture, the line in the middle: draw the other half (symmetrie)
// Each skill from all five perspectives (docs/FRAGENKATALOG.md):
//   genau       👁️ "Welches Bild ist genau gleich?" (three little boards)  ✋ "Mal es nach!"
//               🔍 "Die Eule malt nach. Wo kommt der nächste Punkt hin?"   ✅ "Hat die Eule genau gleich gemalt?"
//               🔑 "Mal es nach, aber in Blau!"
//   vergleichen 👁️ "Ein Feld ist anders. Tipp darauf!"  ✋ "Mach die Tafeln wieder gleich!" (two fields)
//               🔍 "Wie viele Felder sind anders?"  ✅ "Die Tafeln sind gleich. Stimmt das?"
//               🔑 "Schau gut hin!" The board is covered, one field changes: "Welches Feld ist jetzt anders?"
//
// State:
//   links, rechts  the nine fields of each board, row by row: "rot", "blau" or null
//   zu             the owl's board is covered
//   spiegel        the line down the middle of the child's board is drawn (symmetry)
//   zeig           the field the owl points at, or null

import * as GameRun from "./gamerun.js";

/** The skills of the drawing boards, in the order the parents' page shows them (Rand last). */
export const SKILLS = ["genau", "vergleichen", "symmetrie"];
export const FARBEN = ["rot", "blau"];
export const FELDER = 9;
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

const leer = () => Array(FELDER).fill(null);
export const empty = () => ({ links: leer(), rechts: leer(), zu: false, spiegel: false, zeig: null });
const ok = (b) => Array.isArray(b) && b.length === FELDER && b.every((x) => x === null || FARBEN.includes(x));
/** The fields where two boards differ. */
export const anders = (a, b) => a.map((x, i) => (x !== b[i] ? i : -1)).filter((i) => i >= 0);
/** The field mirrored at the middle column. */
export const spiegelt = (i) => i - (i % 3) + (2 - (i % 3));

const RULES = {
  wischen: () => empty(),
  links: (s, e) => (ok(e.felder) && !s.zu ? { ...s, links: [...e.felder] } : null),
  rechts: (s, e) => (ok(e.felder) ? { ...s, rechts: [...e.felder] } : null),
  malen: (s, e) => (e.at >= 0 && e.at < FELDER && FARBEN.includes(e.farbe) && s.rechts[e.at] !== e.farbe ? { ...s, rechts: s.rechts.map((x, i) => (i === e.at ? e.farbe : x)) } : null),
  weg: (s, e) => (e.at >= 0 && e.at < FELDER && s.rechts[e.at] !== null ? { ...s, rechts: s.rechts.map((x, i) => (i === e.at ? null : x)) } : null),
  zudecken: (s) => (!s.zu ? { ...s, zu: true } : null),
  aendern: (s, e) => (s.zu && e.at >= 0 && e.at < FELDER && (e.farbe === null || FARBEN.includes(e.farbe)) && s.links[e.at] !== e.farbe ? { ...s, links: s.links.map((x, i) => (i === e.at ? e.farbe : x)) } : null),
  aufdecken: (s) => (s.zu ? { ...s, zu: false } : null),
  spiegel: (s) => ({ ...s, spiegel: true }),
  zeigen: (s, e) => (e.at >= 0 && e.at < FELDER ? { ...s, zeig: e.at } : null),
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

/** A picture of three or four dots, in one colour or two. */
export function bild(rnd, n = between(rnd, 3, 4), bunt = rnd() < 0.5) {
  const b = leer();
  const farbe = pick(rnd, FARBEN);
  for (const i of shuffled(rnd, [...Array(FELDER).keys()]).slice(0, n)) b[i] = bunt ? pick(rnd, FARBEN) : farbe;
  return b;
}
/** The picture with one field changed: a dot away, a dot more, or the other colour. */
export function geaendert(rnd, b, not = []) {
  const i = pick(rnd, [...Array(FELDER).keys()].filter((k) => !not.includes(k)));
  const c = [...b];
  c[i] = b[i] === null ? pick(rnd, FARBEN) : rnd() < 0.5 ? null : FARBEN.find((f) => f !== b[i]);
  return { bild: c, at: i };
}
/** The picture with one dot moved to an empty field. */
export function verschoben(rnd, b) {
  const c = [...b];
  const von = pick(rnd, lesen(b));
  c[pick(rnd, [...Array(FELDER).keys()].filter((i) => b[i] === null))] = b[von];
  c[von] = null;
  return c;
}
const lesen = (b) => [...Array(FELDER).keys()].filter((i) => b[i] !== null);
const frisch = (links, rechts = leer()) => [{ type: "wischen" }, { type: "links", felder: links }, { type: "rechts", felder: rechts }];

// ---- The question catalogue -------------------------------------------------------------------------------
//   params (s, rnd, ctx) => p, or null; events: what happens right before it is asked (each look starts with clean
//   boards); answer: read from the world after the events; after: what happens with the answer; form: karte (three
//   little boards), felder (fields to draw, any order), feld (one field), janein, zahl
export const QUESTIONS = [
  // ---- genau
  {
    id: "waehle",
    skill: "genau",
    params: (s, rnd) => {
      const b = bild(rnd);
      const x = geaendert(rnd, b);
      const y = geaendert(rnd, b, [x.at]);
      return { bild: b, karten: shuffled(rnd, [b, x.bild, y.bild]) };
    },
    events: (s, p) => frisch(p.bild),
    answer: (s, p) => p.karten.findIndex((k) => !anders(k, s.links).length),
    after: (s) => [{ type: "rechts", felder: s.links }],
    form: "karte",
  },
  {
    id: "nach",
    skill: "genau",
    params: (s, rnd, ctx) => (ctx.answers("genau") >= 2 ? { bild: bild(rnd) } : null),
    events: (s, p) => frisch(p.bild),
    answer: (s) => lesen(s.links),
    after: (s) => lesen(s.links).map((at) => ({ type: "malen", at, farbe: s.links[at] })),
    form: "felder",
  },
  {
    id: "naechstes",
    skill: "genau",
    params: (s, rnd, ctx) => {
      if (ctx.answers("genau") < 2) return null;
      const b = bild(rnd, 4);
      const k = between(rnd, 1, 2);
      const r = leer();
      lesen(b).slice(0, k).forEach((i) => (r[i] = b[i]));
      return { bild: b, rechts: r };
    },
    events: (s, p) => frisch(p.bild, p.rechts),
    answer: (s) => lesen(s.links).filter((i) => s.rechts[i] === null),
    after: (s) => lesen(s.links).filter((i) => s.rechts[i] === null).map((at) => ({ type: "malen", at, farbe: s.links[at] })),
    form: "feld",
  },
  {
    id: "genauStimmt",
    skill: "genau",
    params: (s, rnd, ctx) => {
      if (ctx.answers("genau") < 3) return null;
      const b = bild(rnd);
      return { bild: b, rechts: rnd() < 0.5 ? b : geaendert(rnd, b).bild };
    },
    events: (s, p) => frisch(p.bild, p.rechts),
    answer: (s) => (anders(s.links, s.rechts).length ? "nein" : "ja"),
    after: (s) => [{ type: "rechts", felder: s.links }],
    form: "janein",
  },
  // 🔑 The same picture in the other colour: the places stay, only the colour changes. Three little boards: the
  // places in the other colour, other places in the other colour, the places in the same colour.
  {
    id: "blau",
    skill: "genau",
    params: (s, rnd, ctx) => {
      if (ctx.answers("genau") < 3) return null;
      const b = bild(rnd, between(rnd, 3, 4), false);
      const farbe = FARBEN.find((f) => f !== b.find((x) => x));
      const um = (k) => k.map((x) => (x ? farbe : null));
      return { bild: b, farbe, karten: shuffled(rnd, [um(b), um(verschoben(rnd, b)), b]) };
    },
    events: (s, p) => frisch(p.bild),
    answer: (s, p) => p.karten.findIndex((k) => !anders(k, s.links.map((x) => (x ? p.farbe : null))).length),
    after: (s, p) => lesen(s.links).map((at) => ({ type: "malen", at, farbe: p.farbe })),
    form: "karte",
  },
  // ---- vergleichen
  {
    id: "anders",
    skill: "vergleichen",
    params: (s, rnd) => {
      const b = bild(rnd);
      return { bild: b, rechts: geaendert(rnd, b).bild };
    },
    events: (s, p) => frisch(p.bild, p.rechts),
    answer: (s) => anders(s.links, s.rechts)[0],
    after: (s) => [{ type: "rechts", felder: s.links }],
    form: "feld",
  },
  {
    id: "richten",
    skill: "vergleichen",
    params: (s, rnd, ctx) => {
      if (ctx.answers("vergleichen") < 2) return null;
      const b = bild(rnd);
      const x = geaendert(rnd, b);
      return { bild: b, rechts: geaendert(rnd, x.bild, [x.at]).bild };
    },
    events: (s, p) => frisch(p.bild, p.rechts),
    answer: (s) => anders(s.links, s.rechts),
    after: (s) => [{ type: "rechts", felder: s.links }],
    form: "felder",
  },
  {
    id: "wieviele",
    skill: "vergleichen",
    params: (s, rnd, ctx) => {
      if (ctx.answers("vergleichen") < 2) return null;
      const b = bild(rnd);
      let r = b;
      const at = [];
      for (let k = between(rnd, 1, 3); k > 0; k--) {
        const x = geaendert(rnd, r, at);
        r = x.bild;
        at.push(x.at);
      }
      return { bild: b, rechts: r, zahlen: [1, 2, 3] };
    },
    events: (s, p) => frisch(p.bild, p.rechts),
    answer: (s) => anders(s.links, s.rechts).length,
    after: (s) => [{ type: "rechts", felder: s.links }],
    form: "zahl",
  },
  // ✅ The owl points at a field: "Hier ist es anders." Right or not?
  {
    id: "zeigStimmt",
    skill: "vergleichen",
    params: (s, rnd, ctx) => {
      if (ctx.answers("vergleichen") < 3) return null;
      const b = bild(rnd);
      const x = geaendert(rnd, b);
      return { bild: b, rechts: x.bild, zeig: rnd() < 0.5 ? x.at : pick(rnd, [...Array(FELDER).keys()].filter((i) => i !== x.at)) };
    },
    events: (s, p) => [...frisch(p.bild, p.rechts), { type: "zeigen", at: p.zeig }],
    answer: (s) => (anders(s.links, s.rechts).includes(s.zeig) ? "ja" : "nein"),
    after: (s) => [{ type: "rechts", felder: s.links }],
    form: "janein",
  },
  // 🔑 "Schau gut hin!" The owl's board is covered, one field changes; the child taps it on the owl's board.
  {
    id: "merken",
    skill: "vergleichen",
    params: (s, rnd, ctx) => {
      if (ctx.answers("vergleichen") < 3) return null;
      const b = bild(rnd);
      const x = geaendert(rnd, b);
      return { bild: b, at: x.at, farbe: x.bild[x.at] };
    },
    events: (s, p) => [{ type: "wischen" }, { type: "links", felder: p.bild }, { type: "zudecken" }, { type: "aendern", at: p.at, farbe: p.farbe }, { type: "aufdecken" }],
    answer: (s, p) => p.at,
    after: () => [],
    form: "linksfeld",
  },
  // ---- Rand: symmetrie. The left column and the middle are drawn; the right column is the left one mirrored.
  {
    id: "haelfte",
    skill: "symmetrie",
    params: (s, rnd) => {
      const b = leer();
      const farbe = pick(rnd, FARBEN);
      const links = shuffled(rnd, [0, 3, 6]).slice(0, between(rnd, 1, 2));
      links.forEach((i) => (b[i] = farbe));
      if (rnd() < 0.5) b[pick(rnd, [1, 4, 7])] = farbe;
      return { rechts: b };
    },
    events: (s, p) => [{ type: "wischen" }, { type: "spiegel" }, { type: "rechts", felder: p.rechts }],
    answer: (s) => [0, 3, 6].filter((i) => s.rechts[i] !== null).map(spiegelt),
    after: (s) => [0, 3, 6].filter((i) => s.rechts[i] !== null).map((i) => ({ type: "malen", at: spiegelt(i), farbe: s.rechts[i] })),
    form: "felder",
  },
];
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

/** The run of one round: copying, comparing, the other half. */
export const RUN = {
  positions: [
    { id: "malen", questions: ["waehle", "nach", "naechstes", "genauStimmt", "blau"], most: 1, shuffle: true },
    { id: "vergleichen", questions: ["anders", "richten", "wieviele", "zeigStimmt", "merken"], most: 1, shuffle: true },
    { id: "spiegel", questions: ["haelfte"], most: 1 },
  ],
  min: 1,
  max: 3,
};
const EASY = 6;
const FIRST = { genau: "waehle", vergleichen: "anders" };

function context(rec) {
  const answers = (k) => (rec.skills[k] ? rec.skills[k].right + rec.skills[k].wrong : 0);
  return { answers };
}

/**
 * One round at the boards: the questions chosen by the one owl of every place (gamerun.js), each right after its
 * events. Every look starts with clean boards, so the owl has nothing to do in between. Returns { steps, end }.
 */
export function plan(rec, state, rnd = Math.random, now = Date.now()) {
  const ctx = context(rec);
  const easy = ["genau", "vergleichen"].reduce((a, k) => a + ctx.answers(k), 0) < EASY;
  const run = { ...RUN, max: easy ? 1 : RUN.max };
  const memo = new Map();
  const offer = (q, s, chosen, at) => {
    if (easy && FIRST[q.skill] !== q.id) return [];
    const k = `${q.id}@${at}:${JSON.stringify(s)}`;
    if (!memo.has(k)) memo.set(k, q.params(s, rnd, ctx));
    const p = memo.get(k);
    return p ? [{ skill: q.skill, p }] : [];
  };
  const events = (q, s, p) => {
    const f = create(s);
    const ev = q.events(s, p);
    ev.forEach((e) => f.send(e));
    return [...ev, ...q.after(f.state, p, q.answer(f.state, p))];
  };
  const chosen = GameRun.plan(run, { rec, rnd, now, world: create(state), byId, offer, events });
  const w = create(state);
  const steps = [];
  for (const c of chosen) {
    const f = w.fork();
    const ev = c.q.events(f.state, c.p);
    if (!ev.every((e) => f.send(e))) continue;
    const answer = c.q.answer(f.state, c.p);
    if (answer === undefined || answer === null || answer === -1) continue;
    const after = c.q.after(f.state, c.p, answer);
    if (!after.every((e) => f.send(e))) continue;
    w.state = f.state;
    steps.push({ id: c.q.id, skill: c.skill, form: c.q.form, p: c.p, events: ev, answer, after });
  }
  return { steps, end: [{ type: "wischen" }] };
}
