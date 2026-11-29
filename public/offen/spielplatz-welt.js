// The playground of the open Tal (#/spielplatz): amounts at a glance. A simulated world like the other places:
// the state, the events that change it, the question catalogue and the plan of a round, in one file. Pure, no
// screen: spielplatz.js draws it, tools/check-offen.mjs plays it in Node.
//
// A round:
//   1. "Tipp auf den Würfel!" (each round): the child rolls the big die. Free, nothing to get wrong. At first the
//      die stays open: "Wie viele Punkte hat der Würfel?" Later a cup covers it at once (announced: "Schau schnell
//      hin!"): "Wie viele Punkte hatte der Würfel?" Then as many balls jump into the ball pit.
//   2. The owl shows fingers for a moment and closes her hands (announced): "Wie viele Finger waren es?" As many
//      balls jump into the pit.
//   3. Once the pit is fuller: "Sind im Bällebad eher 5 oder eher 20 Bälle?" (the balls of all the rolls so far).
//   4. The owl fills buckets from the pit, the same number into each, and lays a cloth over one (announced): "Wie
//      viele Bälle sind unter dem Tuch?" Then the balls go back into the pit.
//   5. Evening: when the pit is very full, the balls roll out and the pit is empty again.
// Every question comes right after the event that makes its state; the answer is read from the world.
//
// State:
//   baelle   the balls in the pit
//   wurf     null, or { augen, zu }: the die and whether the cup covers it
//   finger   null, or { n, zu }: the fingers the owl shows, and whether her hands are closed
//   eimer    null, or { k, je, tuch }: k buckets with je balls each, the cloth over bucket tuch (or null)
// Events:
//   { type: "wuerfeln", augen }   the child rolls: the die shows augen (open)
//   { type: "becher" }            a cup covers the die
//   { type: "rein" }              the die is open again and its balls jump into the pit; the die is put away
//   { type: "zeigen", n }         the owl shows n fingers
//   { type: "zu" }                the owl closes her hands
//   { type: "fingerRein" }        as many balls as fingers jump into the pit; the hands go down
//   { type: "fuellen", k, je }    the owl fills k buckets with je balls each, from the pit
//   { type: "tuch", at }          a cloth over bucket at
//   { type: "leeren" }            the cloth off, the buckets back into the pit
//   { type: "abend" }             a very full pit rolls empty

import { asks } from "./skills.js";
import * as GameRun from "./gamerun.js";

/** The skills of the playground, in the order the parents' page shows them. */
export const SKILLS = ["wuerfelbild", "fingerbild", "schaetzen", "gruppen"];
export const VOLL = 30; // more balls than this, and the pit rolls empty in the evening
/** The pairs to estimate between: the right one is clearly nearer. */
export const SCHAETZ = [5, 10, 20, 30];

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

export const empty = () => ({ baelle: 0, wurf: null, finger: null, eimer: null });

const RULES = {
  wuerfeln: (s, e) => (!s.wurf && Number.isInteger(e.augen) && e.augen >= 1 && e.augen <= 6 ? { ...s, wurf: { augen: e.augen, zu: false } } : null),
  becher: (s) => (s.wurf && !s.wurf.zu ? { ...s, wurf: { ...s.wurf, zu: true } } : null),
  rein: (s) => (s.wurf ? { ...s, baelle: s.baelle + s.wurf.augen, wurf: null } : null),
  zeigen: (s, e) => (!s.finger && Number.isInteger(e.n) && e.n >= 1 && e.n <= 10 ? { ...s, finger: { n: e.n, zu: false } } : null),
  zu: (s) => (s.finger && !s.finger.zu ? { ...s, finger: { ...s.finger, zu: true } } : null),
  fingerRein: (s) => (s.finger ? { ...s, baelle: s.baelle + s.finger.n, finger: null } : null),
  fuellen: (s, e) => (!s.eimer && e.k >= 2 && e.k <= 3 && e.je >= 1 && e.je <= 5 && e.k * e.je <= s.baelle ? { ...s, baelle: s.baelle - e.k * e.je, eimer: { k: e.k, je: e.je, tuch: null } } : null),
  tuch: (s, e) => (s.eimer && s.eimer.tuch === null && e.at >= 0 && e.at < s.eimer.k ? { ...s, eimer: { ...s.eimer, tuch: e.at } } : null),
  leeren: (s) => (s.eimer ? { ...s, baelle: s.baelle + s.eimer.k * s.eimer.je, eimer: null } : null),
  abend: (s) => (s.wurf || s.finger || s.eimer ? null : { ...s, baelle: s.baelle > VOLL ? 0 : s.baelle }),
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

/** The two numbers to estimate between for n balls: one clearly nearer (by ratio), or null. */
export function paar(n, rnd = Math.random) {
  const ratio = (a) => Math.max(a / n, n / a);
  const near = [...SCHAETZ].sort((a, b) => ratio(a) - ratio(b))[0];
  const far = SCHAETZ.filter((a) => ratio(a) >= 2.2 * ratio(near));
  if (ratio(near) > 1.5 || !far.length) return null;
  return shuffled(rnd, [near, pick(rnd, far)]);
}
export const naeher = (n, [a, b]) => (Math.max(a / n, n / a) < Math.max(b / n, n / b) ? a : b);

// ---- The question catalogue --------------------------------------------------------------------------------
//   id, skill; params (s, rnd, rec) => p or null; events (s, p) => before; answer (s, p) => read from the world;
//   after (s, p, answer) => what follows; form: zahl (number buttons) | wahl (two numbers to choose) |
//            stimmt ("Die Eule sagt: … Stimmt das?" ja or nein)
export const QUESTIONS = [
  // The die of the child's roll (rolled by the screen before the plan): open at first, then under the cup.
  {
    id: "wuerfel",
    skill: "wuerfelbild",
    params: (s, rnd, rec) => (s.wurf && !s.wurf.zu ? { zu: answers(rec, "wuerfelbild") >= 6 } : null),
    events: (s, p) => (p.zu ? [{ type: "becher" }] : []),
    answer: (s) => s.wurf.augen,
    after: () => [{ type: "rein" }],
    form: "zahl",
  },
  // "Die Eule sagt: Der Würfel hat 4 Punkte. Stimmt das?" The die stays open; half the time the owl is right.
  {
    id: "wuerfelSagt",
    skill: "wuerfelbild",
    params: (s, rnd, rec) => {
      if (!s.wurf || s.wurf.zu || answers(rec, "wuerfelbild") < 6) return null;
      const a = s.wurf.augen;
      const off = [a - 1, a + 1].filter((x) => x >= 1 && x <= 6);
      return { sagt: rnd() < 0.5 ? a : pick(rnd, off) };
    },
    events: () => [],
    answer: (s, p) => (p.sagt === s.wurf.augen ? "ja" : "nein"),
    after: () => [{ type: "rein" }],
    form: "stimmt",
  },
  // "Wie viele Finger waren es?" Up to 5 with one hand at first, then up to 10.
  {
    id: "finger",
    skill: "fingerbild",
    params: (s, rnd, rec) => (s.finger || s.wurf ? null : { n: between(rnd, 1, answers(rec, "fingerbild") >= 8 ? 10 : 5) }),
    events: (s, p) => [{ type: "zeigen", n: p.n }, { type: "zu" }],
    answer: (s) => s.finger.n,
    after: () => [{ type: "fingerRein" }],
    form: "zahl",
  },
  // "Sind im Bällebad eher 5 oder eher 20 Bälle?" The balls of the rolls so far.
  {
    id: "schaetzen",
    skill: "schaetzen",
    params: (s, rnd) => {
      if (s.baelle < 8 || s.wurf || s.finger || s.eimer) return null;
      const zahlen = paar(s.baelle, rnd);
      return zahlen ? { zahlen } : null;
    },
    events: () => [],
    answer: (s, p) => naeher(s.baelle, p.zahlen),
    after: () => [],
    form: "wahl",
  },
  // "Wie viele Bälle sind unter dem Tuch?" Every bucket holds the same.
  {
    id: "eimer",
    skill: "gruppen",
    params: (s, rnd) => {
      if (s.wurf || s.finger || s.eimer) return null;
      const k = rnd() < 0.5 ? 2 : 3;
      const je = Math.min(between(rnd, 2, 4), Math.floor(s.baelle / k));
      return je >= 1 ? { k, je, at: between(rnd, 0, k - 1) } : null;
    },
    events: (s, p) => [{ type: "fuellen", k: p.k, je: p.je }, { type: "tuch", at: p.at }],
    answer: (s) => s.eimer.je,
    after: () => [{ type: "leeren" }],
    form: "zahl",
  },
];
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));


/** The child's roll: 1 to 3 at first, then 1 to 6. */
export const augen = (rec, rnd = Math.random) => between(rnd, 1, answers(rec, "wuerfelbild") >= 4 ? 6 : 3);

// The GameRun of the playground (plan step 7, 29.11.): the die of the child's roll, then at most two more (fingers,
// estimating, buckets). The one owl of every place (gamerun.js) picks them: the die too only while it is still
// practised (or now and then once sicher), so a child who knows the dice is not asked every round. Without a
// question the die is simply put away and its balls jump into the pit.
export const RUN = {
  positions: [
    { id: "wuerfel", questions: ["wuerfelSagt", "wuerfel"], most: 1 },
    { id: "mehr", questions: ["finger", "schaetzen", "eimer"], most: 2 },
  ],
  min: 1,
  max: 3,
  shuffle: true,
};

/**
 * One round, after the roll (the plan is made on the state after "wuerfeln"). Returns { steps, end }: each step
 * { id, skill, form, p, events, answer, after }, or a plain step { id: "rein", plain: true, events } where the die
 * is put away without a question. Very easy at first: only the open die.
 */
export function plan(rec, state, rnd = Math.random, now = Date.now()) {
  const memo = new Map();
  const once = (key, f) => (memo.has(key) ? memo.get(key) : (memo.set(key, f()), memo.get(key)));
  const n = answers(rec, "wuerfelbild");
  const offer = (q, s, chosen, at) => {
    if (at === 0) {
      // Per round either the owl's claim (a quarter of the time, once the dice are known a little) or the die.
      if (q.id !== once("way", () => (n >= 6 && rnd() < 0.25 ? "wuerfelSagt" : "wuerfel"))) return [];
    } else if (n < 3) return []; // a new child: only the die
    const p = once(`${q.id}@${at}:${JSON.stringify(s)}`, () => q.params(s, rnd, rec));
    return p ? [{ skill: q.skill, p, always: at === 0 && n < 3 }] : [];
  };
  /** The events of a question and what happens after it, so the owl plans on the playground as it will be. */
  const events = (q, s, p) => {
    const f = create(s);
    const ev = q.events(s, p);
    ev.forEach((e) => f.send(e));
    return [...ev, ...q.after(f.state, p, q.answer(f.state, p))];
  };
  const pass = (at, s) => (at === 0 && s.wurf ? [{ type: "rein" }] : []);
  const chosen = GameRun.plan(RUN, { rec, rnd, now, world: create(state), byId, offer, events, pass });
  // The round on the real playground, in the order of the positions.
  const w = create(state);
  const steps = [];
  for (let at = 0; at < RUN.positions.length; at++) {
    for (const c of chosen.filter((x) => x.at === at)) {
      const q = c.q;
      const ahead = w.fork();
      const ev = q.events(w.state, c.p);
      if (!ev.every((e) => ahead.send(e))) continue;
      const answer = q.answer(ahead.state, c.p);
      const after = q.after(ahead.state, c.p, answer);
      if (!after.every((e) => ahead.send(e))) continue;
      for (const e of [...ev, ...after]) w.send(e);
      steps.push({ id: q.id, skill: q.skill, form: q.form, p: c.p, events: ev, answer, after });
    }
    if (at === 0 && w.state.wurf) {
      w.send({ type: "rein" });
      steps.push({ id: "rein", plain: true, events: [{ type: "rein" }], after: [] });
    }
  }
  return { steps, end: [{ type: "abend" }] };
}
