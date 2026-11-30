// The ramp of the open Tal (#/rampe, the plan "Orte nach Fragenkatalog", 30.11.): a board leaning on a box, a basket
// at its foot and a crate with four solids (a ball, a cube, a roll, a brick). A simulated world like the picnic: the
// state, the events that change it, the question catalogue and the plan of a round, all in one file. Pure, no
// screen: rampe.js draws it, tools/check-offen.mjs plays it in Node.
//
// The setup never changes (asked for 30.11.: "easy setup, like the picnic"): the ramp, the basket, the crate with the
// same four solids. Only where the solids are changes: in the crate, on top of the ramp, or rolled into the basket.
// Each question starts with everything back in the crate. The skill from all five perspectives
// (docs/FRAGENKATALOG.md):
//   koerper  👁️ "Tipp auf den Würfel!"              ✋ "Leg etwas auf die Rampe, das rollt!" (it rolls at once)
//            🔍 "Was rollt gleich herunter?" (three on top, before the owl lets go)
//            ✅ "Die Eule sagt: Der Würfel rollt. Stimmt das?" (then it rolls, or not)
//            🔑 "Was sieht aus wie eine Rolle?" (a ball, a tin, a parcel)
//   Rand vonoben  "Die Eule schaut von oben auf den Würfel. Wie sieht er aus?" (circle, square, rectangle, triangle)
//
// State:
//   kiste   the solids in the crate
//   oben    the solids on top of the ramp
//   korb    the solids that rolled down into the basket
//   blick   the solid the owl holds up to look at from above, or null

import * as GameRun from "./gamerun.js";

/** The skills of the ramp, in the order the parents' page shows them (Rand last). */
export const SKILLS = ["koerper", "vonoben"];
/** What rolls down the ramp. */
export const ROLLT = { kugel: true, wuerfel: false, rolle: true, quader: false };
export const KOERPER = Object.keys(ROLLT);
/** What the solid looks like from above (the roll stands on its end). */
export const VON_OBEN = { kugel: "kreis", wuerfel: "quadrat", rolle: "kreis", quader: "rechteck" };
export const FORMEN = ["kreis", "dreieck", "quadrat", "rechteck"];
/** Things at home that look like a solid. */
export const ALLTAG = { kugel: "ball", rolle: "dose", wuerfel: "paket" };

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

export const empty = () => ({ kiste: [...KOERPER], oben: [], korb: [], blick: null });

const RULES = {
  zurueck: () => empty(),
  legen: (s, e) => (s.kiste.includes(e.ding) && !s.blick ? { ...s, kiste: s.kiste.filter((d) => d !== e.ding), oben: [...s.oben, e.ding] } : null),
  // The owl lets go: what rolls goes down into the basket, the rest stays on top.
  rollen: (s) => (s.oben.length ? { ...s, oben: s.oben.filter((d) => !ROLLT[d]), korb: [...s.korb, ...s.oben.filter((d) => ROLLT[d])] } : null),
  blick: (s, e) => (s.kiste.includes(e.ding) && !s.blick ? { ...s, kiste: s.kiste.filter((d) => d !== e.ding), blick: e.ding } : null),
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

// ---- The question catalogue -------------------------------------------------------------------------------
//   params (s, rnd, ctx) => p, or null; events: what happens right before it is asked (each question starts with
//   everything in the crate); answer: read from the world after the events; after: what happens with the answer;
//   form: kiste (a solid in the crate), oben (a solid on the ramp), janein, bild (picture cards)
export const QUESTIONS = [
  {
    id: "zeig",
    skill: "koerper",
    params: (s, rnd) => ({ ding: pick(rnd, KOERPER) }),
    events: () => [{ type: "zurueck" }],
    answer: (s, p) => p.ding,
    after: (s, p) => [{ type: "legen", ding: p.ding }, { type: "rollen" }],
    form: "kiste",
  },
  // ✋ Every solid of the kind is right; the one the child taps goes on the ramp and the owl lets go.
  {
    id: "leg",
    skill: "koerper",
    params: (s, rnd, ctx) => (ctx.answers("koerper") >= 2 ? { rollt: rnd() < 0.5 } : null),
    events: () => [{ type: "zurueck" }],
    answer: (s, p) => s.kiste.filter((d) => ROLLT[d] === p.rollt),
    after: (s, p, answer) => [{ type: "legen", ding: answer[0] }, { type: "rollen" }],
    form: "kiste",
  },
  // 🔍 Three on top before the owl lets go: exactly one of the kind asked.
  {
    id: "rollt",
    skill: "koerper",
    params: (s, rnd, ctx) => {
      if (ctx.answers("koerper") < 2) return null;
      const rollt = rnd() < 0.5;
      const one = pick(rnd, KOERPER.filter((d) => ROLLT[d] === rollt));
      return { rollt, dinge: shuffled(rnd, [one, ...KOERPER.filter((d) => ROLLT[d] !== rollt)]) };
    },
    events: (s, p) => [{ type: "zurueck" }, ...p.dinge.map((ding) => ({ type: "legen", ding }))],
    answer: (s, p) => s.oben.find((d) => ROLLT[d] === p.rollt),
    after: () => [{ type: "rollen" }],
    form: "oben",
  },
  // ✅ "Die Eule sagt: Der Würfel rollt. Stimmt das?" Then she lets go.
  {
    id: "stimmt",
    skill: "koerper",
    params: (s, rnd, ctx) => (ctx.answers("koerper") >= 3 ? { ding: pick(rnd, KOERPER) } : null),
    events: (s, p) => [{ type: "zurueck" }, { type: "legen", ding: p.ding }],
    answer: (s, p) => (ROLLT[p.ding] ? "ja" : "nein"),
    after: () => [{ type: "rollen" }],
    form: "janein",
  },
  // 🔑 Solids at home: a ball, a tin, a parcel. The solid asked lies on top of the ramp to look at.
  {
    id: "alltag",
    skill: "koerper",
    params: (s, rnd, ctx) => {
      if (ctx.answers("koerper") < 3) return null;
      return { ding: pick(rnd, Object.keys(ALLTAG)), wahl: shuffled(rnd, Object.values(ALLTAG)) };
    },
    events: (s, p) => [{ type: "zurueck" }, { type: "legen", ding: p.ding }],
    answer: (s, p) => ALLTAG[p.ding],
    after: () => [{ type: "rollen" }],
    form: "bild",
  },
  // Rand: the owl holds a solid up and looks at it from above. Three shapes to choose from.
  {
    id: "vonoben",
    skill: "vonoben",
    params: (s, rnd) => {
      const ding = pick(rnd, KOERPER);
      return { ding, wahl: shuffled(rnd, [VON_OBEN[ding], ...shuffled(rnd, FORMEN.filter((f) => f !== VON_OBEN[ding])).slice(0, 2)]) };
    },
    events: (s, p) => [{ type: "zurueck" }, { type: "blick", ding: p.ding }],
    answer: (s) => VON_OBEN[s.blick],
    after: () => [{ type: "zurueck" }],
    form: "bild",
  },
];
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

/** The run of one round: a solid from the crate, one on the ramp, the look from above. */
export const RUN = {
  positions: [
    { id: "kiste", questions: ["zeig", "leg", "alltag"], most: 1, shuffle: true },
    { id: "rampe", questions: ["rollt", "stimmt"], most: 1, shuffle: true },
    { id: "oben", questions: ["vonoben"], most: 1 },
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
 * One round at the ramp: the questions chosen by the one owl of every place (gamerun.js), each right after its
 * events. Every question starts with the solids back in the crate. Returns { steps, end }.
 */
export function plan(rec, state, rnd = Math.random, now = Date.now()) {
  const ctx = context(rec);
  const easy = ctx.answers("koerper") < EASY;
  const run = { ...RUN, max: easy ? 1 : RUN.max };
  const memo = new Map();
  const offer = (q, s, chosen, at) => {
    if (easy && q.id !== "zeig") return [];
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
