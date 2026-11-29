// The hill of the open Tal (#/huegel), with the puddle folded in (#/pfuetze leads here, 28.11.): a simulated
// world like the pond, the meadow, the garden and the hut. The state, the events that change it, the question
// catalogue and the plan of a round, all in one file. Pure, no screen: huegel.js draws it,
// tools/check-offen.mjs plays it in Node.
//
// The hill has a bench and a stone, and six places around them. Below it lies a puddle; its mirror image shows the
// hill as it is, upside down. A round is a loop:
//   1. The animals wait at the edge. "Tipp auf einen Platz!" (said once a visit; after that the places glow):
//      every tap lets the next animal sit there. Free, nothing to get wrong. The hill the child made is the trace
//      every later question asks about, and the puddle mirrors it.
//   2. Where: an animal hops to another place (announced first): "Wer sitzt jetzt unter der Bank?" Or the child
//      moves one: "Setz den Hasen hinter den Stein!" (the animal goes there, right or wrong, so the hill stays as
//      the words say).
//   3. Mirror: a gust of wind ripples the puddle (announced first); afterwards one animal in the mirror is another
//      one: "Was ist im Spiegelbild anders?" Then the water settles.
//   4. Remember: "Schau gut hin!", a cloud covers hill and puddle, behind it an animal runs away, the cloud moves
//      on: "Wer ist weggelaufen?" Then it comes back to its place.
//   5. Evening: the animals go to sleep, and new ones come for the next round.
// Every question comes right after the event that makes its state; the answer is read from the world.
//
// State:
//   tiere    [{ art, platz }] the animals of this round; platz null = waiting at the edge
//   spiegel  null, or { art, statt }: in the mirror, `statt` sits where `art` sits on the hill
//   wolke    whether the cloud covers hill and puddle
//   weg      null, or { art, platz }: the animal that ran away behind the cloud, and where it sat
// Events:
//   { type: "ankommen", arten }       new animals wait at the edge (a new round)
//   { type: "setzen", art, platz }    an animal sits on a free place (from the edge or from another place)
//   { type: "kraeuseln", art, statt } the wind ripples the puddle: the mirror shows `statt` instead of `art`
//   { type: "glatt" }                 the water settles, the mirror is right again
//   { type: "wolke" } / { type: "sonne" }   the cloud covers everything / moves on
//   { type: "weglaufen", art }        behind the cloud an animal runs away
//   { type: "zurueck" }               it comes back to its place
//   { type: "abend" }                 the animals go to sleep

import { isOpen, often, stand, asks } from "./skills.js";

export const LAGE1 = ["auf", "unter", "neben"];
export const LAGE2 = ["vor", "hinter", "zwischen"];
export const PLAETZE = [...LAGE1, ...LAGE2];
export const TIERE = ["hase", "frosch", "maus", "vogel"];
/** The skills of the hill, in the order the parents' page shows them. */
export const SKILLS = ["lage1", "lage2", "vergleichen", "bildmerken"];
export const lageSkill = (platz) => (LAGE1.includes(platz) ? "lage1" : "lage2");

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

export const empty = () => ({ tiere: [], spiegel: null, wolke: false, weg: null });
/** The animal on a place, or undefined. */
export const auf = (s, platz) => s.tiere.find((t) => t.platz === platz)?.art;
export const frei = (s) => PLAETZE.filter((p) => !auf(s, p));
export const sitzen = (s) => s.tiere.filter((t) => t.platz);
const tier = (s, art) => s.tiere.find((t) => t.art === art);
const quiet = (s) => !s.spiegel && !s.wolke && !s.weg;

const RULES = {
  ankommen: (s, e) => (e.arten?.length >= 2 && e.arten.length <= TIERE.length && new Set(e.arten).size === e.arten.length && e.arten.every((a) => TIERE.includes(a)) ? { ...empty(), tiere: e.arten.map((art) => ({ art, platz: null })) } : null),
  setzen: (s, e) => (quiet(s) && tier(s, e.art) && PLAETZE.includes(e.platz) && !auf(s, e.platz) ? { ...s, tiere: s.tiere.map((t) => (t.art === e.art ? { ...t, platz: e.platz } : t)) } : null),
  kraeuseln: (s, e) => (quiet(s) && tier(s, e.art)?.platz && TIERE.includes(e.statt) && e.statt !== e.art ? { ...s, spiegel: { art: e.art, statt: e.statt } } : null),
  glatt: (s) => (s.spiegel ? { ...s, spiegel: null } : null),
  wolke: (s) => (quiet(s) ? { ...s, wolke: true } : null),
  weglaufen: (s, e) => (s.wolke && !s.weg && tier(s, e.art)?.platz ? { ...s, weg: { art: e.art, platz: tier(s, e.art).platz }, tiere: s.tiere.map((t) => (t.art === e.art ? { ...t, platz: null } : t)) } : null),
  sonne: (s) => (s.wolke ? { ...s, wolke: false } : null),
  zurueck: (s) => (s.weg && !s.wolke && !auf(s, s.weg.platz) ? { ...s, weg: null, tiere: s.tiere.map((t) => (t.art === s.weg.art ? { ...t, platz: s.weg.platz } : t)) } : null),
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

// ---- The question catalogue --------------------------------------------------------------------------------
//   id       unique name
//   skill    (s, p) => the skill it counts for
//   params   (s, rnd, skill) => p, or null when it does not fit the hill now
//   events   (s, p) => what happens right before it is asked (seen; the screen announces it)
//   answer   (s, p) => the right answer, read from the world after the events
//   after    (s, p) => what happens after it
//   form     tier: tap an animal on the hill | platz: tap a place | spiegel: tap an animal in the mirror |
//            karte: one of the animals' pictures below
export const QUESTIONS = [
  // "Wer sitzt jetzt unter der Bank?" An animal hops onto a free place of the practised words first.
  {
    id: "wer",
    skill: (s, p) => lageSkill(p.platz),
    params: (s, rnd, skill) => {
      const ziele = frei(s).filter((p) => lageSkill(p) === skill);
      const wer = sitzen(s);
      return ziele.length && wer.length ? { art: pick(rnd, wer).art, platz: pick(rnd, ziele) } : null;
    },
    events: (s, p) => [{ type: "setzen", art: p.art, platz: p.platz }],
    answer: (s, p) => auf(s, p.platz),
    after: () => [],
    form: "tier",
  },
  // "Setz den Hasen hinter den Stein!" The place is free; the animal goes there after the answer either way.
  {
    id: "setz",
    skill: (s, p) => lageSkill(p.platz),
    params: (s, rnd, skill) => {
      const ziele = frei(s).filter((p) => lageSkill(p) === skill);
      const wer = sitzen(s);
      return ziele.length && wer.length ? { art: pick(rnd, wer).art, platz: pick(rnd, ziele) } : null;
    },
    events: () => [],
    answer: (s, p) => p.platz,
    after: (s, p) => [{ type: "setzen", art: p.art, platz: p.platz }],
    form: "platz",
  },
  // "Was ist im Spiegelbild anders?" One animal in the mirror is another one; the answer is its place (an animal
  // that is not on the hill when there is one, else one that sits elsewhere: then it is twice in the mirror).
  {
    id: "spiegel",
    skill: () => "vergleichen",
    params: (s, rnd) => {
      const wer = sitzen(s);
      if (!wer.length) return null;
      const art = pick(rnd, wer).art;
      const andere = TIERE.filter((a) => !tier(s, a));
      return { art, statt: pick(rnd, andere.length ? andere : TIERE.filter((a) => a !== art)) };
    },
    events: (s, p) => [{ type: "kraeuseln", art: p.art, statt: p.statt }],
    answer: (s) => tier(s, s.spiegel.art).platz,
    after: () => [{ type: "glatt" }],
    form: "spiegel",
  },
  // "Wer ist weggelaufen?" Behind the cloud; three animals on the hill at least, so it is worth remembering.
  {
    id: "weg",
    skill: () => "bildmerken",
    params: (s, rnd) => (sitzen(s).length >= 3 ? { art: pick(rnd, sitzen(s)).art } : null),
    events: (s, p) => [{ type: "wolke" }, { type: "weglaufen", art: p.art }, { type: "sonne" }],
    answer: (s) => s.weg.art,
    after: () => [{ type: "zurueck" }],
    form: "karte",
  },
];
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

const dran = (rec, id, now) => DRAN.includes(stand(rec, id, now));
const want = (rec, id, rnd, now) => isOpen(rec, id, now) && rnd() < often(rec, id, now);

/** How many animals come: two at first, three once the child has answered a few, four once "auf, unter, neben" is sicher. */
export const anzahl = (rec) => (rec.skills.lage1?.wasSure ? 4 : answers(rec, "lage1") >= 6 ? 3 : 2);

/**
 * One round. Returns { arten, steps: [{ id, skill, form, p, events, answer, after }], end }. The child places
 * the animals first (the screen sends one "setzen" per tap, onto the place tapped); `plan` is called after that,
 * on the hill as the child made it, so every question fits it. Very easy at first: one or two "Wer sitzt …?"
 */
export function arten(rec, rnd = Math.random) {
  return shuffled(rnd, TIERE).slice(0, anzahl(rec));
}

export function plan(rec, state, rnd = Math.random, now = Date.now()) {
  const w = create(state);
  const steps = [];
  const add = (id, skill) => {
    const q = byId[id];
    const p = q.params(w.state, rnd, skill);
    if (!p) return false;
    const events = q.events(w.state, p);
    const ahead = w.fork();
    if (!events.every((e) => ahead.send(e))) return false;
    for (const e of events) w.send(e);
    const answer = q.answer(w.state, p);
    const after = q.after(w.state, p);
    for (const e of after) w.send(e);
    steps.push({ id, skill: q.skill(w.state, p), form: q.form, p, events, answer, after });
    return true;
  };
  const early = answers(rec, "lage1") < 6;
  // Where: one or two, the practised words first. "Setz …!" once the child knows "Wer sitzt …?" a little.
  const lagen = ["lage1", "lage2"].filter((k) => asks(rec, k, now)); // in the Fragenkatalog
  const order = lagen.filter((k) => dran(rec, k, now)).concat(lagen.filter((k) => !dran(rec, k, now)));
  const wo = early ? 1 : between(rnd, 1, 2);
  for (let i = 0; i < wo; i++) {
    const wanted = order.filter((k) => want(rec, k, rnd, now));
    // The first one always comes; when no free place fits the practised words, the other words.
    const tries = i === 0 ? [...wanted, ...order.filter((k) => !wanted.includes(k))] : wanted;
    const id = !early && rnd() < 0.4 ? "setz" : "wer";
    tries.some((skill) => add(id, skill));
  }
  if (want(rec, "vergleichen", rnd, now)) add("spiegel");
  if (want(rec, "bildmerken", rnd, now)) add("weg");
  // Too few this time (all sicher, or no free place for the words): one more "Wer sitzt …?" with any open words.
  for (const skill of order) if (steps.length < 2 && !add("wer", skill)) add("setz", skill);
  if (!steps.length && asks(rec, "vergleichen", now)) add("spiegel");
  return { steps, end: [{ type: "abend" }] };
}
