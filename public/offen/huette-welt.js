// The hut of the open Tal (#/huette): a ladder race against the owl, out of a ball machine (asked 29.11.: one
// action, several questions; who wins depends on which colour each needs and which balls are in the machine). A
// simulated world like the other places: the state, the events that change it, the question catalogue and the plan
// of a race, in one file. Pure, no screen: huette.js draws it, tools/check-offen.mjs plays it in Node.
//
// The skills are chance and data (the Grundschule's "Daten, Häufigkeit und Wahrscheinlichkeit"): what can come,
// what comes for sure, what comes more likely, reading a column picture. A race:
//   1. Balls roll into the ball machine: red, blue, now and then yellow. "Sind es etwa 2 oder etwa 10 Kugeln?"
//   2. Beside the machine two ladders lead up to the window of the hut, a red one and a blue one. "Welche Farbe
//      kommt öfter aus dem Automaten? Die nimmst du!" The child climbs the ladder of that colour, the owl the
//      other. (Before the child knows "eher", the owl gives the child the colour with more balls.)
//   3. "Dreh am Automaten!" One ball comes out, by chance: each ball inside is as likely as the others. It becomes a
//      rung on the ladder of its colour, and the one who climbs there goes up a rung; a yellow ball belongs to
//      nobody and goes into the small basket. So the ladders and the basket are a column picture of the draws.
//   4. After most draws one question: can a yellow ball come now, does a red one come for sure, which colour comes
//      more likely, can the owl still win, do you win for sure now, who wins more likely, how many balls do you
//      still need, are you both as high.
//   Whoever has as many rungs as the ladder is high is at the window first and wins. Then, now and then: of which
//   colour came the most (the ladders and the basket are the columns).
// The chance is honest (decided 29.11.): the draws are a random order of the balls, nothing is fixed in advance
// against the child. What lets the child win most races is the filling: the child takes (or is given) the colour
// with more balls, and the owl's colour has fewer. When the owl wins anyway, "eher" is not "sicher".
// The order is drawn when the race starts, so the owl can plan its questions over the whole race (gamerun.js),
// the same way as the playground's dice.
//
// State:
//   ziel    the rungs to the window (2 to 5)
//   glas    the balls in the machine: { rot, blau, gelb }
//   brett   the balls drawn this race: { rot, blau, gelb } (red and blue are the rungs of the ladders, yellow the basket)
//   farben  null, or { kind, eule }: whose ladder is which colour (red or blue)
//   sieger  null, or who reached the window first
// Events:
//   { type: "einfuellen", kugeln, ziel }   balls roll into the empty machine; a new race
//   { type: "waehlen", farbe }             the child takes red or blue, the owl the other
//   { type: "ziehen", farbe }              one ball of this colour comes out of the machine
//   { type: "leeren" }                     the race is over: machine, ladders and basket are emptied

import { paar, naeher } from "./spielplatz-welt.js";
import * as GameRun from "./gamerun.js";

export const FARBEN = ["rot", "blau", "gelb"];
/** The two colours of the ladders; yellow is nobody's. */
export const LEITERN = ["rot", "blau"];
/** The skills of the hut, in the order the parents' page shows them. The race also asks for skills of other
 *  places: estimating (the playground's), as many or not (the picnic's), how many are still missing (zerlegen). */
export const SKILLS = ["moeglich", "gewiss", "eher", "saeulen"];
export const MAX = 15; // balls in the machine at most
export const OTHER = { rot: "blau", blau: "rot" };

const between = (rnd, lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
const answers = (rec, id) => (rec.skills[id] ? rec.skills[id].right + rec.skills[id].wrong : 0);
const none = () => ({ rot: 0, blau: 0, gelb: 0 });
export const total = (o) => FARBEN.reduce((a, f) => a + (o[f] ?? 0), 0);
/** The colours with at least one ball in o. */
export const present = (o) => FARBEN.filter((f) => o[f] > 0);
/** The colour with the most balls in o, or null when two share the most (or o is empty). */
export function most(o) {
  const [a, b] = present(o).sort((x, y) => o[y] - o[x]);
  return a && (!b || o[a] > o[b]) ? a : null;
}

export const empty = () => ({ ziel: 0, glas: none(), brett: none(), farben: null, sieger: null });

/** The colour of a player's ladder, and how many rungs they still need. */
export const farbeOf = (s, wer) => s.farben?.[wer] ?? null;
export const need = (s, wer) => s.ziel - s.brett[farbeOf(s, wer)];

const valid = (k, ziel) =>
  k && Number.isInteger(ziel) && ziel >= 2 && ziel <= 5 && FARBEN.every((f) => Number.isInteger(k[f] ?? 0) && (k[f] ?? 0) >= 0) && total(k) <= MAX && Math.max(k.rot ?? 0, k.blau ?? 0) >= ziel;

const RULES = {
  einfuellen: (s, e) => (!total(s.glas) && !total(s.brett) && valid(e.kugeln, e.ziel) ? { ...empty(), ziel: e.ziel, glas: { ...none(), ...e.kugeln } } : null),
  waehlen: (s, e) => (s.ziel && !s.farben && LEITERN.includes(e.farbe) && !total(s.brett) ? { ...s, farben: { kind: e.farbe, eule: OTHER[e.farbe] } } : null),
  ziehen: (s, e) => {
    if (!s.farben || s.sieger || !FARBEN.includes(e.farbe) || !(s.glas[e.farbe] > 0)) return null;
    const brett = { ...s.brett, [e.farbe]: s.brett[e.farbe] + 1 };
    const sieger = brett[e.farbe] === s.ziel && e.farbe !== "gelb" ? (s.farben.kind === e.farbe ? "kind" : "eule") : null;
    return { ...s, glas: { ...s.glas, [e.farbe]: s.glas[e.farbe] - 1 }, brett, sieger };
  },
  leeren: (s) => (s.sieger ? empty() : null),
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

/** One ball by chance, each ball in the machine as likely as the others. */
export function draw(glas, rnd = Math.random) {
  let r = Math.floor(rnd() * total(glas));
  return FARBEN.find((f) => (r -= glas[f]) < 0);
}

/** The balls in the order they will come out: drawn one by one by chance, until one of the ladders is full. */
export function reihe(glas, ziel, rnd = Math.random) {
  const g = { ...glas };
  const b = none();
  const out = [];
  while (total(g) && Math.max(b.rot, b.blau) < ziel) {
    const f = draw(g, rnd);
    g[f]--;
    b[f]++;
    out.push(f);
  }
  return out;
}

/**
 * The chance that the child wins from here, exactly (the balls are few): the next ball is each ball inside with the
 * same chance. 1: sure, 0: impossible. Read from the world for "Wer gewinnt eher?" and "sicher".
 */
export function chance(s) {
  if (s.sieger) return s.sieger === "kind" ? 1 : 0;
  const k = farbeOf(s, "kind");
  const e = farbeOf(s, "eule");
  const memo = new Map();
  const p = (a, b, g, nk, ne) => {
    if (nk === 0) return 1;
    if (ne === 0) return 0;
    if (a < nk && b < ne) return 0.5; // nobody can win any more (cannot happen: the bigger colour fills its ladder)
    if (a < nk) return 0;
    if (b < ne) return 1;
    const key = `${a},${b},${g},${nk},${ne}`;
    if (memo.has(key)) return memo.get(key);
    const t = a + b + g;
    const v = (a / t) * p(a - 1, b, g, nk - 1, ne) + (b / t) * p(a, b - 1, g, nk, ne - 1) + (g ? (g / t) * p(a, b, g - 1, nk, ne) : 0);
    memo.set(key, v);
    return v;
  };
  return p(s.glas[k], s.glas[e], s.glas.gelb, need(s, "kind"), need(s, "eule"));
}
/** Can this player still win: enough balls of their colour are left. */
export const kannNoch = (s, wer) => s.glas[farbeOf(s, wer)] >= need(s, wer);

// ---- The question catalogue --------------------------------------------------------------------------------
//   id, skill; params (s, rnd, ctx) => p or null; answer (s, p) => read from the world; after (s, p) => events
//   that follow the answer; form: janein (tick or cross) | farbe (a ball of each colour) | wer (the child or the
//   owl) | saeule (tap a ladder or the basket) | wahl (cards with numbers)
// ctx: { sure(id), easy }
export const QUESTIONS = [
  // "Sind im Automaten etwa 2 oder etwa 10 Kugeln?" Right after they rolled in; then the owl says how many.
  {
    id: "etwa",
    skill: "schaetzen",
    params: (s, rnd) => {
      if (s.farben || total(s.brett) || total(s.glas) < 6) return null;
      const zahlen = paar(total(s.glas), 20, rnd);
      return zahlen ? { zahlen } : null;
    },
    answer: (s, p) => naeher(total(s.glas), p.zahlen),
    form: "wahl",
  },
  // "Welche Farbe kommt öfter aus dem Automaten? Die nimmst du!" Red or blue, one clearly more (at first at least
  // twice as many and two more, once sicher just more). The child takes the right one, after the answer.
  {
    id: "nimm",
    skill: "eher",
    params: (s, rnd, ctx) => {
      if (s.farben) return null;
      const [a, b] = [Math.max(s.glas.rot, s.glas.blau), Math.min(s.glas.rot, s.glas.blau)];
      if (a === b || (!ctx.sure("eher") && (a < 2 * b || a - b < 2))) return null;
      return {};
    },
    answer: (s) => (s.glas.rot > s.glas.blau ? "rot" : "blau"),
    options: () => [...LEITERN],
    after: (s, p, answer) => [{ type: "waehlen", farbe: answer }],
    form: "farbe",
  },
  // "Wer gewinnt eher, du oder die Eule?" Only when it is clear, and the balls and the ladders say the same (a
  // child judges by both: more balls of my colour, fewer rungs to go).
  {
    id: "wer",
    skill: "eher",
    params: (s) => (klar(s) ? {} : null),
    answer: (s) => (chance(s) > 0.5 ? "kind" : "eule"),
    form: "wer",
  },
  // "Hast du mehr Chance zu gewinnen als die Eule?" (or "Hat die Eule mehr Chance als du?") The same, as yes or no.
  {
    id: "mehrChance",
    skill: "eher",
    params: (s, rnd) => (klar(s) ? { wer: pick(rnd, ["kind", "eule"]) } : null),
    answer: (s, p) => ((chance(s) > 0.5) === (p.wer === "kind") ? "ja" : "nein"),
    form: "janein",
  },
  // "Kann jetzt eine gelbe Kugel aus dem Automaten kommen?" Half the time a colour that is inside (yes), half the
  // time one that is not, most often one that just ran out.
  {
    id: "kann",
    skill: "moeglich",
    params: (s, rnd) => {
      if (s.sieger || !s.farben) return null;
      const yes = present(s.glas);
      const no = FARBEN.filter((f) => !s.glas[f]);
      const gone = no.filter((f) => s.brett[f] > 0);
      if (no.length && rnd() < 0.5) return { farbe: pick(rnd, gone.length && rnd() < 0.7 ? gone : no) };
      return { farbe: pick(rnd, yes) };
    },
    answer: (s, p) => (s.glas[p.farbe] > 0 ? "ja" : "nein"),
    form: "janein",
  },
  // "Kann die Eule noch gewinnen?" (or you): no when fewer balls of her colour are left than she still needs.
  {
    id: "kannGewinnen",
    skill: "moeglich",
    params: (s, rnd) => {
      if (s.sieger || !s.farben) return null;
      const no = ["eule", "kind"].filter((w) => !kannNoch(s, w));
      if (no.length) return { wer: no[0] };
      return rnd() < 0.35 ? { wer: "eule" } : null;
    },
    answer: (s, p) => (kannNoch(s, p.wer) ? "ja" : "nein"),
    form: "janein",
  },
  // "Kommt jetzt sicher eine rote Kugel aus dem Automaten?" Asked about a colour that is inside.
  {
    id: "sicher",
    skill: "gewiss",
    params: (s, rnd) => {
      if (s.sieger || !s.farben) return null;
      const inside = present(s.glas);
      const only = inside.length === 1;
      return only || rnd() < 0.2 ? { farbe: pick(rnd, inside) } : null;
    },
    answer: (s, p) => (s.glas[p.farbe] === total(s.glas) ? "ja" : "nein"),
    form: "janein",
  },
  // "Gewinnst du jetzt sicher?" (yes once the owl cannot win any more) or "Gewinnt die Eule jetzt sicher?" (asked
  // when she is ahead or as high: no, the child can still win).
  {
    id: "sicherGewinnen",
    skill: "gewiss",
    params: (s, rnd) => {
      if (s.sieger || !s.farben || !total(s.brett)) return null;
      const p = chance(s);
      if (p === 1) return { wer: "kind" };
      if (p === 0) return { wer: "eule" };
      const vorn = s.brett[farbeOf(s, "eule")] >= s.brett[farbeOf(s, "kind")] ? "eule" : "kind";
      return rnd() < 0.3 ? { wer: vorn } : null;
    },
    answer: (s, p) => ((p.wer === "kind" ? chance(s) : 1 - chance(s)) === 1 ? "ja" : "nein"),
    form: "janein",
  },
  // "Welche Farbe kommt öfter aus dem Automaten?" Two or three colours inside, one clearly the most.
  {
    id: "eher",
    skill: "eher",
    params: (s, rnd, ctx) => {
      if (s.sieger || !s.farben) return null;
      const inside = present(s.glas);
      const top = most(s.glas);
      if (inside.length < 2 || !top) return null;
      const second = Math.max(...inside.filter((f) => f !== top).map((f) => s.glas[f]));
      if (!ctx.sure("eher") && (s.glas[top] < 2 * second || s.glas[top] - second < 2)) return null;
      return {};
    },
    answer: (s) => most(s.glas),
    options: (s) => present(s.glas),
    form: "farbe",
  },
  // "Wie viele Kugeln brauchst du noch bis zum Fenster?" The rungs still missing on the child's ladder.
  {
    id: "brauchst",
    skill: "zerlegen5",
    params: (s) => (!s.sieger && s.farben && s.ziel >= 3 && s.brett[farbeOf(s, "kind")] >= 1 && need(s, "kind") >= 1 ? { zahlen: Array.from({ length: Math.min(s.ziel, 4) }, (_, i) => i + 1) } : null),
    answer: (s) => need(s, "kind"),
    form: "wahl",
  },
  // "Seid ihr beide gleich hoch?" When the two ladders are as high or one rung apart.
  {
    id: "gleich",
    skill: "gleich",
    params: (s) => {
      if (s.sieger || !s.farben) return null;
      const [k, e] = [s.brett[farbeOf(s, "kind")], s.brett[farbeOf(s, "eule")]];
      return k + e >= 2 && Math.abs(k - e) <= 1 ? {} : null;
    },
    answer: (s) => (s.brett.rot === s.brett.blau ? "ja" : "nein"),
    form: "janein",
  },
  // "Von welcher Farbe kamen die meisten Kugeln?" The two ladders and the basket, one the highest.
  {
    id: "meiste",
    skill: "saeulen",
    params: (s) => (present(s.brett).length >= 2 && most(s.brett) ? {} : null),
    answer: (s) => most(s.brett),
    form: "saeule",
  },
];
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

/** "Wer gewinnt eher" is clear: the chance is far from even, and the one ahead has more balls of their colour and
 *  needs no more rungs than the other. */
function klar(s) {
  if (s.sieger || !s.farben) return false;
  const p = chance(s);
  if (p > 0.25 && p < 0.75) return false;
  const [wer, ander] = p > 0.5 ? ["kind", "eule"] : ["eule", "kind"];
  return s.glas[farbeOf(s, wer)] > s.glas[farbeOf(s, ander)] && need(s, wer) <= need(s, ander);
}

export const context = (rec) => ({ sure: (id) => !!rec.skills[id]?.wasSure, easy: rec.wrongRow >= 3 });

/** How far the child is: "neu" (2 rungs, a few balls, only "can it come"), "lernt" (3 rungs), "kann" (3 to 5
 *  rungs, up to 15 balls, now and then yellow). Three wrong in a row: "neu" again. */
export function stufe(rec) {
  const ctx = context(rec);
  if (ctx.easy || (!ctx.sure("moeglich") && answers(rec, "moeglich") < 8)) return "neu";
  if (!ctx.sure("moeglich")) return "lernt";
  return "kann";
}

/**
 * The balls and the ladders for the next race. The child's colour (the one with more balls) is chosen at random,
 * red or blue. "neu": 2 rungs, 2 or 3 of the child's colour, 1 of the owl's. "lernt": 3 rungs, the child's colour
 * one or two more than the owl's, now and then one yellow. "kann": 3 to 5 rungs, up to 15 balls, often yellow;
 * the owl's colour sometimes has fewer than she needs (she cannot win: "Kann die Eule noch gewinnen?"). The
 * child's chance to win is about 4 in 5 on average (tools/check-offen.mjs counts it).
 */
export function pour(rec, rnd = Math.random) {
  const st = stufe(rec);
  const k = pick(rnd, LEITERN);
  const e = OTHER[k];
  const kugeln = none();
  let ziel;
  if (st === "neu") {
    ziel = 2;
    kugeln[k] = between(rnd, 2, 3);
    kugeln[e] = 1;
  } else if (st === "lernt") {
    ziel = 3;
    kugeln[k] = between(rnd, 3, 4);
    kugeln[e] = kugeln[k] - between(rnd, 1, 2);
    if (rnd() < 0.3) kugeln.gelb = 1;
  } else {
    ziel = between(rnd, 3, rec.skills.gewiss?.wasSure ? 5 : 4);
    kugeln[k] = ziel + between(rnd, 1, 3);
    kugeln[e] = rnd() < 0.25 ? ziel - 1 : between(rnd, ziel, kugeln[k] - 1);
    kugeln.gelb = Math.min(between(rnd, 0, 3), MAX - total(kugeln));
  }
  return { type: "einfuellen", kugeln, ziel };
}

// The positions of a race: right after the balls rolled in, the choice of the colour, before the first draw, then
// one after each draw (the last: the race is over, only the columns are asked).
const ZUG = ["kann", "kannGewinnen", "sicher", "sicherGewinnen", "eher", "wer", "mehrChance", "brauchst", "gleich"];
export const MIN = 3;
export const MAX_FRAGEN = 7;

/**
 * One race, from a state right after the balls rolled in. Returns { steps, reihe }: each step { id, skill, form, p,
 * answer, options, after } or a plain step { id, plain: true, events } ("ziehen" with `tap: true`: the child turns
 * the machine; "waehlen": the owl gives the child its colour).
 */
export function plan(rec, state, rnd = Math.random, now = Date.now()) {
  const st = stufe(rec);
  const ctx = context(rec);
  const order = reihe(state.glas, state.ziel, rnd);
  const positions = [
    { id: "start", questions: ["etwa"], most: 1 },
    { id: "wahl", questions: ["nimm"], most: 1 },
    { id: "vorher", questions: ["wer", "mehrChance", "kannGewinnen"], most: 1, shuffle: true },
  ];
  order.forEach((f, t) => positions.push(t < order.length - 1 ? { id: `zug@${t}`, questions: ZUG, most: 1, shuffle: true } : { id: "ende", questions: ["meiste"], most: 1 }));
  const majority = state.glas.rot === state.glas.blau ? pick(rnd, LEITERN) : state.glas.rot > state.glas.blau ? "rot" : "blau";
  /** The plain events at the end of a position: the colours, then the next ball. */
  const pass = (at, s) => {
    if (at === 1) return s.farben ? [] : [{ type: "waehlen", farbe: majority }];
    if (at >= 2 && at - 2 < order.length && !s.sieger) return [{ type: "ziehen", farbe: order[at - 2] }];
    return [];
  };
  const memo = new Map();
  const offer = (q, s, chosen, at) => {
    if (st === "neu" && q.id !== "kann") return [];
    if (st === "lernt" && ["wer", "mehrChance", "sicherGewinnen", "brauchst"].includes(q.id)) return [];
    // Who wins more likely: once a race.
    if ((q.id === "wer" || q.id === "mehrChance") && chosen.some((c) => c.q.id === "wer" || c.q.id === "mehrChance")) return [];
    const key = `${q.id}@${at}`;
    if (!memo.has(key)) memo.set(key, q.params(s, rnd, ctx));
    const p = memo.get(key);
    return p ? [{ skill: q.skill, p, chance: at < 3 ? 0.7 : 0.75 }] : [];
  };
  const events = (q, s, p) => (q.after ? q.after(s, p, q.answer(s, p)) : []);
  const world = create(state);
  const run = { positions, min: st === "neu" ? 1 : MIN, max: MAX_FRAGEN };
  const chosen = GameRun.plan(run, { rec, rnd, now, world, byId, offer, events, pass });

  const w = create(state);
  const steps = [];
  const plain = (e) => {
    if (!w.send(e)) return;
    steps.push({ id: e.type, plain: true, tap: e.type === "ziehen", events: [e] });
  };
  positions.forEach((pos, at) => {
    for (const c of chosen.filter((x) => x.at === at)) {
      const q = c.q;
      const answer = q.answer(w.state, c.p);
      const after = q.after ? q.after(w.state, c.p, answer) : [];
      const options = q.options?.(w.state, c.p) ?? null;
      const f = w.fork();
      if (!after.every((e) => f.send(e))) continue;
      steps.push({ id: q.id, skill: c.skill, form: q.form, p: c.p, answer, options, after });
      for (const e of after) w.send(e);
    }
    for (const e of pass(at, w.state)) plain(e);
  });
  return { steps, reihe: order };
}
