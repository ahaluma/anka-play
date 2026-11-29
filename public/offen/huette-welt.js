// The hut of the open Tal (#/huette) as a simulated world, the same way as the pond, the meadow and the garden:
// the state, the events that change it, the question catalogue and the loop, all in one file. Pure, no screen:
// huette.js draws it, tools/check-offen.mjs plays it in Node.
//
// The skills here are new in the Tal: chance and data (the Grundschule's "Daten, Häufigkeit und
// Wahrscheinlichkeit", the one field of school maths no place had yet). Not counting or comparing amounts (the
// pond), not sorting by a rule (the nests): here the child says what can come out of a glass of marbles, what
// comes for sure, what comes more likely, and reads a small column picture of what came out.
//
// The game is a loop, like the garden:
//   1. Marbles roll into the empty glass (seen, not said: the picture shows it). Red, blue, yellow.
//      Once the child has answered a few times, now and then a question comes right away.
//   2. "Zieh eine Kugel aus dem Glas!" (said once a round; after that the glass only nods, 28.11.): the child taps
//      the glass and one marble comes out, by chance, weighted by how many of each colour are inside. That is free
//      and cannot be wrong. The marble goes into the basket of its colour and
//      piles up there as a column, so the child's own draws build a column picture (the trace).
//   3. After a draw, often one question about the glass as it is now: "Kann jetzt eine gelbe Kugel aus dem Glas
//      kommen?" (after the last yellow came out: no), "Kommt jetzt sicher eine rote Kugel aus dem Glas?", "Welche
//      Farbe kommt eher aus dem Glas?", or about the baskets: "In welchem Korb liegen die meisten Kugeln?".
//      The next draw then shows what the glass does.
//   Once only one colour is left in the glass, nothing is left to chance: the child does not draw on (asked
//   28.11.: drawing the last marble is for nothing). Now and then a last question ("Kommt jetzt sicher eine rote
//   Kugel aus dem Glas?" – yes; or the baskets'), then the glass and the baskets are emptied and new marbles roll in.
// So every question's state comes from a change of the state before: the child's draw, or new marbles.
//
// State:
//   glas    the marbles in the glass: { rot, blau, gelb }
//   brett   the marbles drawn this round, in a basket per colour, piled up as a column (the board): { rot, blau, gelb }
// Events:
//   { type: "einfuellen", kugeln }   marbles roll into the empty glass (the baskets are empty), 1 to 7, up to 5 of a colour
//   { type: "ziehen", farbe }        one marble of this colour comes out of the glass into its basket
//   { type: "leeren" }               one colour or none is left in the glass: the glass and the baskets are emptied

import { isOpen } from "./skills.js";
import * as GameRun from "./gamerun.js";

export const FARBEN = ["rot", "blau", "gelb"];
/** The skills of the hut, in the order the parents' page shows them. */
export const SKILLS = ["moeglich", "gewiss", "eher", "saeulen"];
export const MAX = 7; // marbles in the glass at most
export const MAX_FARBE = 5; // of one colour at most (the column on the board stays short)
/** Is anything left to chance? Two colours or more in the glass: the child draws on. */
export const open = (s) => present(s.glas).length >= 2;

const between = (rnd, lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
const wasSure = (rec, id) => !!rec.skills[id]?.wasSure;
const answers = (rec, id) => (rec.skills[id] ? rec.skills[id].right + rec.skills[id].wrong : 0);
const none = () => ({ rot: 0, blau: 0, gelb: 0 });
export const total = (o) => FARBEN.reduce((a, f) => a + (o[f] ?? 0), 0);
/** The colours with at least one marble in o. */
export const present = (o) => FARBEN.filter((f) => o[f] > 0);
/** The colour with the most marbles in o, or null when two share the most (or o is empty). */
export function most(o) {
  const [a, b] = present(o).sort((x, y) => o[y] - o[x]);
  return a && (!b || o[a] > o[b]) ? a : null;
}

export const empty = () => ({ glas: none(), brett: none() });

const valid = (k) => k && FARBEN.every((f) => Number.isInteger(k[f] ?? 0) && (k[f] ?? 0) >= 0 && (k[f] ?? 0) <= MAX_FARBE) && total(k) >= 1 && total(k) <= MAX;

const RULES = {
  einfuellen: (s, e) => (!total(s.glas) && !total(s.brett) && valid(e.kugeln) ? { ...s, glas: { ...none(), ...e.kugeln } } : null),
  ziehen: (s, e) => (FARBEN.includes(e.farbe) && s.glas[e.farbe] > 0 ? { glas: { ...s.glas, [e.farbe]: s.glas[e.farbe] - 1 }, brett: { ...s.brett, [e.farbe]: s.brett[e.farbe] + 1 } } : null),
  leeren: (s) => (present(s.glas).length <= 1 && total(s.glas) + total(s.brett) ? empty() : null),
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

/** The child's draw: one marble by chance, each marble in the glass as likely as the others. */
export function draw(state, rnd = Math.random) {
  let r = Math.floor(rnd() * total(state.glas));
  const farbe = FARBEN.find((f) => (r -= state.glas[f]) < 0);
  return { type: "ziehen", farbe };
}

// ---- The question catalogue --------------------------------------------------------------------------------
//   id       unique name
//   skill    the skill it counts for
//   params   (s, rnd, ctx) => p: what is asked about, chosen on the world as it is then (null: does not fit)
//   answer   (s, p) => the right answer, read from the world
//   options  (s, p) => what the child chooses from (form "farbe": the colours in the glass)
//   form     janein: tick or cross | farbe: a marble of each colour in the glass | saeule: tap a column on the board
// Nothing has to happen before a question: the draw before it (or the marbles rolling in) made its state.
export const QUESTIONS = [
  // "Kann jetzt eine gelbe Kugel aus dem Glas kommen?" Half the time a colour that is inside (yes), half the time
  // one that is not, most often one that just ran out: its column is on the board, the glass has none left.
  {
    id: "kann",
    skill: "moeglich",
    params: (s, rnd) => {
      if (!total(s.glas)) return null;
      const yes = present(s.glas);
      const no = FARBEN.filter((f) => !s.glas[f]);
      const gone = no.filter((f) => s.brett[f] > 0);
      if (no.length && rnd() < 0.5) return { farbe: pick(rnd, gone.length && rnd() < 0.7 ? gone : no) };
      return { farbe: pick(rnd, yes) };
    },
    answer: (s, p) => (s.glas[p.farbe] > 0 ? "ja" : "nein"),
    form: "janein",
  },
  // "Kommt jetzt sicher eine rote Kugel aus dem Glas?" Asked about a colour that is inside: yes only when every
  // marble left is of it. When the glass holds one colour, that one (yes); else one of the colours inside (no).
  {
    id: "sicher",
    skill: "gewiss",
    params: (s, rnd) => {
      const yes = present(s.glas);
      if (!yes.length) return null;
      return { farbe: pick(rnd, yes) };
    },
    answer: (s, p) => (s.glas[p.farbe] === total(s.glas) ? "ja" : "nein"),
    form: "janein",
  },
  // "Welche Farbe kommt eher aus dem Glas?" Two or three colours inside, one clearly the most: at first at least
  // twice as many and two more than any other, once it is sicher just more.
  {
    id: "eher",
    skill: "eher",
    params: (s, rnd, ctx) => {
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
  // "Von welcher Farbe liegen die meisten auf dem Brett?" Two or three columns, one the highest.
  {
    id: "meiste",
    skill: "saeulen",
    params: (s) => (present(s.brett).length >= 2 && most(s.brett) ? {} : null),
    answer: (s) => most(s.brett),
    form: "saeule",
  },
];
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

export const context = (rec) => ({ sure: (id) => wasSure(rec, id), answers: (id) => answers(rec, id), easy: rec.wrongRow >= 3 });

/**
 * The marbles for the next round, always two colours or more (one colour leaves nothing to draw). Very easy at
 * first (asked for the garden 28.11.: it starts with one or two steps): two or three marbles, one of them of
 * another colour, so a round is one or two draws. Then three to five marbles. Once "möglich" is sicher, four to
 * seven marbles of two or three colours, often one colour much more than the others (for "eher"). Three wrong
 * in a row: small and plain again.
 */
export function pour(rec, rnd = Math.random) {
  const ctx = context(rec);
  const kugeln = none();
  const colours = [...FARBEN].sort(() => rnd() - 0.5);
  if (ctx.easy || (!ctx.sure("moeglich") && ctx.answers("moeglich") < 8)) {
    kugeln[colours[0]] = between(rnd, 1, 2);
    kugeln[colours[1]] = 1;
  } else if (!ctx.sure("moeglich")) {
    kugeln[colours[0]] = between(rnd, 1, 3);
    kugeln[colours[1]] = between(rnd, 1, 2);
  } else {
    const r = rnd();
    if (r < 0.5) {
      // one colour much more: 4 or 5 against 1 (and maybe 1 of a third)
      kugeln[colours[0]] = between(rnd, 4, 5);
      kugeln[colours[1]] = 1;
      if (rnd() < 0.4) kugeln[colours[2]] = 1;
    } else {
      kugeln[colours[0]] = between(rnd, 1, 3);
      kugeln[colours[1]] = between(rnd, 1, 3);
      if (rnd() < 0.5) kugeln[colours[2]] = Math.min(between(rnd, 1, 2), MAX - total(kugeln));
    }
  }
  return { type: "einfuellen", kugeln };
}

// The questions of the hut, planned by the one owl of every place (gamerun.js, review 29.11.): a run here is one
// moment of the round (right after the marbles rolled in, after a draw, at the end), with at most one question;
// the catalogue's questions in a new order each time, each with the chance of its skill's stand. A moment without a
// question is fine, the next draw comes; but a round never ends without one (29.11.: "Dreh am Automaten!", the ball
// rolls out, the machine is emptied and nothing came of it): the end of a round that had none always asks.
const MOMENT = { anfang: 0.5, zug: 0.6, ende: 0.6 };

/**
 * What comes now, as [] or [step]:
 *   "anfang"  right after the marbles rolled in, before the first draw: from the eighth answer on, every second time
 *   "zug"     after a draw, while two colours or more are left: most times one question
 *   "ende"    one colour is left, the round ends: often one last question (sure: yes; the colour that ran out; the board)
 * `must`: the round had no question yet, so this moment asks one (the end of a round, when any question fits).
 * A step: { id, skill, form, p, answer, options }.
 */
export function ask(rec, state, when, rnd = Math.random, now = Date.now(), must = false) {
  const ctx = context(rec);
  if (when === "anfang" && !ctx.sure("moeglich") && ctx.answers("moeglich") < 8) return [];
  if (when === "zug" && !open(state)) return [];
  if (when === "ende" && open(state)) return [];
  const ids = ctx.easy ? ["moeglich"] : SKILLS;
  const run = { positions: [{ id: when, questions: QUESTIONS.map((q) => q.id), most: 1 }], min: must ? 1 : 0, max: 1, shuffle: true };
  const offer = (q, s) => {
    if (!ids.includes(q.skill)) return [];
    const p = q.params(s, rnd, ctx);
    return p ? [{ skill: q.skill, p, chance: MOMENT[when] }] : [];
  };
  const world = { state, fork: () => ({ state, send: () => true }) };
  return GameRun.plan(run, { rec, rnd, now, world, byId, offer }).map(({ q, skill, p }) => ({ id: q.id, skill, form: q.form, p, answer: q.answer(state, p), options: q.options?.(state, p) ?? null }));
}
