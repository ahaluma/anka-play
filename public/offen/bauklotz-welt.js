// The building blocks of the open Tal (#/bauklotz, the plan "Orte nach Fragenkatalog", 30.11.): a table with a box
// of shaped blocks and a picture card. A simulated world like the picnic: the state, the events that change it, the
// question catalogue and the plan of a round, all in one file. Pure, no screen: bauklotz.js draws it,
// tools/check-offen.mjs plays it in Node.
//
// The setup never changes (asked for 30.11.: "Denk immer an Picknick"): the box on the left, the table in the
// middle, the card on the right. Only what the owl and the child do changes what lies where, and so what can be
// asked. A round:
//   1. The owl takes two or three blocks out of the box. "Tipp auf das Dreieck!" (the block goes back into the box)
//      or "Die Eule sagt: Das ist ein Kreis. Stimmt das?" Then the owl puts the rest back.
//   2. The owl puts up a card with a picture (a house, a tree, a boat, a car) and takes out its blocks and one more:
//      "Bau das Haus nach!" Every block tapped goes onto its place on the card.
//   3. The picture stands. A block falls off, three blocks lie there, turned, big or small: "Welcher Stein passt in
//      die Lücke?" Or a block of the picture lights up: "Wo ist noch ein Dreieck?"
//   4. Rand: a block of the picture lights up: "Wie viele Ecken hat der Stein?"
//   5. Everything goes back into the box.
// What the child did not do in a round (its question did not come, or the skill is gemeistert) the owl does
// herself, shortly and without a question: so the picture always stands at the end.
//
// State:
//   tisch    the blocks on the table: [{ id, form, farbe, dreh, gross }] (five at most)
//   karte    null, or { bild, teile: [{ form, farbe }] }: the card and the blocks on it (farbe null: still empty)
//   id       the next id
// Events:
//   { type: "auspacken", steine }   blocks out of the box onto the table (without ids; they get the next ones)
//   { type: "zurueck", id }         a block from the table back into the box
//   { type: "karte", bild }         a card with a picture, its places empty
//   { type: "legen", id }           a block from the table onto the first empty place of its shape on the card
//   { type: "fallen", at }          the block on place `at` of the card falls off (back into the box)
//   { type: "wegraeumen" }          everything back into the box, the card away

import { stand } from "./skills.js";
import * as GameRun from "./gamerun.js";

/** The skills of the building blocks, in the order the parents' page shows them (Rand last). */
export const SKILLS = ["formen", "formen2", "bauen", "ecken"];
export const FORMEN = ["kreis", "dreieck", "quadrat", "rechteck"];
export const FARBEN = ["rot", "blau", "gelb", "gruen"];
export const ECKEN = { dreieck: 3, quadrat: 4, rechteck: 4 };
/** The pictures on the cards and their blocks (baukotz.js knows where each place is on the card). */
export const BILDER = { haus: ["dreieck", "quadrat"], baum: ["kreis", "rechteck"], boot: ["dreieck", "rechteck"], auto: ["rechteck", "kreis", "kreis"] };
export const TISCH = 5;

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
/** Square and rectangle side by side only once the shapes are sicher (docs/ORTE.md rule 3: no trap). */
const trap = (forms) => forms.includes("quadrat") && forms.includes("rechteck");

export const empty = () => ({ tisch: [], karte: null, id: 1 });
const stein = (s, id) => s.tisch.find((x) => x.id === id);
const valid = (x) => FORMEN.includes(x.form) && FARBEN.includes(x.farbe);
export const fertig = (s) => !!s.karte && s.karte.teile.every((t) => t.farbe);

const RULES = {
  auspacken: (s, e) => (e.steine?.length && e.steine.every(valid) && s.tisch.length + e.steine.length <= TISCH ? { ...s, tisch: [...s.tisch, ...e.steine.map((x, i) => ({ dreh: 0, gross: false, ...x, id: s.id + i }))], id: s.id + e.steine.length } : null),
  zurueck: (s, e) => (stein(s, e.id) ? { ...s, tisch: s.tisch.filter((x) => x.id !== e.id) } : null),
  karte: (s, e) => (!s.karte && BILDER[e.bild] ? { ...s, karte: { bild: e.bild, teile: BILDER[e.bild].map((form) => ({ form, farbe: null })) } } : null),
  legen: (s, e) => {
    const x = stein(s, e.id);
    const at = s.karte?.teile.findIndex((t) => !t.farbe && t.form === x?.form) ?? -1;
    return x && at >= 0 ? { ...s, tisch: s.tisch.filter((y) => y.id !== e.id), karte: { ...s.karte, teile: s.karte.teile.map((t, i) => (i === at ? { ...t, farbe: x.farbe } : t)) } } : null;
  },
  fallen: (s, e) => (s.karte?.teile[e.at]?.farbe ? { ...s, karte: { ...s.karte, teile: s.karte.teile.map((t, i) => (i === e.at ? { ...t, farbe: null } : t)) } } : null),
  drehen: (s, e) => (stein(s, e.id) && [45, 90, 180].includes(e.um) ? { ...s, tisch: s.tisch.map((x) => (x.id === e.id ? { ...x, dreh: (x.dreh + e.um) % 360 } : x)) } : null),
  wegraeumen: (s) => ({ ...s, tisch: [], karte: null }),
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

const steine = (rnd, forms, turned = false) =>
  forms.map((form) => ({ form, farbe: pick(rnd, FARBEN), dreh: turned ? pick(rnd, [20, 45, 90, 135, 200]) : 0, gross: turned ? rnd() < 0.5 : false }));
/** The places of the card that hold a block now. */
const voll = (s) => (s.karte ? s.karte.teile.map((t, i) => (t.farbe ? i : -1)).filter((i) => i >= 0) : []);

// ---- The question catalogue -------------------------------------------------------------------------------
//   params (s, rnd, ctx) => p, or null when it does not fit the table now; events: what happens right before it is
//   asked; answer: read from the world after the events; after: what happens with the answer; form: how it is
//   asked (bauklotz.js): tap (a block on the table), janein, zahl (number cards), bauen (every place of the card)
export const QUESTIONS = [
  // "Tipp auf das Dreieck!" A shape that lies on the table once; the block goes back into the box.
  {
    id: "form",
    skill: "formen",
    params: (s, rnd) => {
      const once = FORMEN.filter((f) => s.tisch.filter((x) => x.form === f).length === 1);
      return s.tisch.length >= 2 && once.length ? { form: pick(rnd, once) } : null;
    },
    events: () => [],
    answer: (s, p) => s.tisch.find((x) => x.form === p.form).id,
    after: (s, p, answer) => [{ type: "zurueck", id: answer }],
    form: "tap",
  },
  // ✅ "Die Eule sagt: Das ist ein Kreis. Stimmt das?" The owl lifts a block; once the shapes are mostly known.
  // 🔍 "Gleich dreht die Eule den Stein. Ist er dann ein Dreieck?" One block lifts; the owl names its own shape or
  // another one; then she turns it. Said before it turns: the child thinks ahead that turning keeps the shape.
  {
    id: "dreh",
    skill: "formen2",
    params: (s, rnd, ctx) => {
      const x = s.tisch.length ? pick(rnd, s.tisch.filter((y) => y.form !== "kreis")) : null;
      if (!x) return null;
      const others = FORMEN.filter((f) => f !== x.form && (ctx.sure("formen") || !trap([f, x.form])));
      return { id: x.id, sagt: rnd() < 0.5 ? x.form : pick(rnd, others), um: x.form === "dreieck" ? pick(rnd, [90, 180]) : pick(rnd, [45, 90]) };
    },
    events: () => [],
    answer: (s, p) => (stein(s, p.id).form === p.sagt ? "ja" : "nein"),
    after: (s, p) => [{ type: "drehen", id: p.id, um: p.um }, { type: "zurueck", id: p.id }],
    form: "janein",
  },
  {
    id: "name",
    skill: "formen",
    params: (s, rnd, ctx) => {
      if (!s.tisch.length || ctx.answers("formen") < 6) return null;
      const x = pick(rnd, s.tisch);
      const others = FORMEN.filter((f) => f !== x.form && (ctx.sure("formen") || !trap([f, x.form])));
      return { id: x.id, sagt: rnd() < 0.5 ? x.form : pick(rnd, others) };
    },
    events: () => [],
    answer: (s, p) => (stein(s, p.id).form === p.sagt ? "ja" : "nein"),
    after: (s, p) => [{ type: "zurueck", id: p.id }],
    form: "janein",
  },
  // "Bau das Haus nach!" The card and its blocks and one more; every block tapped goes onto its place.
  {
    id: "bauen",
    skill: "bauen",
    params: (s, rnd) => {
      if (s.karte || s.tisch.length) return null;
      const bild = pick(rnd, Object.keys(BILDER));
      const extra = pick(rnd, FORMEN.filter((f) => !BILDER[bild].includes(f)));
      return { bild, steine: steine(rnd, shuffled(rnd, [...BILDER[bild], extra])) };
    },
    events: (s, p) => [{ type: "karte", bild: p.bild }, { type: "auspacken", steine: p.steine }],
    answer: (s) => {
      const left = [...s.tisch];
      return s.karte.teile.map((t) => left.splice(left.findIndex((x) => x.form === t.form), 1)[0].id);
    },
    after: (s, p, answer) => [...answer.map((id) => ({ type: "legen", id })), ...s.tisch.filter((x) => !answer.includes(x.id)).map((x) => ({ type: "zurueck", id: x.id }))],
    form: "bauen",
  },
  // "Welcher Stein passt in die Lücke?" A block falls off the picture; three blocks, turned, big or small, one of
  // its shape.
  {
    id: "luecke",
    skill: "formen2",
    params: (s, rnd) => {
      if (!fertig(s) || s.tisch.length) return null;
      const at = pick(rnd, voll(s));
      const form = s.karte.teile[at].form;
      const others = shuffled(rnd, FORMEN.filter((f) => f !== form)).slice(0, 2);
      return { at, steine: steine(rnd, shuffled(rnd, [form, ...others]), true) };
    },
    events: (s, p) => [{ type: "fallen", at: p.at }, { type: "auspacken", steine: p.steine }],
    answer: (s, p) => s.tisch.find((x) => x.form === s.karte.teile[p.at].form).id,
    after: (s, p, answer) => [{ type: "legen", id: answer }, ...s.tisch.filter((x) => x.id !== answer).map((x) => ({ type: "zurueck", id: x.id }))],
    form: "tap",
  },
  // "Wo ist noch ein Dreieck?" A block of the picture lights up; three blocks, turned, big or small, one of its shape.
  {
    id: "noch",
    skill: "formen2",
    params: (s, rnd) => {
      if (!fertig(s) || s.tisch.length) return null;
      const at = pick(rnd, voll(s));
      const form = s.karte.teile[at].form;
      const others = shuffled(rnd, FORMEN.filter((f) => f !== form)).slice(0, 2);
      return { at, steine: steine(rnd, shuffled(rnd, [form, ...others]), true) };
    },
    events: (s, p) => [{ type: "auspacken", steine: p.steine }],
    answer: (s, p) => s.tisch.find((x) => x.form === s.karte.teile[p.at].form).id,
    after: (s) => s.tisch.map((x) => ({ type: "zurueck", id: x.id })),
    form: "tap",
  },
  // Rand: "Wie viele Ecken hat der Stein?" A block of the picture lights up (not a round one).
  {
    id: "ecken",
    skill: "ecken",
    params: (s, rnd) => {
      const eckig = voll(s).filter((i) => ECKEN[s.karte.teile[i].form]);
      return fertig(s) && eckig.length ? { at: pick(rnd, eckig), zahlen: [3, 4, 5] } : null;
    },
    events: () => [],
    answer: (s, p) => ECKEN[s.karte.teile[p.at].form],
    after: () => [],
    form: "zahl",
  },
];
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

/** The run of one round: the positions in the order of the table. */
export const RUN = {
  positions: [
    { id: "tisch", questions: ["form", "name", "dreh"], most: 1, shuffle: true },
    { id: "bild", questions: ["bauen"], most: 1 },
    { id: "luecke", questions: ["luecke", "noch"], most: 1, shuffle: true },
    { id: "ecken", questions: ["ecken"], most: 1 },
  ],
  min: 1,
  max: 3,
};
const EASY = 6;

function context(rec, now) {
  const answers = (k) => (rec.skills[k] ? rec.skills[k].right + rec.skills[k].wrong : 0);
  return { answers, sure: (k) => !!rec.skills[k]?.wasSure || ["sicher", "lange", "gemeistert"].includes(stand(rec, k, now)) };
}

/** The blocks the owl takes out at the start of a round: two for a new child, then three (never the trap). */
export function auspacken(rec, rnd = Math.random, now = Date.now()) {
  const ctx = context(rec, now);
  const n = ctx.answers("formen") >= 4 ? 3 : 2;
  let forms;
  do forms = shuffled(rnd, FORMEN).slice(0, n);
  while (!ctx.sure("formen") && trap(forms));
  return { type: "auspacken", steine: steine(rnd, forms) };
}

/** What the owl does herself at the end of a position, when the child did not. */
function selbst(id, s) {
  if (id === "tisch") return s.tisch.map((x) => ({ type: "zurueck", id: x.id }));
  if (id === "bild" && !fertig(s)) {
    const ev = [];
    if (!s.karte) ev.push({ type: "karte", bild: "haus" });
    const forms = (s.karte ? s.karte.teile : BILDER.haus.map((form) => ({ form, farbe: null }))).filter((t) => !t.farbe).map((t) => t.form);
    ev.push({ type: "auspacken", steine: forms.map((form, i) => ({ form, farbe: FARBEN[i % FARBEN.length] })) });
    forms.forEach((_, i) => ev.push({ type: "legen", id: s.id + i }));
    return ev;
  }
  return [];
}

/**
 * One round on the table as it is after the owl took out her first blocks (auspacken()): the questions chosen by
 * the one owl of every place (gamerun.js), each right after its events, and between them what the owl does herself.
 * Returns { steps: [{ id, skill, form, p, events, answer, after } | { id: "selbst", plain: true, events }], end }.
 */
export function plan(rec, state, rnd = Math.random, now = Date.now()) {
  const ctx = context(rec, now);
  const easy = SKILLS.reduce((a, k) => a + ctx.answers(k), 0) < EASY;
  const run = { ...RUN, max: easy ? 1 : RUN.max };
  const memo = new Map();
  const offer = (q, s, chosen, at) => {
    if (easy && q.id !== "form") return [];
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
  const chosen = GameRun.plan(run, { rec, rnd, now, world: create(state), byId, offer, events, pass: (at, s) => selbst(run.positions[at].id, s) });
  const w = create(state);
  const steps = [];
  run.positions.forEach((pos, at) => {
    for (const c of chosen.filter((x) => x.at === at)) {
      const f = w.fork();
      const ev = c.q.events(f.state, c.p);
      if (!ev.every((e) => f.send(e))) continue;
      let answer;
      try {
        answer = c.q.answer(f.state, c.p);
      } catch {
        continue; // planned on the table as the owl would have left it; the child left it otherwise
      }
      if (answer === undefined || answer === null) continue;
      const after = c.q.after(f.state, c.p, answer);
      if (!after.every((e) => f.send(e))) continue;
      w.state = f.state;
      steps.push({ id: c.q.id, skill: c.skill, form: c.q.form, p: c.p, events: ev, answer, after });
    }
    const plain = selbst(pos.id, w.state);
    if (plain.length && plain.every((e) => w.send(e))) steps.push({ id: "selbst", at: pos.id, plain: true, events: plain });
  });
  return { steps, end: [{ type: "wegraeumen" }] };
}
