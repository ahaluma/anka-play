// The mouse's workshop of the open Tal (#/werkstatt): solids, looking closely, copying and symmetry. A simulated
// world like the other places: the state, the events that change it, the question catalogue and the plan of a
// round, in one file. Pure, no screen: werkstatt.js draws it, tools/check-offen.mjs plays it in Node.
//
// A round:
//   1. "Tipp auf die Kiste!" (each round): the box opens and two or three solids roll onto the workbench (a ball, a
//      cube, a roll). Free, nothing to get wrong. "Tipp auf die Kugel!" Later: "Gleich stellt die Maus alles auf
//      die Rampe. Was bleibt oben liegen?" Then she does: the ball and the roll roll down into the basket, the cube
//      stays. (The event keeps its old name kippen, from the bench that tipped until 29.11.)
//   2. The mouse paints a pattern on her board (announced): "Mal das gleiche Muster!" The child paints the cells on
//      the second board and taps Fertig; the mouse puts right what differs. Or: "Welches Bild ist genau gleich?"
//      (three small pictures, two with one cell different).
//   3. Later the mouse paints half a butterfly (announced): "Mal die andere Hälfte!" Then she folds the paper, so
//      the child sees whether the halves lie on each other (only on the screen; the world does not change).
//   4. Evening: the bench and the boards are cleared.
// Every question comes right after the event that makes its state; the answer is read from the world.
//
// State:
//   bank      the solids on the workbench: ["kugel" | "wuerfel" | "rolle"]
//   korb      the solids that rolled into the basket
//   vorlage   null, or { n, felder }: the mouse's board, n × n cells, felder a string of "1" and "0"
//   kopie     null, or the child's board as such a string (the screen sends the taps)
//   falter    null, or { cols, rows, felder, rechts }: the butterfly, felder the whole board as "1"/"0" (row by
//             row), rechts the child's right half as such a string of the whole board
// Events:
//   { type: "auspacken", dinge }    the box opens: the solids onto the bench
//   { type: "kippen" }              everything onto the ramp: what rolls goes down into the basket
//   { type: "malen", n, felder }    the mouse paints her board; the child's board is empty
//   { type: "setzen", i }           the child paints (or wipes) cell i of her board
//   { type: "richten" }             the mouse puts the child's board right
//   { type: "falter", cols, rows, felder }   half a butterfly: only the left half shows
//   { type: "fluegel", i }          the child paints (or wipes) cell i of the right half
//   { type: "spiegeln" }            the mouse puts the right half right
//   { type: "abend" }               the bench, the basket and the boards are cleared

import * as GameRun from "./gamerun.js";

export const DINGE = ["kugel", "wuerfel", "rolle"];
/** What rolls when the bench tips. */
export const ROLLT = { kugel: true, rolle: true, wuerfel: false };
/** The skills of the workshop, in the order the parents' page shows them. */
export const SKILLS = ["koerper", "genau", "nachmalen", "symmetrie"];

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
const flip = (str, i) => str.slice(0, i) + (str[i] === "1" ? "0" : "1") + str.slice(i + 1);
const valid = (str, len) => typeof str === "string" && str.length === len && /^[01]+$/.test(str);

export const empty = () => ({ bank: [], korb: [], vorlage: null, kopie: null, falter: null });

/** The cells of the right half of a butterfly board, mirrored from the left: the right answer. */
export function gespiegelt(f) {
  let out = "";
  for (let r = 0; r < f.rows; r++)
    for (let c = 0; c < f.cols; c++) out += c < f.cols / 2 ? "0" : f.felder[r * f.cols + (f.cols - 1 - c)];
  return out;
}
/** Whether cell i is on the right half. */
export const rechtsHalb = (f, i) => i % f.cols >= f.cols / 2;

const RULES = {
  auspacken: (s, e) => (!s.bank.length && e.dinge?.length >= 2 && new Set(e.dinge).size === e.dinge.length && e.dinge.every((d) => DINGE.includes(d)) ? { ...s, bank: [...e.dinge] } : null),
  kippen: (s) => (s.bank.some((d) => ROLLT[d]) ? { ...s, bank: s.bank.filter((d) => !ROLLT[d]), korb: [...s.korb, ...s.bank.filter((d) => ROLLT[d])] } : null),
  malen: (s, e) => (!s.vorlage && [3, 4].includes(e.n) && valid(e.felder, e.n * e.n) && e.felder.includes("1") ? { ...s, vorlage: { n: e.n, felder: e.felder }, kopie: "0".repeat(e.n * e.n) } : null),
  setzen: (s, e) => (s.kopie !== null && e.i >= 0 && e.i < s.kopie.length ? { ...s, kopie: flip(s.kopie, e.i) } : null),
  richten: (s) => (s.vorlage ? { ...s, kopie: s.vorlage.felder } : null),
  falter: (s, e) => {
    if (s.falter || ![4, 6].includes(e.cols) || ![3, 4].includes(e.rows) || !valid(e.felder, e.cols * e.rows)) return null;
    const f = { cols: e.cols, rows: e.rows, felder: e.felder };
    // The board is symmetric, its left half not empty.
    if (gespiegelt(f) !== [...e.felder].map((x, i) => (rechtsHalb(f, i) ? x : "0")).join("") || !e.felder.includes("1")) return null;
    return { ...s, falter: { ...f, rechts: "0".repeat(e.cols * e.rows) } };
  },
  fluegel: (s, e) => (s.falter && rechtsHalb(s.falter, e.i) && e.i < s.falter.rechts.length ? { ...s, falter: { ...s.falter, rechts: flip(s.falter.rechts, e.i) } } : null),
  spiegeln: (s) => (s.falter ? { ...s, falter: { ...s.falter, rechts: gespiegelt(s.falter) } } : null),
  abend: () => empty(),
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

/** A pattern of k painted cells on an n × n board. */
export function muster(n, k, rnd = Math.random) {
  const on = new Set(shuffled(rnd, [...Array(n * n).keys()]).slice(0, k));
  return [...Array(n * n).keys()].map((i) => (on.has(i) ? "1" : "0")).join("");
}
/** Half a butterfly: k cells on the left half, mirrored onto the right. */
export function schmetterling(cols, rows, k, rnd = Math.random) {
  const left = shuffled(rnd, [...Array(rows).keys()].flatMap((r) => [...Array(cols / 2).keys()].map((c) => [r, c]))).slice(0, k);
  const cells = Array(cols * rows).fill("0");
  for (const [r, c] of left) {
    cells[r * cols + c] = "1";
    cells[r * cols + (cols - 1 - c)] = "1";
  }
  return cells.join("");
}
/** Three small pictures: the board itself and two with one cell different each, shuffled. */
export function bilder(felder, rnd = Math.random) {
  const [a, b] = shuffled(rnd, [...Array(felder.length).keys()]);
  return shuffled(rnd, [felder, flip(felder, a), flip(felder, b)]);
}

// ---- The question catalogue --------------------------------------------------------------------------------
//   id, skill; params (s, rnd, rec) => p or null; events (s, p) => before; answer (s, p) => read from the world;
//   after (s, p, answer) => what follows; form: ding (tap a solid) | malen (paint the board, Fertig) | bild (three
//   small pictures) | falter (paint the right half, Fertig)
export const QUESTIONS = [
  // "Tipp auf die Kugel!" A solid on the bench, by its name.
  {
    id: "name",
    skill: "koerper",
    params: (s, rnd) => (s.bank.length >= 2 ? { ding: pick(rnd, s.bank) } : null),
    events: () => [],
    answer: (s, p) => p.ding,
    after: () => [],
    form: "ding",
  },
  // "Gleich stellt die Maus alles auf die Rampe. Was bleibt oben liegen?" Then she does.
  {
    id: "kippen",
    skill: "koerper",
    params: (s) => (s.bank.filter((d) => !ROLLT[d]).length === 1 && s.bank.some((d) => ROLLT[d]) ? {} : null),
    events: () => [],
    answer: (s) => s.bank.find((d) => !ROLLT[d]),
    after: () => [{ type: "kippen" }],
    form: "ding",
  },
  // "Mal das gleiche Muster!" The mouse paints, the child copies; the mouse puts right what differs.
  {
    id: "nachmalen",
    skill: "nachmalen",
    params: (s, rnd, rec) => {
      if (s.vorlage) return null;
      const n = answers(rec, "nachmalen") >= 8 ? 4 : 3;
      return { n, felder: muster(n, n === 3 ? between(rnd, 2, 4) : between(rnd, 4, 6), rnd) };
    },
    events: (s, p) => [{ type: "malen", n: p.n, felder: p.felder }],
    answer: (s) => s.vorlage.felder,
    after: () => [{ type: "richten" }],
    form: "malen",
  },
  // "Welches Bild ist genau gleich?" The mouse's board (painted now, or the one copied before) and three pictures.
  {
    id: "bild",
    skill: "genau",
    params: (s, rnd, rec) => {
      if (s.vorlage) return { neu: false, bilder: bilder(s.vorlage.felder, rnd) };
      const n = answers(rec, "genau") >= 8 ? 4 : 3;
      const felder = muster(n, n === 3 ? between(rnd, 3, 4) : between(rnd, 4, 6), rnd);
      return { neu: true, n, felder, bilder: bilder(felder, rnd) };
    },
    events: (s, p) => (p.neu ? [{ type: "malen", n: p.n, felder: p.felder }] : []),
    answer: (s) => s.vorlage.felder,
    after: () => [],
    form: "bild",
  },
  // "Mal die andere Hälfte!" Half a butterfly; the mouse puts the right half right.
  {
    id: "falter",
    skill: "symmetrie",
    params: (s, rnd, rec) => {
      if (s.falter) return null;
      const big = answers(rec, "symmetrie") >= 8;
      const [cols, rows] = big ? [6, 4] : [4, 3];
      return { cols, rows, felder: schmetterling(cols, rows, big ? between(rnd, 4, 6) : between(rnd, 2, 3), rnd) };
    },
    events: (s, p) => [{ type: "falter", cols: p.cols, rows: p.rows, felder: p.felder }],
    answer: (s) => gespiegelt(s.falter),
    after: () => [{ type: "spiegeln" }],
    form: "falter",
  },
];
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

/** What comes out of the box: two of the three solids at first, then two or three; each pair as often as the
 *  others (29.11.: before, the first rounds only ever brought the ball and the cube). */
export function kiste(rec, rnd = Math.random) {
  const n = answers(rec, "koerper") < 4 || rnd() < 0.5 ? 2 : 3;
  return shuffled(rnd, DINGE).slice(0, n);
}

// The GameRun of the workshop (review, 29.11.: planned by the one owl of every place, gamerun.js): a solid first
// (its name, or what stays up on the ramp), then one board (copying, the same picture, or the butterfly), then,
// after copying, which picture is the same as the copied board. The owl takes a question with the chance of its
// skill's stand and fills a round up only with skills being practised; a round with nothing else asks one.
export const RUN = {
  positions: [
    { id: "koerper", questions: ["name", "kippen"], most: 1 },
    { id: "tafel", questions: ["nachmalen", "bild", "falter"], most: 1 },
    { id: "gleich", questions: ["bild"], most: 1 },
  ],
  min: 1,
  max: 3,
  shuffle: true,
};

/**
 * One round, after the box was opened (the screen sends "auspacken" first). Returns { steps, end }. Very easy at
 * first: only "Tipp auf die Kugel!"
 */
export function plan(rec, state, rnd = Math.random, now = Date.now()) {
  const early = answers(rec, "koerper") < 4;
  const memo = new Map();
  const params = (q, s, at) => {
    const k = `${q.id}@${at}:${JSON.stringify(s)}`;
    if (!memo.has(k)) memo.set(k, q.params(s, rnd, rec));
    return memo.get(k);
  };
  const offer = (q, s, chosen, at) => {
    if (early) return q.id === "name" ? [{ skill: q.skill, p: params(q, s, at), always: true }].filter((c) => c.p) : [];
    // The same picture after copying: only right after the board was copied.
    if (RUN.positions[at].id === "gleich" && !chosen.some((c) => c.q.id === "nachmalen")) return [];
    const p = params(q, s, at);
    return p ? [{ skill: q.skill, p }] : [];
  };
  const events = (q, s, p) => {
    const f = create(s);
    const ev = q.events(f.state, p);
    ev.forEach((e) => f.send(e));
    return [...ev, ...q.after(f.state, p, q.answer(f.state, p))];
  };
  const chosen = GameRun.plan(RUN, { rec, rnd, now, world: create(state), byId, offer, events });
  const w = create(state);
  const steps = [];
  for (const { q, skill, p } of chosen) {
    const ev = q.events(w.state, p);
    const ahead = w.fork();
    if (!ev.every((e) => ahead.send(e))) continue;
    const answer = q.answer(ahead.state, p);
    const after = q.after(ahead.state, p, answer);
    if (!after.every((e) => ahead.send(e))) continue;
    for (const e of [...ev, ...after]) w.send(e);
    steps.push({ id: q.id, skill, form: q.form, p, events: ev, answer, after });
  }
  return { steps, end: [{ type: "abend" }] };
}
