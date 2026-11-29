// The meadow of the open Tal (#/wiese) as a simulated world, the same way as the pond (world.js, questions.js,
// runs.js, owl.js), all in one file: the state, the events that change it, the question catalogue and the run.
// Pure, no screen: wiese.js draws it, tools/check-offen.mjs plays it in Node.
//
// Rule (28.11.): first the world changes and the child sees it, then the question about exactly that state. Every
// question names the events that make its state (`events`), its answer is read from the world after them, and
// `after` names what the world does once it is answered (the butterfly flies off and shows the number).
//
// How often a question comes follows the stand of its skill (skills.js HOW_OFTEN): what is practised comes
// often, what is sicher rarely, what was sicher for a week now and then, never not at all.
//
// State:
//   laenge      how long the path is: 5, 10 or 20 stones (grows with what the child can)
//   gelegt      how many stones lie
//   falter      butterflies on the path: [{ farbe, stein, deckt }] (deckt: it sits on the number and hides it)
//   sucht       a butterfly looking for a stone: { farbe, stein } or null
//   schnecke    the stone the snail sits on, 0 = not on the path
//   reihe       hedgehogs walking one behind the other to the flower, the first one in front; each carries
//               something on its back: [ding]. While they walk, the path is put away (no numbers to distract).
//   geschichte  what grows beside the flower: { art: "blume" | "raupe", stufe: 1 to 3 }
// Events:
//   { type: "verlaengern", laenge }   the path gets longer (new pale places)
//   { type: "legen" }                 the next stone lies down (the child's free action)
//   { type: "landen", farbe, stein }  a butterfly sits beside the number of a stone
//   { type: "suchen", farbe, stein }  a butterfly flutters over the path, it wants to land on a stone
//   { type: "zudecken", farbe, stein }  a butterfly sits on the number and hides it
//   { type: "wegfliegen", stein }     the butterfly on that stone flies off
//   { type: "schnecke", stein }       the snail comes onto a stone
//   { type: "kriechen", n }           the snail crawls n stones on (back when n < 0)
//   { type: "anstellen", dinge }      hedgehogs come and walk to the flower in a line, one after the other
//   { type: "saeen", art }            a new story starts: a seed in the earth, a caterpillar on a leaf
//   { type: "wachsen" }               the story grows one step
//   { type: "wind" }                  the run ends: butterflies fly off, the snail and the hedgehogs go home
// An event that cannot happen is refused and changes nothing.

import { isOpen, often, stand, asks } from "./skills.js";

export const MIN_Q = 3;
export const MAX_Q = 5;
export const COLOURS = ["gelb", "blau", "rot", "lila", "orange"];
/** What the hedgehogs carry on their backs, so the child can tell them apart. */
export const DINGE = ["apfel", "pilz", "blatt", "beere", "zapfen"];
export const STORIES = { blume: ["samen", "keim", "bluete"], raupe: ["raupe", "puppe", "falter"] };
/** The skills of the meadow, in the order the parents' page shows them. */
export const SKILLS = ["stein", "reihe10", "reihe20", "weiter", "erster", "vorher"];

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
const wasSure = (rec, id) => !!rec.skills[id]?.wasSure;
const answers = (rec, id) => (rec.skills[id] ? rec.skills[id].right + rec.skills[id].wrong : 0);

/** How long the path is for this child: 5 stones, 10 once finding numbers is sicher, 20 once 1 to 10 in order is. */
export const laengeFor = (rec) => (wasSure(rec, "reihe10") ? 20 : wasSure(rec, "stein") ? 10 : 5);

export const empty = () => ({ laenge: 5, gelegt: 0, falter: [], sucht: null, schnecke: 0, reihe: [], geschichte: { art: "blume", stufe: 1 } });

const onPath = (s, k) => Number.isInteger(k) && k >= 1 && k <= s.gelegt;
const taken = (s, farbe) => s.falter.some((f) => f.farbe === farbe) || s.sucht?.farbe === farbe;
const sitting = (s, k) => s.falter.some((f) => f.stein === k);

const RULES = {
  verlaengern: (s, e) => (e.laenge > s.laenge ? { ...s, laenge: e.laenge } : null),
  legen: (s) => (s.gelegt < s.laenge ? { ...s, gelegt: s.gelegt + 1 } : null),
  landen: (s, e) =>
    onPath(s, e.stein) && !sitting(s, e.stein) && (!taken(s, e.farbe) || s.sucht?.farbe === e.farbe)
      ? { ...s, sucht: null, falter: [...s.falter, { farbe: e.farbe, stein: e.stein, deckt: false }] }
      : null,
  suchen: (s, e) => (onPath(s, e.stein) && !taken(s, e.farbe) && !s.sucht ? { ...s, sucht: { farbe: e.farbe, stein: e.stein } } : null),
  zudecken: (s, e) => (onPath(s, e.stein) && !sitting(s, e.stein) && !taken(s, e.farbe) ? { ...s, falter: [...s.falter, { farbe: e.farbe, stein: e.stein, deckt: true }] } : null),
  wegfliegen: (s, e) => (sitting(s, e.stein) ? { ...s, falter: s.falter.filter((f) => f.stein !== e.stein) } : null),
  schnecke: (s, e) => (onPath(s, e.stein) ? { ...s, schnecke: e.stein } : null),
  kriechen: (s, e) => (s.schnecke > 0 && e.n !== 0 && onPath(s, s.schnecke + e.n) ? { ...s, schnecke: s.schnecke + e.n } : null),
  anstellen: (s, e) => (!s.reihe.length && e.dinge.length >= 2 && e.dinge.every((d) => DINGE.includes(d)) && new Set(e.dinge).size === e.dinge.length ? { ...s, reihe: [...e.dinge] } : null),
  saeen: (s, e) => (STORIES[e.art] ? { ...s, geschichte: { art: e.art, stufe: 1 } } : null),
  wachsen: (s) => (s.geschichte.stufe < 3 ? { ...s, geschichte: { ...s.geschichte, stufe: s.geschichte.stufe + 1 } } : null),
  wind: (s) => ({ ...s, falter: [], sucht: null, schnecke: 0, reihe: [] }),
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
//   id        unique name
//   position  where in a run it fits (RUN)
//   skills    the skills it can count for; the owl picks one (by how often each should come now)
//   fits      (ctx, skill) => may it be asked for this child now?
//   params    (s, rnd, skill, ctx) => p: chosen when the run is planned, on the world as it is then
//   events    (s, p) => the events that make the state the question asks about (the child sees them happen)
//   answer    (s, p) => the right answer, read from the world after `events`
//   after     (s, p) => what the world does once the question is answered
//   form      how the screen asks: number | stone (tap a stone) |
//             igel (tap a hedgehog in the line) | rank (tap a word: Erster …) | pic (tap one of three pictures) | order (tap three pictures in order)

const freeColour = (s, rnd) => pick(rnd, COLOURS.filter((f) => !taken(s, f)));
/** A stone for a question about numbers of this skill: 1 to 10, or 11 to 20; small ones when the child is stuck. */
const range = (s, skill, ctx) => (skill === "reihe20" ? [11, s.gelegt] : [1, Math.min(ctx.easy ? 5 : 10, s.gelegt)]);
const coveredBy = (s, p) => s.falter.find((f) => f.farbe === p.farbe)?.stein;

export const QUESTIONS = [
  // ---- Finden: a butterfly lands beside a number. "Auf welchem Stein sitzt der gelbe Schmetterling?"
  {
    id: "stein-wo",
    position: "finden",
    skills: ["stein"],
    fits: () => true,
    params: (s, rnd, skill, ctx) => ({ farbe: freeColour(s, rnd), stein: between(rnd, 1, ctx.easy ? Math.min(5, s.gelegt) : s.gelegt) }),
    events: (s, p) => [{ type: "landen", farbe: p.farbe, stein: p.stein }],
    answer: (s, p) => s.falter.find((f) => f.farbe === p.farbe).stein,
    after: (s, p) => [{ type: "wegfliegen", stein: p.stein }],
    form: "number",
  },
  // A butterfly looks for a stone: "Der Schmetterling will auf die 7. Tipp auf den Stein mit der 7!" Then it lands.
  {
    id: "stein-tipp",
    position: "finden",
    skills: ["stein"],
    fits: () => true,
    params: (s, rnd, skill, ctx) => ({ farbe: freeColour(s, rnd), stein: between(rnd, 1, ctx.easy ? Math.min(5, s.gelegt) : s.gelegt) }),
    events: (s, p) => [{ type: "suchen", farbe: p.farbe, stein: p.stein }],
    answer: (s) => s.sucht.stein,
    after: (s, p) => [
      { type: "landen", farbe: p.farbe, stein: p.stein },
      { type: "wegfliegen", stein: p.stein },
    ],
    form: "stone",
  },
  // ---- Nachbarn: a butterfly sits on a number and hides it. "Welche Zahl kommt nach sechs?"
  {
    id: "nach",
    position: "nachbar",
    skills: ["reihe10", "reihe20"],
    fits: () => true,
    params: (s, rnd, skill, ctx) => {
      const [lo, hi] = range(s, skill, ctx);
      const stein = between(rnd, Math.max(lo, 2), hi);
      return { farbe: freeColour(s, rnd), stein, at: stein - 1 };
    },
    events: (s, p) => [{ type: "zudecken", farbe: p.farbe, stein: p.stein }],
    answer: coveredBy,
    after: (s, p) => [{ type: "wegfliegen", stein: p.stein }],
    form: "number",
  },
  // "Welche Zahl kommt vor sechs?": now and then from the start, more often once "nach" is sicher.
  {
    id: "vor",
    position: "nachbar",
    skills: ["reihe10", "reihe20"],
    fits: () => true,
    chance: (ctx, skill) => (ctx.sure(skill) ? 0.6 : 0.3),
    params: (s, rnd, skill, ctx) => {
      const [lo, hi] = range(s, skill, ctx);
      const stein = between(rnd, lo, hi - 1);
      return { farbe: freeColour(s, rnd), stein, at: stein + 1 };
    },
    events: (s, p) => [{ type: "zudecken", farbe: p.farbe, stein: p.stein }],
    answer: coveredBy,
    after: (s, p) => [{ type: "wegfliegen", stein: p.stein }],
    form: "number",
  },
  // "Welche Zahl versteckt der Schmetterling zwischen vier und sechs?": once the numbers in order are sicher.
  {
    id: "zwischen",
    position: "nachbar",
    skills: ["reihe10", "reihe20"],
    fits: (ctx, skill) => ctx.sure(skill),
    params: (s, rnd, skill, ctx) => {
      const [lo, hi] = range(s, skill, ctx);
      const stein = between(rnd, Math.max(lo, 2), hi - 1);
      return { farbe: freeColour(s, rnd), stein, a: stein - 1, b: stein + 1 };
    },
    events: (s, p) => [{ type: "zudecken", farbe: p.farbe, stein: p.stein }],
    answer: coveredBy,
    after: (s, p) => [{ type: "wegfliegen", stein: p.stein }],
    form: "number",
  },
  // ---- Weiter: the snail comes onto a stone and wants to crawl on. "Wo kommt sie an?" Then it crawls there.
  {
    id: "schnecke-weiter",
    position: "weiter",
    skills: ["weiter"],
    fits: () => true,
    params: (s, rnd) => {
      const n = between(rnd, 1, Math.min(3, s.gelegt - 1));
      return { n, stein: between(rnd, 1, s.gelegt - n) };
    },
    events: (s, p) => [{ type: "schnecke", stein: p.stein }],
    answer: (s, p) => s.schnecke + p.n,
    after: (s, p) => [{ type: "kriechen", n: p.n }],
    form: "stone",
  },
  {
    id: "schnecke-zurueck",
    position: "weiter",
    skills: ["weiter"],
    fits: (ctx) => ctx.answers("weiter") >= 10,
    params: (s, rnd) => {
      const n = between(rnd, 1, Math.min(2, s.gelegt - 1));
      return { n: -n, stein: between(rnd, n + 1, s.gelegt) };
    },
    events: (s, p) => [{ type: "schnecke", stein: p.stein }],
    answer: (s, p) => s.schnecke + p.n,
    after: (s, p) => [{ type: "kriechen", n: p.n }],
    form: "stone",
  },
  // ---- Reihe: hedgehogs walk to the flower one behind the other (once per run; a second question asks the same
// line). The path is put away meanwhile, so no number gives an answer away.
  {
    id: "reihe-tipp",
    position: "reihe",
    skills: ["erster"],
    fits: () => true,
    params: (s, rnd, skill, ctx) => {
      const dinge = queue(s, rnd, ctx);
      return { dinge, rank: ctx.easy ? 0 : between(rnd, 0, dinge.length - 1) };
    },
    events: lineUp,
    answer: (s, p) => s.reihe.at(p.rank),
    form: "igel",
  },
  {
    id: "reihe-erster",
    position: "reihe",
    skills: ["erster"],
    fits: () => true,
    params: (s, rnd, skill, ctx) => {
      const dinge = queue(s, rnd, ctx);
      return { dinge, rank: ctx.easy || rnd() < 0.5 ? 0 : dinge.length - 1 };
    },
    events: lineUp,
    answer: (s, p) => s.reihe.at(p.rank),
    form: "igel",
  },
  {
    id: "reihe-wievielte",
    position: "reihe",
    skills: ["erster"],
    fits: (ctx) => ctx.answers("erster") >= 10,
    params: (s, rnd, skill, ctx) => {
      const dinge = queue(s, rnd, ctx);
      return { dinge, ding: pick(rnd, dinge) };
    },
    events: lineUp,
    answer: (s, p) => s.reihe.indexOf(p.ding) + 1,
    form: "rank",
  },
  // ---- Geschichte: the story beside the flower grows one step, then "Was war vorher?" / "Was kommt danach?"
  {
    id: "vorher",
    position: "geschichte",
    skills: ["vorher"],
    fits: () => true,
    params: (s, rnd) => ({ art: s.geschichte.stufe < 3 ? s.geschichte.art : other(s.geschichte.art) }),
    events: (s, p) => (s.geschichte.stufe < 3 ? [{ type: "wachsen" }] : [{ type: "saeen", art: p.art }, { type: "wachsen" }]),
    answer: (s) => STORIES[s.geschichte.art].at(s.geschichte.stufe - 2),
    form: "pic",
  },
  // Always asked at the middle picture, so there is one after it.
  {
    id: "danach",
    position: "geschichte",
    skills: ["vorher"],
    fits: () => true,
    params: (s) => ({ art: s.geschichte.stufe === 1 ? s.geschichte.art : other(s.geschichte.art) }),
    events: (s, p) => (s.geschichte.stufe === 1 ? [{ type: "wachsen" }] : [{ type: "saeen", art: p.art }, { type: "wachsen" }]),
    answer: (s) => STORIES[s.geschichte.art].at(s.geschichte.stufe),
    form: "pic",
  },
  // The story grows to its end: "Leg die Bilder so hin, wie es passiert ist!"
  {
    id: "ordnen",
    position: "geschichte",
    skills: ["vorher"],
    fits: (ctx) => ctx.answers("vorher") >= 6,
    params: (s) => ({ art: s.geschichte.stufe < 3 ? s.geschichte.art : other(s.geschichte.art) }),
    events: (s, p) => {
      const from = s.geschichte.stufe < 3 ? s.geschichte.stufe : 0;
      const grow = Array.from({ length: 3 - Math.max(from, 1) }, () => ({ type: "wachsen" }));
      return from ? grow : [{ type: "saeen", art: p.art }, ...grow];
    },
    answer: (s) => STORIES[s.geschichte.art].join(" "),
    form: "order",
  },
];

function other(art) {
  return art === "blume" ? "raupe" : "blume";
}
/** The hedgehogs for the line: the line already walking, or 3 new ones (4 after 10 answers, 5 once sicher). */
function queue(s, rnd, ctx) {
  if (s.reihe.length) return s.reihe;
  const n = ctx.easy ? 3 : ctx.sure("erster") ? 5 : ctx.answers("erster") >= 10 ? 4 : 3;
  return shuffled(rnd, DINGE).slice(0, n);
}
function lineUp(s, p) {
  return s.reihe.length ? [] : [{ type: "anstellen", dinge: p.dinge }];
}

export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

/** The run of the meadow: positions in order, at most `most` questions each, MIN_Q to MAX_Q questions in all. */
export const RUN = {
  positions: [
    { id: "finden", questions: ["stein-wo", "stein-tipp"], most: 2 },
    { id: "nachbar", questions: ["nach", "vor", "zwischen"], most: 2 },
    { id: "weiter", questions: ["schnecke-weiter", "schnecke-zurueck"], most: 1 },
    { id: "reihe", questions: ["reihe-tipp", "reihe-erster", "reihe-wievielte"], most: 2 },
    { id: "geschichte", questions: ["vorher", "danach", "ordnen"], most: 1 },
  ],
  min: MIN_Q,
  max: MAX_Q,
};

/** A skill that only works on a long enough path. */
const pathFits = (laenge, skill) => skill !== "reihe20" || laenge >= 20;

/** What a question's `fits` may ask about the child. */
export const context = (rec, now = Date.now()) => ({
  sure: (id) => wasSure(rec, id),
  answers: (id) => answers(rec, id),
  easy: rec.wrongRow >= 3,
  dran: (id) => ["neu", "uebt", "wackelt"].includes(stand(rec, id, now)),
});

/** One of `ids`, weighted by how often each should come now. */
function weighted(rec, ids, rnd, now) {
  const weights = ids.map((id) => often(rec, id, now) + 0.02);
  let r = rnd() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ids.length; i++) if ((r -= weights.at(i)) < 0) return ids.at(i);
  return ids.at(-1);
}

/**
 * Plan one run on the world as it is now. Returns
 *   { start: "legen" | "rufen", before: [events], lay: number of stones the child lays, steps, end: [events] }
 * with steps [{ id, position, skill, form, p, events, answer, after }] in order. The owl plays the run ahead on
 * a copy of the world, so every step's events can happen and its answer is read from the world after them.
 *
 * Which questions: per position, each fitting question whose skill is open comes with the chance of its skill's
 * stand (practised 90 %, sicher 25 %, a week sicher 10 %); then up to MIN_Q from the rest (skills being
 * practised first), and at most MAX_Q (the most needed kept).
 */
export function plan(rec, state = empty(), rnd = Math.random, now = Date.now()) {
  const ctx = context(rec, now);
  const w = create(state);
  const before = [];
  const laenge = laengeFor(rec);
  if (laenge > w.state.laenge) before.push({ type: "verlaengern", laenge });
  for (const e of before) w.send(e);
  const lay = w.state.laenge - w.state.gelegt;
  for (let i = 0; i < lay; i++) w.send({ type: "legen" });

  const chosen = [];
  const spare = [];
  RUN.positions.forEach((pos, at) => {
    for (const id of shuffled(rnd, pos.questions)) {
      const q = byId[id];
      const skills = q.skills.filter((k) => asks(rec, k, now) && pathFits(w.state.laenge, k) && q.fits(ctx, k));
      if (!skills.length) continue;
      const skill = weighted(rec, skills, rnd, now);
      const c = { q, skill, at, need: often(rec, skill, now) + rnd() * 0.2 };
      if (chosen.filter((x) => x.at === at).length < pos.most && rnd() < often(rec, skill, now) * (q.chance?.(ctx, skill) ?? 1)) chosen.push(c);
      else spare.push(c);
    }
  });
  // Fill up to min: skills being practised first, then any open one.
  const room = (c) => chosen.filter((x) => x.at === c.at).length < RUN.positions[c.at].most;
  while (chosen.length < RUN.min) {
    const left = spare.filter((c) => !chosen.includes(c) && room(c));
    if (!left.length) break;
    const needed = left.filter((c) => ctx.dran(c.skill));
    const from = needed.length ? needed : left;
    chosen.push(from[Math.floor(rnd() * from.length)]);
  }
  // At most max: keep the most needed.
  const kept = [...chosen].sort((a, b) => b.need - a.need).slice(0, RUN.max);
  kept.sort((a, b) => a.at - b.at || chosen.indexOf(a) - chosen.indexOf(b));

  const steps = [];
  for (const { q, skill, at } of kept) {
    const p = q.params(w.state, rnd, skill, ctx);
    const events = q.events(w.state, p);
    const ahead = w.fork();
    if (!events.every((e) => ahead.send(e))) continue;
    for (const e of events) w.send(e);
    const answer = q.answer(w.state, p);
    const after = q.after?.(w.state, p) ?? [];
    for (const e of after) w.send(e);
    steps.push({ id: q.id, position: RUN.positions[at].id, skill, form: q.form, p, events, answer, after });
  }
  return { start: lay > 0 ? "legen" : "rufen", before, lay, steps, end: [{ type: "wind" }] };
}
