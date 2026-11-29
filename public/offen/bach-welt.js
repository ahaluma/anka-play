// The stream of the open Tal (#/bach) as a simulated world, like the pond, the meadow, the garden and the hut: the
// state, the events that change it, the question catalogue and the plan of a round, all in one file. Pure, no
// screen: bach.js draws it, tools/check-offen.mjs plays it in Node.
//
// The stream brings things, and the child builds with them on the bank. What is built stays while the child is
// here: a dam of stones, a bridge of a stick across the water, a little fence of sticks, a seesaw. A round:
//   1. "Tipp ins Wasser!" at the start of each round: every tap washes a stone ashore.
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

import { isOpen, often, stand, asks } from "./skills.js";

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
const DRAN = ["neu", "uebt", "wackelt"];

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

const dran = (rec, id, now) => DRAN.includes(stand(rec, id, now));
const want = (rec, id, rnd, now) => isOpen(rec, id, now) && rnd() < often(rec, id, now);

/** The stones the child washes ashore: two shapes at first, three, then all four once "formen" is sicher. */
export function steine(rec, rnd = Math.random) {
  const n = rec.skills.formen?.wasSure ? 4 : answers(rec, "formen") >= 4 ? 3 : 2;
  return shuffled(rnd, FORMEN).slice(0, n).map((form) => ({ art: "stein", form, dreh: 0, gross: false }));
}

/**
 * One round, after the child washed `steine` ashore. Returns { steps: [{ id, skill, form, p, events, answer,
 * after }], end }. Very easy at first: one shape and one stick question.
 */
export function plan(rec, state, rnd = Math.random, now = Date.now()) {
  const w = create(state);
  const steps = [];
  const add = (id) => {
    const q = byId[id];
    if (!asks(rec, q.skill, now)) return false; // only questions in the child's Fragenkatalog
    const p = q.params(w.state, rnd, rec);
    if (!p) return false;
    const events = q.events(w.state, p);
    const ahead = w.fork();
    if (!events.every((e) => ahead.send(e))) return false;
    const answer = q.answer(ahead.state, p);
    const after = q.after(ahead.state, p, answer);
    if (!after.every((e) => ahead.send(e))) return false;
    for (const e of [...events, ...after]) w.send(e);
    steps.push({ id, skill: q.skill, form: q.form, p, events, answer, after });
    return true;
  };
  const early = answers(rec, "formen") < 4;
  // Building first, while the washed stones still all lie on the bank.
  if (want(rec, "bauen", rnd, now)) add("bild");
  // Shapes: one, or two with more stones on the bank; the turned ones once "formen" is sicher.
  const forms = early ? 1 : want(rec, "formen", rnd, now) ? between(rnd, 1, 2) : rnd() < 0.4 ? 1 : 0;
  for (let i = 0; i < forms; i++) add("form");
  if (want(rec, "formen2", rnd, now)) add("noch");
  // Lengths and weight: by how much each is practised; at most three of them, so a round stays short.
  const more = shuffled(rnd, [
    ["stock", "laenger"],
    ["ordnen", "ordnen3"],
    ["turm", "hoeher"],
    ["glas", "wasser"],
    ["waage", "schwerer"],
  ]).filter(([, k]) => want(rec, k, rnd, now) || (early && k === "laenger"));
  for (const [id] of more.slice(0, early ? 1 : 3)) if (steps.length < 5) add(id);
  // Never an empty round, never a round of one once the child is no longer new.
  for (const id of ["form", "stock", "turm", "glas", "waage", "ordnen"]) if (steps.length < (early ? 1 : 2)) add(id);
  return { steps, end: [{ type: "abend" }] };
}
