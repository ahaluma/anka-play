// The seesaw of the open Tal (#/wippe, the plan "Orte nach Fragenkatalog", 30.11.): a seesaw on the meadow and a
// basket with five things (a pumpkin, a stone, an apple, a pebble and a big balloon). A simulated world like the
// picnic: the state, the events that change it, the question catalogue and the plan of a round, all in one file.
// Pure, no screen: wippe.js draws it, tools/check-offen.mjs plays it in Node.
//
// The setup never changes (asked for 30.11.: "easy setup, like the picnic"): the seesaw and the basket with the same
// five things. Only what sits on the two seats changes, and whether the owl still holds the seesaw level. Each
// question starts with the seats empty. The heavier side goes down; two of the same keep it level. Things to compare
// are always at least two steps apart (the pumpkin and the stone would be a guess), and the balloon is big and light,
// so "ohne zu heben" means looking at what a thing is, not how big it is. The skill from all five perspectives
// (docs/FRAGENKATALOG.md):
//   schwerer  👁️ "Was ist schwerer?" (the seesaw has tipped)
//             ✋ "Leg etwas auf die Wippe, das schwerer ist als der Apfel!" (it goes on the seat, the seesaw tips)
//             🔍 "Gleich lässt die Eule los. Welche Seite geht runter?" (before it tips)
//             ✅ "Die Eule sagt: Der Kürbis ist leichter. Stimmt das?" (the seesaw has tipped)
//             🔑 "Die Maus sitzt auf der Wippe. Wer muss sich auf die andere Seite setzen, damit die Maus hochgeht?"
//
// State:
//   links, rechts  what sits on each seat: a thing from the basket, an animal, or null
//   halt           the owl holds the seesaw level

import * as GameRun from "./gamerun.js";

/** The skills of the seesaw. */
export const SKILLS = ["schwerer"];
/** The things in the basket, and how heavy each is (only the order matters). The balloon is big and light. */
export const GEWICHT = { kuerbis: 5, stein: 4, apple: 2, kiesel: 1, ballon: 0 };
export const DINGE = Object.keys(GEWICHT);
/** The animals that come to sit on the seesaw (🔑). */
export const TIERE = { baer: 6, katze: 3, maus: 1, vogel: 0 };
const W = { ...GEWICHT, ...TIERE };
export const gewicht = (d) => W[d];
/** Pairs the child can tell apart: at least two steps. */
export const PAARE = DINGE.flatMap((a, i) => DINGE.slice(i + 1).filter((b) => Math.abs(GEWICHT[a] - GEWICHT[b]) >= 2).map((b) => [a, b]));
/** Which side is down: "links", "rechts", or null while it is level (held, empty on one side, or the same weight). */
export function unten(s) {
  if (s.halt || !s.links || !s.rechts || W[s.links] === W[s.rechts]) return null;
  return W[s.links] > W[s.rechts] ? "links" : "rechts";
}
export const SEITEN = ["links", "rechts"];
const andere = (seite) => (seite === "links" ? "rechts" : "links");

const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
export function shuffled(rnd, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const empty = () => ({ links: null, rechts: null, halt: false });
/** The things still in the basket. */
export const imKorb = (s) => DINGE.filter((d) => s.links !== d && s.rechts !== d);

const RULES = {
  zurueck: () => empty(),
  setzen: (s, e) => (SEITEN.includes(e.seite) && !s[e.seite] && e.ding in W && (e.ding in TIERE || imKorb(s).includes(e.ding)) ? { ...s, [e.seite]: e.ding } : null),
  halten: (s) => (!s.halt ? { ...s, halt: true } : null),
  loslassen: (s) => (s.halt ? { ...s, halt: false } : null),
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

/** Two things on the seats, one on each side in a random order. */
const paar = (rnd) => {
  const [a, b] = shuffled(rnd, pick(rnd, PAARE));
  return { links: a, rechts: b };
};
const beide = (p) => [{ type: "zurueck" }, { type: "setzen", seite: "links", ding: p.links }, { type: "setzen", seite: "rechts", ding: p.rechts }];
const schwerer = (s) => (W[s.links] > W[s.rechts] ? s.links : s.rechts);

// ---- The question catalogue -------------------------------------------------------------------------------
//   params (s, rnd, ctx) => p, or null; events: what happens right before it is asked (each question starts with
//   empty seats); answer: read from the world after the events; after: what happens with the answer; form: sitz
//   (a thing on the seesaw), korb (a thing in the basket), janein, bild (picture cards)
export const QUESTIONS = [
  {
    id: "sehen",
    skill: "schwerer",
    params: (s, rnd) => paar(rnd),
    events: (s, p) => beide(p),
    answer: (s) => schwerer(s),
    after: () => [],
    form: "sitz",
  },
  // ✋ One thing sits on a seat; every thing in the basket at least two steps heavier is right.
  {
    id: "leg",
    skill: "schwerer",
    params: (s, rnd, ctx) => (ctx.answers("schwerer") >= 2 ? { seite: pick(rnd, SEITEN), ding: pick(rnd, ["apple", "kiesel", "ballon"]) } : null),
    events: (s, p) => [{ type: "zurueck" }, { type: "setzen", seite: p.seite, ding: p.ding }],
    answer: (s, p) => imKorb(s).filter((d) => GEWICHT[d] >= GEWICHT[p.ding] + 2),
    after: (s, p, answer) => [{ type: "setzen", seite: andere(p.seite), ding: answer[0] }],
    form: "korb",
  },
  // 🔍 Both on the seats while the owl holds the seesaw level; then she lets go.
  {
    id: "vorher",
    skill: "schwerer",
    params: (s, rnd, ctx) => (ctx.answers("schwerer") >= 2 ? paar(rnd) : null),
    events: (s, p) => [{ type: "zurueck" }, { type: "halten" }, { type: "setzen", seite: "links", ding: p.links }, { type: "setzen", seite: "rechts", ding: p.rechts }],
    answer: (s) => schwerer(s),
    after: () => [{ type: "loslassen" }],
    form: "sitz",
  },
  // ✅ The seesaw has tipped: "Der Kürbis ist leichter." Right or not? "leichter" comes only here.
  {
    id: "stimmt",
    skill: "schwerer",
    params: (s, rnd, ctx) => (ctx.answers("schwerer") >= 3 ? { ...paar(rnd), seite: pick(rnd, SEITEN), wort: pick(rnd, ["schwerer", "leichter"]) } : null),
    events: (s, p) => beide(p),
    answer: (s, p) => ((s[p.seite] === schwerer(s)) === (p.wort === "schwerer") ? "ja" : "nein"),
    after: () => [],
    form: "janein",
  },
  // 🔑 Animals: one sits on the seesaw, which other one makes it go up? One card is heavier by two steps or more; the
  // others are lighter, or the same animal (then the seesaw stays level).
  {
    id: "tiere",
    skill: "schwerer",
    params: (s, rnd, ctx) => {
      if (ctx.answers("schwerer") < 3) return null;
      const tier = pick(rnd, ["maus", "katze"]);
      const schwer = Object.keys(TIERE).filter((t) => TIERE[t] >= TIERE[tier] + 2);
      const nicht = shuffled(rnd, Object.keys(TIERE).filter((t) => TIERE[t] <= TIERE[tier])).slice(0, 2);
      return { tier, seite: pick(rnd, SEITEN), wahl: shuffled(rnd, [pick(rnd, schwer), ...nicht]) };
    },
    events: (s, p) => [{ type: "zurueck" }, { type: "halten" }, { type: "setzen", seite: p.seite, ding: p.tier }],
    answer: (s, p) => p.wahl.find((t) => TIERE[t] >= TIERE[p.tier] + 2),
    after: (s, p, answer) => [{ type: "setzen", seite: andere(p.seite), ding: answer }, { type: "loslassen" }],
    form: "bild",
  },
];
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

/** The run of one round: read the seesaw or make it tip, guess before it tips, the animals. */
export const RUN = {
  positions: [
    { id: "sehen", questions: ["sehen", "leg"], most: 1, shuffle: true },
    { id: "vorher", questions: ["vorher", "stimmt"], most: 1, shuffle: true },
    { id: "tiere", questions: ["tiere"], most: 1 },
  ],
  min: 1,
  max: 3,
};
const EASY = 4;

function context(rec) {
  const answers = (k) => (rec.skills[k] ? rec.skills[k].right + rec.skills[k].wrong : 0);
  return { answers };
}

/**
 * One round at the seesaw: the questions chosen by the one owl of every place (gamerun.js), each right after its
 * events. Every question starts with empty seats. Returns { steps, end }.
 */
export function plan(rec, state, rnd = Math.random, now = Date.now()) {
  const ctx = context(rec);
  const easy = ctx.answers("schwerer") < EASY;
  const run = { ...RUN, max: easy ? 1 : RUN.max };
  const memo = new Map();
  const offer = (q, s, chosen, at) => {
    if (easy && q.id !== "sehen") return [];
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
    if (answer === undefined || answer === null || (Array.isArray(answer) && !answer.length)) continue;
    const after = c.q.after(f.state, c.p, answer);
    if (!after.every((e) => f.send(e))) continue;
    w.state = f.state;
    steps.push({ id: c.q.id, skill: c.skill, form: c.q.form, p: c.p, events: ev, answer, after });
  }
  return { steps, end: [{ type: "zurueck" }] };
}
