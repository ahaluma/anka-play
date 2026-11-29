// The stream of the open Tal (#/bach) as a simulated world, like the pond, the meadow, the garden and the hut: the
// state, the events that change it, the question catalogue and the plan of a round, all in one file. Pure, no
// screen: bach.js draws it, tools/check-offen.mjs plays it in Node.
//
// The stream brings things, and the child builds with them on the bank. What is built stays while the child is
// here: a dam of stones, a bridge of a stick across the water, a little fence of sticks, a seesaw. A round:
//   1. "Tipp ins Wasser!" at the start of each round: one tap washes all the stones ashore.
//      Free, nothing to get wrong. The stones on the bank are what the next questions ask about.
//   2. Shapes: "Leg das Dreieck in die Mauer!" The stone goes into the dam (the owl puts the right one in after a
//      miss), so the dam grows. Later the stream brings stones turned and big or small, one of them the shape of
//      a stone in the dam: "Wo ist noch ein Dreieck?" (the dam shows which one).
//   2b. Building: the owl draws a house in the sand: "Bau das Haus mit den Steinen!" The child lays the stones
//      from the bank into it (once "formen" is sicher; only a picture whose shapes lie on the bank, each once).
//   3. Lengths: the stream brings two sticks: "Welcher Stock ist länger?" The shorter one does not reach the other
//      bank (only on the screen); the longer one is laid across the water as a bridge. Later three sticks: "Leg die Stöcke vom kurzen zum langen!", and they stand as a fence.
//   4. Height and amount: two towers of pebbles: "Welcher Turm ist höher?" The higher one stands in the yard. Two
//      glasses of water: "In welchem Glas ist mehr Wasser?" That one waters the flower in the yard, and it grows.
//   5. Weight: the stream brings two things: "Was ist schwerer?" Then both go onto the seesaw and it tips.
//   6. Evening: the stream takes what still lies loose on the bank.
// Every question comes right after the event that makes its state (the stream bringing things, announced first);
// the answer is read from the world.
//
// State:
//   ufer     the things lying on the bank: [{ id, art: "stein", form, dreh, gross } | { id, art: "stock", len } |
//            { id, art: "ding", ding } | { id, art: "turm", h } (pebbles) | { id, art: "glas", fill } (1 to 5)]
//   damm     the shapes in the dam, oldest first (six at most)
//   bruecke  the length of the stick across the water, or null
//   zaun     the lengths of the fence's sticks, left to right
//   wippe    null, or { links, rechts }: the things on the seesaw
//   turm     the height of the tower in the yard, or null
//   blume    how tall the flower in the yard has grown from watering
//   bild     null, or { name, teile: [{ form, drin }] }: the picture the owl drew in the sand
//   id       the next id
// Events:
//   { type: "bringen", sachen }     the stream washes things ashore (without ids; they get the next ones)
//   { type: "damm", id }            a stone from the bank into the dam
//   { type: "bruecke", id }         a stick from the bank across the water (the old bridge floats away)
//   { type: "zaun", ids }           sticks from the bank into the fence, in this order (the old fence goes)
//   { type: "wippe", links, rechts }   two things from the bank onto the seesaw
//   { type: "turm", id }            a tower of pebbles from the bank into the yard (the old one goes)
//   { type: "giessen", id }         a glass of water from the bank onto the flower in the yard: it grows
//   { type: "zeichnen", bild }      the owl draws a picture in the sand (haus, baum, boot, eis), its parts empty
//   { type: "legen", id }           a stone from the bank into the part of the picture with its shape
//   { type: "abend" }               the stream takes what lies loose and the picture in the sand; the seesaw is
//                                   emptied

import { often, asks } from "./skills.js";
import * as GameRun from "./gamerun.js";

export const FORMEN = ["kreis", "dreieck", "quadrat", "rechteck"];
/** The things the stream brings for the seesaw, and how heavy each is (only the order matters). */
export const GEWICHT = { kuerbis: 5, stein: 3, apfel: 2, kiesel: 1 };
export const DINGE = Object.keys(GEWICHT);
/** The skills of the stream, in the order the parents' page shows them. */
export const SKILLS = ["formen", "formen2", "bauen", "laenger", "ordnen3", "hoeher", "wasser", "schwerer"];
export const DAMM = 6;
/** The pictures the owl draws in the sand, and the shapes they are built of (each shape once). */
export const BILDER = { haus: ["dreieck", "quadrat"], baum: ["kreis", "rechteck"], boot: ["dreieck", "rechteck"], eis: ["kreis", "dreieck"] };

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

export const empty = () => ({ ufer: [], damm: [], bruecke: null, zaun: [], wippe: null, turm: null, blume: 0, bild: null, id: 1 });
/** How tall the flower in the yard can grow from watering (it starts again with a new visit). */
export const BLUME = 12;
const item = (s, id) => s.ufer.find((x) => x.id === id);
const without = (s, ids) => s.ufer.filter((x) => !ids.includes(x.id));
const validSache = (x) =>
  (x.art === "stein" && FORMEN.includes(x.form)) || (x.art === "stock" && Number.isInteger(x.len) && x.len >= 2 && x.len <= 10) || (x.art === "ding" && DINGE.includes(x.ding)) ||
  (x.art === "turm" && Number.isInteger(x.h) && x.h >= 1 && x.h <= 6) ||
  (x.art === "glas" && Number.isInteger(x.fill) && x.fill >= 1 && x.fill <= 5);

const RULES = {
  bringen: (s, e) => (e.sachen?.length && e.sachen.every(validSache) && s.ufer.length + e.sachen.length <= 8 ? { ...s, ufer: [...s.ufer, ...e.sachen.map((x, i) => ({ ...x, id: s.id + i }))], id: s.id + e.sachen.length } : null),
  damm: (s, e) => (item(s, e.id)?.art === "stein" ? { ...s, ufer: without(s, [e.id]), damm: [...s.damm, item(s, e.id).form].slice(-DAMM) } : null),
  bruecke: (s, e) => (item(s, e.id)?.art === "stock" ? { ...s, ufer: without(s, [e.id]), bruecke: item(s, e.id).len } : null),
  zaun: (s, e) => (e.ids?.length >= 2 && new Set(e.ids).size === e.ids.length && e.ids.every((id) => item(s, id)?.art === "stock") ? { ...s, ufer: without(s, e.ids), zaun: e.ids.map((id) => item(s, id).len) } : null),
  wippe: (s, e) => (e.links !== e.rechts && item(s, e.links)?.art === "ding" && item(s, e.rechts)?.art === "ding" && !s.wippe ? { ...s, ufer: without(s, [e.links, e.rechts]), wippe: { links: item(s, e.links).ding, rechts: item(s, e.rechts).ding } } : null),
  turm: (s, e) => (item(s, e.id)?.art === "turm" ? { ...s, ufer: without(s, [e.id]), turm: item(s, e.id).h } : null),
  giessen: (s, e) => (item(s, e.id)?.art === "glas" ? { ...s, ufer: without(s, [e.id]), blume: Math.min(BLUME, s.blume + item(s, e.id).fill) } : null),
  zeichnen: (s, e) => (!s.bild && BILDER[e.bild] ? { ...s, bild: { name: e.bild, teile: BILDER[e.bild].map((form) => ({ form, drin: false })) } } : null),
  legen: (s, e) => {
    const x = item(s, e.id);
    const at = s.bild?.teile.findIndex((t) => !t.drin && t.form === x?.form) ?? -1;
    return x?.art === "stein" && at >= 0 ? { ...s, ufer: without(s, [e.id]), bild: { ...s.bild, teile: s.bild.teile.map((t, i) => (i === at ? { ...t, drin: true } : t)) } } : null;
  },
  abend: (s) => ({ ...s, ufer: [], wippe: null, bild: null }),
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

/** Which way the seesaw tips: "links", "rechts". */
export const tips = (wippe) => (GEWICHT[wippe.links] > GEWICHT[wippe.rechts] ? "links" : "rechts");
const stones = (s) => s.ufer.filter((x) => x.art === "stein");
/** The last `n` things of this kind the stream brought (a stick left from before is not meant). */
const newest = (s, art, n) => s.ufer.filter((x) => x.art === art).slice(-n);

// ---- The question catalogue --------------------------------------------------------------------------------
//   id       unique name
//   skill    the skill it counts for
//   params   (s, rnd, ctx) => p, or null when it does not fit the world now
//   events   (s, p) => what happens right before it is asked (the stream bringing things, announced first)
//   answer   (s, p) => the right answer, read from the world after the events: an id on the bank, or a list of ids
//   after    (s, p, answer) => what is built with it
//   form     tap: tap one thing on the bank | reihe: tap three sticks in order
export const QUESTIONS = [
  // "Leg das Dreieck in die Mauer!" A shape that lies on the bank exactly once.
  {
    id: "form",
    skill: "formen",
    params: (s, rnd) => {
      const once = FORMEN.filter((f) => stones(s).filter((x) => x.form === f).length === 1);
      return stones(s).length >= 2 && once.length ? { form: pick(rnd, once) } : null;
    },
    events: () => [],
    answer: (s, p) => stones(s).find((x) => x.form === p.form).id,
    after: (s, p, answer) => [{ type: "damm", id: answer }],
    form: "tap",
  },
  // "Die Eule malt ein Haus in den Sand. Bau es mit den Steinen!" A picture whose shapes all lie on the bank,
  // each exactly once; the child lays them in, in any order. One answer for the skill.
  {
    id: "bild",
    skill: "bauen",
    params: (s, rnd) => {
      if (s.bild) return null;
      const once = (f) => stones(s).filter((x) => x.form === f).length === 1;
      const fits = Object.keys(BILDER).filter((b) => BILDER[b].every(once));
      return fits.length ? { bild: pick(rnd, fits) } : null;
    },
    events: (s, p) => [{ type: "zeichnen", bild: p.bild }],
    answer: (s, p) => BILDER[p.bild].map((f) => stones(s).find((x) => x.form === f).id),
    after: (s, p, answer) => answer.map((id) => ({ type: "legen", id })),
    form: "bauen",
  },
  // "Wo ist noch ein Dreieck?" The stream brings three stones, turned, big or small: one the shape of a stone in
  // the dam (and of none on the bank), two of other shapes.
  {
    id: "noch",
    skill: "formen2",
    params: (s, rnd) => {
      // Only a shape that lies nowhere on the bank yet, so exactly one stone fits the question.
      const fits = [...new Set(s.damm)].filter((f) => !stones(s).some((x) => x.form === f));
      if (!fits.length || s.ufer.length > 5) return null;
      const form = pick(rnd, fits);
      const others = shuffled(rnd, FORMEN.filter((f) => f !== form)).slice(0, 2);
      const sachen = shuffled(rnd, [form, ...others]).map((f) => ({ art: "stein", form: f, dreh: pick(rnd, [30, 45, 90, 135, 200]), gross: rnd() < 0.5 }));
      return { form, sachen };
    },
    events: (s, p) => [{ type: "bringen", sachen: p.sachen }],
    answer: (s, p) => stones(s).find((x) => x.form === p.form).id,
    after: (s, p, answer) => [{ type: "damm", id: answer }],
    form: "tap",
  },
  // "Welcher Stock ist länger?" Two sticks, at least two steps apart; the longer one becomes the bridge.
  {
    id: "stock",
    skill: "laenger",
    params: (s, rnd) => {
      if (s.ufer.length > 6) return null;
      const a = between(rnd, 3, 9);
      const b = a <= 5 ? a + between(rnd, 2, 4) : a - between(rnd, 2, 3);
      return { sachen: shuffled(rnd, [a, b]).map((len) => ({ art: "stock", len })) };
    },
    events: (s, p) => [{ type: "bringen", sachen: p.sachen }],
    answer: (s) => newest(s, "stock", 2).reduce((a, b) => (b.len > a.len ? b : a)).id,
    after: (s, p, answer) => [{ type: "bruecke", id: answer }],
    form: "tap",
  },
  // "Leg die Stöcke vom kurzen zum langen!" Three sticks; they stand as a fence afterwards.
  {
    id: "ordnen",
    skill: "ordnen3",
    params: (s, rnd) => (s.ufer.length > 5 ? null : { sachen: shuffled(rnd, [3, 5, 8]).map((len) => ({ art: "stock", len })) }),
    events: (s, p) => [{ type: "bringen", sachen: p.sachen }],
    answer: (s) => newest(s, "stock", 3).sort((a, b) => a.len - b.len).map((x) => x.id),
    after: (s, p, answer) => [{ type: "zaun", ids: answer }],
    form: "reihe",
  },
  // "Welcher Turm ist höher?" Two towers of pebbles, at least one pebble apart (two at first); the higher one
  // stands in the yard.
  {
    id: "turm",
    skill: "hoeher",
    params: (s, rnd, rec) => {
      if (s.ufer.length > 6) return null;
      const gap = rec && answers(rec, "hoeher") < 6 ? 2 : between(rnd, 1, 2);
      const a = between(rnd, 1, 6 - gap);
      return { sachen: shuffled(rnd, [a, a + gap]).map((h) => ({ art: "turm", h })) };
    },
    events: (s, p) => [{ type: "bringen", sachen: p.sachen }],
    answer: (s) => newest(s, "turm", 2).reduce((a, b) => (b.h > a.h ? b : a)).id,
    after: (s, p, answer) => [{ type: "turm", id: answer }],
    form: "tap",
  },
  // "In welchem Glas ist mehr Wasser?" Two glasses of the same size; the fuller one waters the flower.
  {
    id: "glas",
    skill: "wasser",
    params: (s, rnd, rec) => {
      if (s.ufer.length > 6) return null;
      const gap = rec && answers(rec, "wasser") < 6 ? 3 : between(rnd, 1, 3);
      const a = between(rnd, 1, 5 - gap);
      return { sachen: shuffled(rnd, [a, a + gap]).map((fill) => ({ art: "glas", fill })) };
    },
    events: (s, p) => [{ type: "bringen", sachen: p.sachen }],
    answer: (s) => newest(s, "glas", 2).reduce((a, b) => (b.fill > a.fill ? b : a)).id,
    after: (s, p, answer) => [{ type: "giessen", id: answer }],
    form: "tap",
  },
  // "Was ist schwerer?" Two things; then both go onto the seesaw, and it tips.
  {
    id: "waage",
    skill: "schwerer",
    params: (s, rnd) => {
      if (s.ufer.length > 6) return null;
      const [a, b] = shuffled(rnd, DINGE);
      return { sachen: [a, b].map((ding) => ({ art: "ding", ding })) };
    },
    events: (s, p) => [{ type: "bringen", sachen: p.sachen }],
    answer: (s) => {
      return newest(s, "ding", 2).reduce((a, b) => (GEWICHT[b.ding] > GEWICHT[a.ding] ? b : a)).id;
    },
    after: (s) => {
      const [a, b] = newest(s, "ding", 2);
      return [{ type: "wippe", links: a.id, rechts: b.id }];
    },
    form: "tap",
  },
];
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));


/** The stones the child washes ashore: two shapes at first, three, then all four once "formen" is sicher. */
export function steine(rec, rnd = Math.random, now = Date.now()) {
  // Once the shapes themselves are learnt (out of the Fragenkatalog), two stones are enough: they are only built
  // into the wall (or the picture), so "Wo ist noch ein …?" has shapes in the wall to ask about.
  const n = !asks(rec, "formen", now) ? 2 : rec.skills.formen?.wasSure ? 4 : answers(rec, "formen") >= 4 ? 3 : 2;
  return shuffled(rnd, FORMEN).slice(0, n).map((form) => ({ art: "stein", form, dreh: 0, gross: false }));
}

// The GameRuns of the stream (plan step 5, 29.11.): one area per round, so a round tells one story. Either the
// wall of shapes (the child washes stones ashore, then building, shapes, "noch ein …") or measuring (the stream
// brings sticks, towers, glasses, things for the seesaw; no stones to wash). The one owl of every place
// (gamerun.js) picks the questions of the area; which area comes is weighted by how much its skills still need.
export const BEREICHE = {
  formen: {
    skills: ["formen", "formen2", "bauen"],
    run: {
      positions: [
        { id: "bild", questions: ["bild"], most: 1 },
        { id: "form", questions: ["form"], most: 1 },
        { id: "form2", questions: ["form"], most: 1 },
        { id: "noch", questions: ["noch"], most: 1 },
      ],
      min: 2,
      max: 4,
    },
  },
  messen: {
    skills: ["laenger", "ordnen3", "hoeher", "wasser", "schwerer"],
    run: {
      positions: ["stock", "ordnen", "turm", "glas", "waage"].map((id) => ({ id, questions: [id], most: 1 })),
      min: 2,
      max: 3,
      shuffle: true,
    },
  },
};

/** The area of the next round: weighted by how often its skills should come now; only areas with a skill in the
 *  child's Fragenkatalog. A new child starts with the shapes. */
export function bereich(rec, rnd = Math.random, now = Date.now()) {
  if (!answers(rec, "formen")) return "formen";
  const weight = (b) => BEREICHE[b].skills.filter((k) => asks(rec, k, now)).reduce((a, k) => a + often(rec, k, now), 0);
  const [f, m] = [weight("formen"), weight("messen")];
  if (!f && !m) return rnd() < 0.5 ? "formen" : "messen";
  return rnd() * (f + m) < f ? "formen" : "messen";
}

/**
 * One round of `area` (bereich()): for the shapes after the child washed `steine` ashore. Returns { steps: [{ id,
 * skill, form, p, events, answer, after }], end }. Very easy at first: one shape, or one stick question.
 */
export function plan(rec, state, rnd = Math.random, now = Date.now(), area = bereich(rec, rnd, now)) {
  const early = answers(rec, "formen") < 4;
  const { run } = BEREICHE[area];
  const memo = new Map();
  const once = (key, f) => (memo.has(key) ? memo.get(key) : (memo.set(key, f()), memo.get(key)));
  const offer = (q, s, chosen, at) => {
    if (early && !["form", "stock"].includes(q.id)) return []; // a new child: one shape or one stick
    if (early && run.positions[at].id === "form2") return [];
    const p = once(`${q.id}@${at}:${JSON.stringify(s.ufer)}:${s.damm.length}`, () => q.params(s, rnd, rec));
    if (!p) return [];
    // The second shape only half the time; a new child always gets its one question.
    return [{ skill: q.skill, p, always: early, chance: run.positions[at].id === "form2" ? 0.5 : 1 }];
  };
  /** The events of a question and what happens after it, so the owl plans on the bank as it will be. */
  const events = (q, s, p) => {
    const f = create(s);
    const ev = q.events(s, p);
    ev.forEach((e) => f.send(e));
    return [...ev, ...q.after(f.state, p, q.answer(f.state, p))];
  };
  // After the shapes (before "Wo ist noch ein …?") the owl builds the stones still on the bank into the wall
  // herself: the bank is clear, and the wall has shapes to ask about. Without this, "noch" could never come once
  // the shapes are learnt and no longer asked (the washed stones stayed on the bank, 29.11.).
  const MAUER = run.positions.findIndex((x) => x.id === "noch") - 1;
  const mauer = (s) => s.ufer.filter((x) => x.art === "stein").map((x) => ({ type: "damm", id: x.id }));
  const pass = (at, s) => (at === MAUER ? mauer(s) : []);
  const chosen = GameRun.plan({ ...run, min: early ? 1 : run.min, max: early ? 1 : run.max }, { rec, rnd, now, world: create(state), byId, offer, events, pass });
  // The round on the real bank, in the order of the positions.
  const w = create(state);
  const steps = [];
  const wall = () => {
    const ev = mauer(w.state);
    if (!ev.length) return;
    for (const e of ev) w.send(e);
    steps.push({ id: "mauer", plain: true, events: ev, after: [] });
  };
  for (const c of [...chosen, null]) {
    if (MAUER >= 0 && (c === null || c.at > MAUER) && !steps.some((x) => x.id === "mauer")) wall();
    if (!c) break;
    const q = c.q;
    const p = q.params(w.state, () => 0.5, rec) === null ? null : c.p;
    if (!p) continue;
    const ahead = w.fork();
    const ev = q.events(w.state, p);
    if (!ev.every((e) => ahead.send(e))) continue;
    // A question filled up later (gamerun.js) was planned on the bank of its own position; skip it when the bank
    // has changed so that it no longer fits (the stone of its shape went into the dam already).
    let answer;
    try {
      answer = q.answer(ahead.state, p);
    } catch {
      continue;
    }
    if (answer === undefined) continue;
    const after = q.after(ahead.state, p, answer);
    if (!after.every((e) => ahead.send(e))) continue;
    for (const e of [...ev, ...after]) w.send(e);
    steps.push({ id: q.id, skill: q.skill, form: q.form, p, events: ev, answer, after });
  }
  return { area, steps, end: [{ type: "abend" }] };
}
