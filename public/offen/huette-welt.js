// The hut of the open Tal (#/huette): a ladder race against the owl, out of a ball machine (asked 29.11.: one
// action, several questions; who wins depends on which colour each needs and which balls are in the machine). A
// simulated world like the other places: the state, the events that change it, the question catalogue and the plan
// of a race, in one file. Pure, no screen: huette.js draws it, tools/check-offen.mjs plays it in Node.
//
// The skills are chance and data (the Grundschule's "Daten, Häufigkeit und Wahrscheinlichkeit"): what can come,
// what comes for sure, what comes more likely, reading a column picture. A race:
//   1. Two ladders lead up to the windows of the hut, a red one and a blue one. The child climbs one colour, the
//      owl the other ("Du bist Rot, die Eule ist Blau.").
//   2. Balls roll into the ball machine: red, blue, now and then yellow. Before the draw one question about them:
//      can a yellow ball come now, does a red one come for sure, which colour comes more often, who has the better
//      chance to climb now, can the owl win now, do you win for sure now; and
//      while both are as high, now and then the owl asks to swap colours (yes only when hers is more inside).
//   3. "Dreh am Automaten!" One ball comes out, by chance: each ball inside is as likely as the others. It becomes a
//      rung on the ladder of its colour, and the one who climbs there goes up a rung; a yellow ball belongs to
//      nobody and goes into the small basket. Then now and then: how many balls do you still need, are you both
//      as high.
//   4. The balls left in the machine roll out, new ones roll in (asked 29.11.: the same balls for the whole race
//      made it known from the start who wins, or that the owl never can; with new balls each turn it stays open).
//   Whoever has as many rungs as the ladder is high is at the window first and wins. Then, now and then: of which
//   colour came the most (the ladders and the basket are the columns).
// The chance of each draw is honest: the ball comes out by chance from the balls inside. What lets the child win
// most races is the filling: when the child is behind or level, the new balls favour its colour; when it is ahead,
// they favour the owl or are even. So the race stays close, and the owl wins now and then ("eher" is not "sicher").
// The fillings and the draws are made when the race starts, so the owl can plan its questions over the whole race
// (gamerun.js), the same way as the playground's dice.
//
// State:
//   ziel    the rungs to the window (2 to 5)
//   glas    the balls in the machine now: { rot, blau, gelb }
//   brett   the balls drawn this race: { rot, blau, gelb } (red and blue are the rungs of the ladders, yellow the basket)
//   farben  { kind, eule }: whose ladder is which colour (red or blue), or null before a race
//   sieger  null, or who reached the window first
// Events:
//   { type: "start", ziel, farbe }   a new race: empty ladders, the child climbs `farbe`, the owl the other
//   { type: "fuellen", kugeln }      the balls left roll out, these roll into the machine
//   { type: "ziehen", farbe }        one ball of this colour comes out of the machine
//   { type: "tauschen" }             the child and the owl swap colours (only while both ladders are as high)
//   { type: "leeren" }               the race is over: machine, ladders and basket are emptied

import * as GameRun from "./gamerun.js";

export const FARBEN = ["rot", "blau", "gelb"];
/** The two colours of the ladders; yellow is nobody's. */
export const LEITERN = ["rot", "blau"];
/** The skills of the hut, in the order the parents' page shows them. The race also asks for skills of other
 *  places: as many or not (the picnic's), how many are still missing (zerlegen). */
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

const valid = (k) => k && FARBEN.every((f) => Number.isInteger(k[f] ?? 0) && (k[f] ?? 0) >= 0) && total(k) <= MAX && (k.rot ?? 0) + (k.blau ?? 0) >= 1;

const RULES = {
  start: (s, e) => (!total(s.brett) && Number.isInteger(e.ziel) && e.ziel >= 2 && e.ziel <= 5 && LEITERN.includes(e.farbe) ? { ...empty(), ziel: e.ziel, farben: { kind: e.farbe, eule: OTHER[e.farbe] } } : null),
  fuellen: (s, e) => (s.farben && !s.sieger && valid(e.kugeln) ? { ...s, glas: { ...none(), ...e.kugeln } } : null),
  ziehen: (s, e) => {
    if (!s.farben || s.sieger || !FARBEN.includes(e.farbe) || !(s.glas[e.farbe] > 0)) return null;
    const brett = { ...s.brett, [e.farbe]: s.brett[e.farbe] + 1 };
    const sieger = brett[e.farbe] === s.ziel && e.farbe !== "gelb" ? (s.farben.kind === e.farbe ? "kind" : "eule") : null;
    return { ...s, glas: { ...s.glas, [e.farbe]: s.glas[e.farbe] - 1 }, brett, sieger };
  },
  tauschen: (s) => (s.farben && !s.sieger && s.brett.rot === s.brett.blau ? { ...s, farben: { kind: s.farben.eule, eule: s.farben.kind } } : null),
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

/** Who climbs when a ball of colour f comes: "kind", "eule", or null (yellow). */
export const werFarbe = (s, f) => (f === s.farben?.kind ? "kind" : f === s.farben?.eule ? "eule" : null);
/** The balls of a player's colour in the machine now. */
export const drin = (s, wer) => s.glas[farbeOf(s, wer)];

// ---- The question catalogue --------------------------------------------------------------------------------
//   id, skill; params (s, rnd, ctx) => p or null; answer (s, p) => read from the world; form: janein (tick or
//   cross) | farbe (a ball of each colour) | wer (the child or the owl) | saeule (tap a ladder or the basket) |
//   wahl (cards with numbers). `when`: "mix" (new balls are in, before the draw) or "zug" (right after a draw).
// ctx: { sure(id), answers(id) }
const vor = (s) => !s.sieger && s.farben && total(s.glas) > 0;
export const QUESTIONS = [
  // "Kann jetzt eine gelbe Kugel aus dem Automaten kommen?" Half the time a colour that is inside (yes), half the
  // time one that is not.
  {
    id: "kann",
    skill: "moeglich",
    when: "mix",
    params: (s, rnd) => {
      if (!vor(s)) return null;
      const no = FARBEN.filter((f) => !s.glas[f]);
      return { farbe: pick(rnd, no.length && rnd() < 0.5 ? no : present(s.glas)) };
    },
    answer: (s, p) => (s.glas[p.farbe] > 0 ? "ja" : "nein"),
    form: "janein",
  },
  // "Welche Farbe kann jetzt nicht aus dem Automaten kommen?" (30.11., 🔑) Exactly one colour is missing. Yellow is
  // missing most often, so it is asked only now and then; a missing red or blue always.
  {
    id: "nie",
    skill: "moeglich",
    when: "mix",
    params: (s, rnd) => {
      if (!vor(s)) return null;
      const no = FARBEN.filter((f) => !s.glas[f]);
      return no.length === 1 && (no[0] !== "gelb" || rnd() < 0.25) ? {} : null;
    },
    answer: (s) => FARBEN.find((f) => !s.glas[f]),
    options: () => FARBEN,
    form: "farbe",
  },
  // "Kann die Eule jetzt gewinnen?" (or you): she needs one rung more; yes when a ball of her colour is inside.
  {
    id: "kannGewinnen",
    skill: "moeglich",
    when: "mix",
    params: (s, rnd) => {
      if (!vor(s)) return null;
      const last = ["eule", "kind"].filter((w) => need(s, w) === 1);
      return last.length ? { wer: pick(rnd, last) } : null;
    },
    answer: (s, p) => (drin(s, p.wer) > 0 ? "ja" : "nein"),
    form: "janein",
  },
  // "Kommt jetzt sicher eine rote Kugel aus dem Automaten?" Asked about a colour that is inside.
  {
    id: "sicher",
    skill: "gewiss",
    when: "mix",
    params: (s, rnd) => (vor(s) && (present(s.glas).length === 1 || rnd() < 0.3) ? { farbe: pick(rnd, present(s.glas)) } : null),
    answer: (s, p) => (s.glas[p.farbe] === total(s.glas) ? "ja" : "nein"),
    form: "janein",
  },
  // "Die Eule sagt: Jetzt kommt sicher eine rote Kugel. Stimmt das?" (30.11., ✅) As "sicher", once the child has
  // answered that a few times.
  {
    id: "sagtSicher",
    skill: "gewiss",
    when: "mix",
    params: (s, rnd, ctx) => (vor(s) && ctx.answers("gewiss") >= 4 && (present(s.glas).length === 1 || rnd() < 0.3) ? { farbe: pick(rnd, present(s.glas)) } : null),
    answer: (s, p) => (s.glas[p.farbe] === total(s.glas) ? "ja" : "nein"),
    form: "janein",
  },
  // "Gewinnst du jetzt sicher?" (or the owl): one rung to go, and yes only when every ball inside is of that colour.
  {
    id: "sicherGewinnen",
    skill: "gewiss",
    when: "mix",
    params: (s, rnd) => {
      if (!vor(s)) return null;
      const last = ["kind", "eule"].filter((w) => need(s, w) === 1 && drin(s, w) > 0);
      const sure = last.filter((w) => drin(s, w) === total(s.glas));
      if (sure.length) return { wer: sure[0] };
      return last.length && rnd() < 0.5 ? { wer: pick(rnd, last) } : null;
    },
    answer: (s, p) => (drin(s, p.wer) === total(s.glas) ? "ja" : "nein"),
    form: "janein",
  },
  // "Welche Farbe kommt öfter aus dem Automaten?" Two or three colours inside, one clearly the most (at first at
  // least twice as many and two more than any other, once sicher just more).
  {
    id: "eher",
    skill: "eher",
    when: "mix",
    params: (s, rnd, ctx) => (vor(s) && klar(s.glas, present(s.glas), ctx) ? {} : null),
    answer: (s) => most(s.glas),
    options: (s) => present(s.glas),
    form: "farbe",
  },
  // "Die Eule sagt: Rote Kugeln kommen öfter. Stimmt das?" (30.11., ✅) As "eher", once the child has answered it a
  // few times; half the time the owl names the colour that is the most, half the time another one inside.
  {
    id: "sagtEher",
    skill: "eher",
    when: "mix",
    params: (s, rnd, ctx) => {
      if (!vor(s) || ctx.answers("eher") < 4 || !klar(s.glas, present(s.glas), ctx)) return null;
      const m = most(s.glas);
      return { farbe: rnd() < 0.5 ? m : pick(rnd, present(s.glas).filter((f) => f !== m)) };
    },
    answer: (s, p) => (most(s.glas) === p.farbe ? "ja" : "nein"),
    form: "janein",
  },
  // "Wer hat jetzt mehr Chancen hochzuklettern, du oder die Eule?" The child's and the owl's balls inside, one
  // clearly more.
  {
    id: "wer",
    skill: "eher",
    when: "mix",
    params: (s, rnd, ctx) => (vor(s) && klarWer(s, ctx) ? {} : null),
    answer: (s) => (drin(s, "kind") > drin(s, "eule") ? "kind" : "eule"),
    form: "wer",
  },
  // "Hast du jetzt mehr Chancen hochzuklettern als die Eule?" (or the owl than you): the same, as yes or no.
  {
    id: "mehrChance",
    skill: "eher",
    when: "mix",
    params: (s, rnd, ctx) => (vor(s) && klarWer(s, ctx) ? { wer: pick(rnd, ["kind", "eule"]) } : null),
    answer: (s, p) => (drin(s, p.wer) > drin(s, OTHER_WER[p.wer]) ? "ja" : "nein"),
    form: "janein",
  },
  // "Die Eule möchte die Farbe tauschen. Willst du tauschen?" (asked 29.11.) Only when both ladders are as high, so
  // a swap changes nothing but the colour; and only when one of the two colours is clearly more in the machine.
  // Yes when the owl's colour is more. The right answer is what happens: the figures change ladders, or stay.
  {
    id: "tauschen",
    skill: "eher",
    when: "mix",
    params: (s, rnd, ctx) => (vor(s) && s.brett.rot === s.brett.blau && klarWer(s, ctx) ? {} : null),
    answer: (s) => (drin(s, "eule") > drin(s, "kind") ? "ja" : "nein"),
    after: (s) => (drin(s, "eule") > drin(s, "kind") ? [{ type: "tauschen" }] : []),
    form: "janein",
  },
  // "Wie viele Kugeln brauchst du noch bis zum Fenster?" The rungs still missing on the child's ladder.
  {
    id: "brauchst",
    skill: "zerlegen5",
    when: "zug",
    params: (s) => (!s.sieger && s.farben && s.ziel >= 3 && s.brett[farbeOf(s, "kind")] >= 1 && need(s, "kind") >= 1 ? { zahlen: need(s, "kind") <= 3 ? [1, 2, 3] : [2, 3, 4] } : null),
    answer: (s) => need(s, "kind"),
    form: "wahl",
  },
  // "Seid ihr beide gleich hoch?" When the two ladders are as high or one rung apart.
  {
    id: "gleich",
    skill: "gleich",
    when: "zug",
    params: (s) => {
      if (s.sieger || !s.farben) return null;
      const [k, e] = [s.brett[farbeOf(s, "kind")], s.brett[farbeOf(s, "eule")]];
      return k + e >= 2 && Math.abs(k - e) <= 1 ? {} : null;
    },
    answer: (s) => (s.brett.rot === s.brett.blau ? "ja" : "nein"),
    form: "janein",
  },
  // "Von welcher Farbe kamen die meisten Kugeln?" At the end: the two ladders and the basket, one the highest.
  {
    id: "meiste",
    skill: "saeulen",
    when: "zug",
    params: (s) => (s.sieger && present(s.brett).length >= 2 && most(s.brett) ? {} : null),
    answer: (s) => most(s.brett),
    form: "saeule",
  },
  // "Die Eule sagt: Von den roten Kugeln kamen die meisten. Stimmt das?" (30.11., ✅) At the end, as "meiste", once
  // the child has answered that a few times.
  {
    id: "sagtMeiste",
    skill: "saeulen",
    when: "zug",
    params: (s, rnd, ctx) => {
      if (!(s.sieger && present(s.brett).length >= 2 && most(s.brett)) || ctx.answers("saeulen") < 3) return null;
      const m = most(s.brett);
      return { farbe: rnd() < 0.5 ? m : pick(rnd, present(s.brett).filter((f) => f !== m)) };
    },
    answer: (s, p) => (most(s.brett) === p.farbe ? "ja" : "nein"),
    form: "janein",
  },
];
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));
const OTHER_WER = { kind: "eule", eule: "kind" };

/** One of `colours` in o is clearly the most: at first at least twice as many and two more, once sicher more. */
function klar(o, colours, ctx) {
  const inside = colours.filter((f) => o[f] > 0);
  if (inside.length < 2) return false;
  const [a, b] = inside.map((f) => o[f]).sort((x, y) => y - x);
  if (a === b) return false;
  return ctx.sure("eher") || (a >= 2 * b && a - b >= 2);
}
/** The child's or the owl's colour is clearly more in the machine (both are inside). */
const klarWer = (s, ctx) => drin(s, "kind") > 0 && drin(s, "eule") > 0 && klar(s.glas, [farbeOf(s, "kind"), farbeOf(s, "eule")], ctx);

export const context = (rec) => ({ sure: (id) => !!rec.skills[id]?.wasSure, easy: rec.wrongRow >= 3, answers: (id) => answers(rec, id) });

/** How far the child is: "neu" (2 rungs, a few balls, only "can it come"), "lernt" (3 rungs), "kann" (3 to 5
 *  rungs, up to 12 balls, now and then yellow). Three wrong in a row: "neu" again. */
export function stufe(rec) {
  const ctx = context(rec);
  if (ctx.easy || (!ctx.sure("moeglich") && answers(rec, "moeglich") < 8)) return "neu";
  if (!ctx.sure("moeglich")) return "lernt";
  return "kann";
}

/** A new race: the rungs and the child's colour. */
export function start(rec, rnd = Math.random) {
  const st = stufe(rec);
  const ziel = st === "neu" ? 2 : st === "lernt" ? 3 : between(rnd, 3, rec.skills.gewiss?.wasSure ? 5 : 4);
  return { type: "start", ziel, farbe: pick(rnd, LEITERN) };
}

/**
 * The new balls for the next draw. Behind or level, the child's colour is favoured (more balls); ahead, the owl's
 * or even. Now and then one of the two colours is missing (it cannot come) or only one colour is inside (it comes
 * for sure), most often when someone needs only one rung more, where it decides the race. "neu": 2 to 4 balls,
 * red and blue; "lernt": up to 6, now and then one yellow; "kann": up to 12, often yellow.
 */
export function mischung(rec, s, rnd = Math.random) {
  const st = stufe(rec);
  const k = farbeOf(s, "kind");
  const e = farbeOf(s, "eule");
  const lead = s.brett[k] - s.brett[e];
  const big = st === "neu" ? 2 : st === "lernt" ? 3 : 5;
  const kugeln = { rot: 0, blau: 0, gelb: 0 };
  // For whom the balls are this time.
  // Level: now and then the owl's colour, so her offer to swap is worth taking ("tauschen").
  const fuer = lead < 0 || st === "neu" ? (rnd() < 0.92 ? k : e) : lead === 0 ? (rnd() < 0.65 ? k : e) : rnd() < 0.42 ? e : k;
  const gegen = OTHER[fuer];
  const last = need(s, "kind") === 1 || need(s, "eule") === 1;
  const r = rnd();
  if (r < (last ? 0.2 : 0.08) && st !== "neu") kugeln[fuer] = between(rnd, 1, big); // only one colour: it comes for sure
  else if (r < (last ? 0.45 : 0.22)) {
    kugeln[fuer] = between(rnd, 1, big); // the other colour is missing: it cannot come
    if (st !== "neu" && rnd() < 0.6) kugeln.gelb = between(rnd, 1, 2);
  } else {
    kugeln[gegen] = between(rnd, 1, Math.max(1, big - 1));
    kugeln[fuer] = kugeln[gegen] + between(rnd, st === "kann" && rnd() < 0.3 ? 0 : 1, big);
    if (st === "lernt" && rnd() < 0.3) kugeln.gelb = 1;
    if (st === "kann" && rnd() < 0.5) kugeln.gelb = between(rnd, 1, 3);
  }
  while (total(kugeln) > MAX) kugeln[most(kugeln) ?? fuer]--;
  return kugeln;
}

/**
 * One race, from a state right after "start". Returns { steps }: each step { id, skill, form, p, answer, options,
 * after } or a plain step { id, plain: true, events } ("fuellen": new balls roll in; "ziehen" with `tap: true`: the
 * child turns the machine).
 */
export const MIN = 3;
export const MAX_FRAGEN = 7;
export function plan(rec, state, rnd = Math.random, now = Date.now()) {
  const st = stufe(rec);
  const ctx = context(rec);
  // The race is made while the owl plans it: each filling looks at the race as it is then (who is ahead, whose
  // colour is whose after a swap), each draw is by chance from the balls inside. Kept per turn, so the race the
  // child plays is the one planned.
  const mixes = new Map();
  const draws = new Map();
  const TURNS = 40;
  const positions = [];
  for (let t = 0; t < TURNS; t++) {
    positions.push({ id: `mix@${t}`, questions: QUESTIONS.filter((q) => q.when === "mix").map((q) => q.id), most: 1, shuffle: true });
    positions.push({ id: `zug@${t}`, questions: ["brauchst", "gleich", "meiste", "sagtMeiste"], most: 1, shuffle: true });
  }
  const fill = (t, s) => {
    if (!mixes.has(t)) mixes.set(t, mischung(rec, s, rnd));
    return { type: "fuellen", kugeln: mixes.get(t) };
  };
  /** The plain events at the end of a position: after the questions on new balls the draw, after the questions
   *  on a draw the next balls. Nothing once someone is at the window. */
  const pass = (at, s) => {
    if (s.sieger) return [];
    const t = Math.floor(at / 2);
    if (at % 2 === 0) {
      if (!draws.has(t)) draws.set(t, draw(s.glas, rnd));
      return [{ type: "ziehen", farbe: draws.get(t) }];
    }
    return t + 1 < TURNS ? [fill(t + 1, s)] : [];
  };
  const memo = new Map();
  const offeredAt = new Map();
  let endAt;
  const offer = (q, s, chosen, at) => {
    // After the race only the position right after the last draw (the columns).
    if (s.sieger && (endAt ??= at) !== at) return [];
    if (st === "neu" && q.id !== "kann") return [];
    if (st === "lernt" && ["wer", "mehrChance", "sicherGewinnen", "brauchst", "tauschen"].includes(q.id)) return [];
    // Who has the better chance, or the owl's swap: once a race.
    const once = ["wer", "mehrChance", "tauschen"];
    if (once.includes(q.id) && chosen.some((c) => once.includes(c.q.id))) return [];
    const key = `${q.id}@${at}`;
    if (!memo.has(key)) memo.set(key, q.params(s, rnd, ctx));
    const p = memo.get(key);
    if (p) offeredAt.set(p, at);
    // The race's own moments (one rung to go, the owl's swap) come more often than a question about any colour.
    const chance = ["kannGewinnen", "sicherGewinnen", "tauschen"].includes(q.id) ? 1 : q.id === "sicher" ? 0.4 : 0.7;
    return p ? [{ skill: q.skill, p, chance }] : [];
  };
  let swap = null; // the owl's swap as the plan made it: it changes the race after it, so it is never cut
  const events = (q, s, p, at) => {
    const ev = q.after ? q.after(s, p) : [];
    if (ev.length) swap = { q, p };
    return ev;
  };
  const first = fill(0, state);
  const world = create(state);
  world.send(first);
  const run = { positions, min: st === "neu" ? 1 : MIN, max: MAX_FRAGEN };
  const chosen = GameRun.plan(run, { rec, rnd, now, world, byId, offer, events, pass });
  if (swap && !chosen.some((c) => c.q === swap.q)) {
    if (chosen.length >= MAX_FRAGEN) chosen.pop();
    chosen.push({ q: swap.q, skill: swap.q.skill, p: swap.p, at: offeredAt.get(swap.p) });
  }

  const w = create(state);
  const steps = [];
  const plain = (e) => {
    if (!w.send(e)) return;
    steps.push({ id: e.type, plain: true, tap: e.type === "ziehen", events: [e] });
  };
  plain(first);
  for (let at = 0; at < positions.length && !(w.state.sieger && at % 2 === 0); at++) {
    for (const c of chosen.filter((x) => x.at === at)) {
      const q = c.q;
      const after = q.after ? q.after(w.state, c.p) : [];
      steps.push({ id: q.id, skill: c.skill, form: q.form, p: c.p, answer: q.answer(w.state, c.p), options: q.options?.(w.state, c.p) ?? null, after });
      for (const e of after) w.send(e);
    }
    // The planned turn, or a new one when a question that was cut changed the race (a swap the owl did not ask).
    for (const e of pass(at, w.state)) plain(e.type === "ziehen" && !(w.state.glas[e.farbe] > 0) ? { type: "ziehen", farbe: draw(w.state.glas, rnd) } : e);
  }
  return { steps };
}
