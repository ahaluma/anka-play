// The sticks by the stream of the open Tal (#/bach, the plan "Orte nach Fragenkatalog", 30.11.): sand with a heap of
// sticks, a row of pebbles, and a stream. A simulated world like the picnic: the state, the events that change it,
// the question catalogue and the plan of a round, all in one file. Pure, no screen: bach.js draws it,
// tools/check-offen.mjs plays it in Node.
//
// The setup never changes (asked for 30.11.: "easy setup, like the picnic"): the sand on the left, the stream on the
// right, the pebbles in a row below the sticks the owl brings. Only what the owl and the child do with the sticks
// changes. A round:
//   1. The bridge: two sticks, "Welcher Stock ist länger?" The longer one goes across the stream. Or one stick:
//      "Reicht der Stock über den Bach?" Then it is laid; a short one falls in and floats away.
//   2. Two sticks stuck upright into the sand: "Welcher Stock ist höher?" The flag goes up on the higher one.
//   3. Three sticks: "Leg die Stöcke vom kurzen zum langen!" They stand as a little fence.
//   4. Rand: a stick along the pebbles: "Wie viele Steine lang ist der Stock?"
// The five perspectives (docs/FRAGENKATALOG.md): 👁️ which is longer or higher, 🔍 does it reach (said before it is
// laid), ✋ lay them in order, ✅ "Die Eule sagt: Dieser Stock ist länger. Stimmt das?", 🔑 the fence has a gap in the
// middle: which stick fits (the order used in a new way), and "Welcher Stock reicht über den Bach?" (longer used
// against the stream). ✅ also for the order: the owl lays the fence herself, "Der Zaun geht vom kurzen zum langen.
// Stimmt das?"
// What the child did not do (the question did not come, or the skill is gemeistert), the owl does herself, shortly:
// so the bridge always stands. At the end the stream takes the sticks.
//
// State:
//   bach     the width of the stream (in pebbles)
//   haufen   the sticks the owl brought, lying in the sand: [{ id, len }] (three at most)
//   bruecke  the length of the stick across the stream, or null
//   pfaehle  null, or { links, rechts, fahne }: the two upright sticks and where the flag is ("links", "rechts", null)
//   zaun     the lengths of the fence, left to right; null where a stick is missing
//   mass     the length of the stick lying along the pebbles, or null
//   id       the next id
// Events:
//   { type: "start", bach }              a new round: the stream this wide, nothing in the sand
//   { type: "bringen", len }             sticks into the sand (without ids; a list of lengths)
//   { type: "bruecke", id }              a stick that reaches across the stream     { type: "versinkt", id }   one that does not
//   { type: "aufstellen", links, rechts } two sticks upright           { type: "fahne", seite }   the flag up on one
//   { type: "zaun", ids }                three sticks as a fence, in this order
//   { type: "sortieren" }                the fence put in order, short to long
//   { type: "zaunLuecke", len }          the owl's fence with a gap: [short, null, long]   { type: "einsetzen", id }   a stick into it
//   { type: "anlegen", id } / { type: "weg" }   a stick along the pebbles / taken away
//   { type: "aufraeumen" }               the sticks left in the sand go back on the heap
//   { type: "fertig" }                   the stream takes everything

import { stand } from "./skills.js";
import * as GameRun from "./gamerun.js";

/** The skills of the sticks, in the order the parents' page shows them (Rand last). */
export const SKILLS = ["laenger", "ordnen3", "messen"];
export const STEINE = 9;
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

export const empty = (bach = 4) => ({ bach, haufen: [], bruecke: null, pfaehle: null, zaun: [], mass: null, id: 1 });
const stock = (s, id) => s.haufen.find((x) => x.id === id);
const ohne = (s, ids) => s.haufen.filter((x) => !ids.includes(x.id));
const len = (s, id) => stock(s, id)?.len;

const RULES = {
  start: (s, e) => (Number.isInteger(e.bach) && e.bach >= 3 && e.bach <= 5 ? empty(e.bach) : null),
  bringen: (s, e) => (e.len?.length && e.len.every((n) => Number.isInteger(n) && n >= 1 && n <= STEINE) && s.haufen.length + e.len.length <= 3 ? { ...s, haufen: [...s.haufen, ...e.len.map((n, i) => ({ id: s.id + i, len: n }))], id: s.id + e.len.length } : null),
  bruecke: (s, e) => (s.bruecke === null && len(s, e.id) > s.bach ? { ...s, haufen: ohne(s, [e.id]), bruecke: len(s, e.id) } : null),
  versinkt: (s, e) => (s.bruecke === null && len(s, e.id) < s.bach ? { ...s, haufen: ohne(s, [e.id]) } : null),
  aufstellen: (s, e) => (!s.pfaehle && e.links !== e.rechts && stock(s, e.links) && stock(s, e.rechts) ? { ...s, haufen: ohne(s, [e.links, e.rechts]), pfaehle: { links: len(s, e.links), rechts: len(s, e.rechts), fahne: null } } : null),
  fahne: (s, e) => (s.pfaehle && !s.pfaehle.fahne && ["links", "rechts"].includes(e.seite) ? { ...s, pfaehle: { ...s.pfaehle, fahne: e.seite } } : null),
  zaun: (s, e) => (!s.zaun.length && e.ids?.length === 3 && new Set(e.ids).size === 3 && e.ids.every((id) => stock(s, id)) ? { ...s, haufen: ohne(s, e.ids), zaun: e.ids.map((id) => len(s, id)) } : null),
  sortieren: (s) => (s.zaun.length === 3 && s.zaun.every((x) => x !== null) ? { ...s, zaun: [...s.zaun].sort((a, b) => a - b) } : null),
  zaunLuecke: (s, e) => (!s.zaun.length && e.len?.length === 3 && e.len[1] === null && e.len[0] + 2 <= e.len[2] - 2 ? { ...s, zaun: [...e.len] } : null),
  einsetzen: (s, e) => {
    const l = len(s, e.id);
    return s.zaun[1] === null && l > s.zaun[0] && l < s.zaun[2] ? { ...s, haufen: ohne(s, [e.id]), zaun: [s.zaun[0], l, s.zaun[2]] } : null;
  },
  anlegen: (s, e) => (s.mass === null && stock(s, e.id) ? { ...s, haufen: ohne(s, [e.id]), mass: len(s, e.id) } : null),
  weg: (s) => (s.mass !== null ? { ...s, mass: null } : null),
  aufraeumen: (s) => ({ ...s, haufen: [] }),
  fertig: (s) => empty(s.bach),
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

/** A new round: the stream three to five pebbles wide. */
export const start = (rnd = Math.random) => ({ type: "start", bach: between(rnd, 3, 5) });
/** Which upright stick is higher. */
export const hoeher = (p) => (p.links > p.rechts ? "links" : "rechts");

// ---- The question catalogue -------------------------------------------------------------------------------
//   params (s, rnd, ctx) => p, or null; events: what happens right before it is asked; answer: read from the world
//   after the events; after: what happens with the answer; form: tap (a stick, or one of the upright ones),
//   janein, reihe (three sticks in order), zahl (number cards)
export const QUESTIONS = [
  // "Welcher Stock ist länger?" Two sticks at least two pebbles apart; the longer one reaches across the stream.
  {
    id: "laenger",
    skill: "laenger",
    params: (s, rnd) => {
      if (s.bruecke !== null) return null;
      const short = between(rnd, 1, s.bach - 1);
      const long = between(rnd, Math.max(s.bach + 1, short + 2), Math.max(s.bach + 1, short + 2) + 2);
      return { len: shuffled(rnd, [short, long]) };
    },
    events: (s, p) => [{ type: "bringen", len: p.len }],
    answer: (s) => s.haufen.reduce((a, b) => (b.len > a.len ? b : a)).id,
    after: (s, p, answer) => [{ type: "bruecke", id: answer }, { type: "aufraeumen" }],
    form: "tap",
  },
  // 🔍 "Reicht der Stock über den Bach?" One stick, clearly longer or clearly shorter (two pebbles); then it is
  // laid, and a short one falls in: the owl brings a long one.
  {
    id: "reicht",
    skill: "laenger",
    params: (s, rnd, ctx) => {
      if (s.bruecke !== null || ctx.answers("laenger") < 6) return null;
      return { len: s.bach < 4 || rnd() < 0.5 ? s.bach + 2 : s.bach - 2 };
    },
    events: (s, p) => [{ type: "bringen", len: [p.len] }],
    answer: (s) => (s.haufen[0].len > s.bach ? "ja" : "nein"),
    after: (s, p, answer) => {
      const id = s.haufen[0].id;
      return answer === "ja" ? [{ type: "bruecke", id }] : [{ type: "versinkt", id }, { type: "bringen", len: [s.bach + 2] }, { type: "bruecke", id: s.id }];
    },
    form: "janein",
  },
  // ✅ "Die Eule sagt: Dieser Stock ist länger. Stimmt das?" Two sticks like above; the owl lifts one of them. Then
  // the longer one goes across. Once the child has answered six times.
  {
    id: "pruefen",
    skill: "laenger",
    params: (s, rnd, ctx) => {
      if (s.bruecke !== null || ctx.answers("laenger") < 6) return null;
      const short = between(rnd, 1, s.bach - 1);
      const long = between(rnd, Math.max(s.bach + 1, short + 2), Math.max(s.bach + 1, short + 2) + 2);
      return { len: shuffled(rnd, [short, long]), zeigt: rnd() < 0.5 ? 0 : 1 };
    },
    events: (s, p) => [{ type: "bringen", len: p.len }],
    answer: (s, p) => (s.haufen[p.zeigt].len === Math.max(...s.haufen.map((x) => x.len)) ? "ja" : "nein"),
    after: (s) => [{ type: "bruecke", id: s.haufen.reduce((a, b) => (b.len > a.len ? b : a)).id }, { type: "aufraeumen" }],
    form: "janein",
  },
  // 🔑 "Welcher Stock reicht über den Bach?" Three sticks: two clearly too short, one clearly long enough.
  {
    id: "welcher",
    skill: "laenger",
    params: (s, rnd, ctx) => {
      if (s.bruecke !== null || ctx.answers("laenger") < 6) return null;
      return { len: shuffled(rnd, [between(rnd, 1, s.bach - 2), between(rnd, 1, s.bach - 2), s.bach + between(rnd, 2, 3)]) };
    },
    events: (s, p) => [{ type: "bringen", len: p.len }],
    answer: (s) => s.haufen.find((x) => x.len > s.bach).id,
    after: (s, p, answer) => [{ type: "bruecke", id: answer }, { type: "aufraeumen" }],
    form: "tap",
  },
  // "Welcher Stock ist höher?" Two sticks upright in the sand, two apart; the flag goes up on the higher one.
  {
    id: "hoeher",
    skill: "laenger",
    params: (s, rnd) => {
      if (s.pfaehle) return null;
      const a = between(rnd, 2, 5);
      return { len: shuffled(rnd, [a, a + between(rnd, 2, 3)]) };
    },
    events: (s, p) => [{ type: "bringen", len: p.len }, { type: "aufstellen", links: s.id, rechts: s.id + 1 }],
    answer: (s) => hoeher(s.pfaehle),
    after: (s, p, answer) => [{ type: "fahne", seite: answer }],
    form: "pfahl",
  },
  // "Leg die Stöcke vom kurzen zum langen!" Three sticks two apart; they stand as a fence.
  {
    id: "ordnen",
    skill: "ordnen3",
    params: (s, rnd) => {
      if (s.zaun.length) return null;
      const b = between(rnd, 2, 3);
      return { len: shuffled(rnd, [b, b + 2, b + 4]) };
    },
    events: (s, p) => [{ type: "bringen", len: p.len }],
    answer: (s) => [...s.haufen].sort((a, b) => a.len - b.len).map((x) => x.id),
    after: (s, p, answer) => [{ type: "zaun", ids: answer }],
    form: "reihe",
  },
  // ✅ "Die Eule sagt: Der Zaun geht vom kurzen zum langen. Stimmt das?" The owl lays three sticks herself, in order
  // or with two swapped; when not, she puts them right.
  {
    id: "zaunpruefen",
    skill: "ordnen3",
    params: (s, rnd, ctx) => {
      if (s.zaun.length || ctx.answers("ordnen3") < 2) return null;
      const b = between(rnd, 2, 3);
      const l = [b, b + 2, b + 4];
      if (rnd() < 0.5) {
        const i = between(rnd, 0, 1);
        [l[i], l[i + 1]] = [l[i + 1], l[i]];
      }
      return { len: l };
    },
    events: (s, p) => [{ type: "bringen", len: p.len }, { type: "zaun", ids: [s.id, s.id + 1, s.id + 2] }],
    answer: (s) => (s.zaun.every((x, i) => i === 0 || x > s.zaun[i - 1]) ? "ja" : "nein"),
    after: (s, p, answer) => (answer === "ja" ? [] : [{ type: "sortieren" }]),
    form: "janein",
  },
  // 🔑 "Im Zaun fehlt ein Stock. Welcher passt in die Lücke?" The owl's fence, short and long, the middle missing;
  // two sticks: the one between, and one shorter or longer than both. Once the child has laid three in order twice.
  {
    id: "luecke",
    skill: "ordnen3",
    params: (s, rnd, ctx) => {
      if (s.zaun.length || ctx.answers("ordnen3") < 2) return null;
      const b = between(rnd, 2, 3);
      const falsch = b - 2 >= 1 && rnd() < 0.5 ? b - 2 : b + 6;
      return { zaun: [b, null, b + 4], len: shuffled(rnd, [b + 2, falsch]) };
    },
    events: (s, p) => [{ type: "zaunLuecke", len: p.zaun }, { type: "bringen", len: p.len }],
    answer: (s) => s.haufen.find((x) => x.len > s.zaun[0] && x.len < s.zaun[2]).id,
    after: (s, p, answer) => [{ type: "einsetzen", id: answer }, { type: "aufraeumen" }],
    form: "tap",
  },
  // Rand: "Wie viele Steine lang ist der Stock?" A stick two to seven pebbles long along the row of pebbles.
  {
    id: "messen",
    skill: "messen",
    params: (s, rnd) => {
      if (s.mass !== null) return null;
      const n = between(rnd, 2, 7);
      return { len: n, zahlen: [n - 1, n, n + 1].filter((z) => z >= 1) };
    },
    events: (s, p) => [{ type: "bringen", len: [p.len] }, { type: "anlegen", id: s.id }],
    answer: (s) => s.mass,
    after: () => [{ type: "weg" }],
    form: "zahl",
  },
];
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

/** The run of one round: the bridge, the upright sticks, the fence, the pebbles. */
export const RUN = {
  positions: [
    { id: "bruecke", questions: ["laenger", "reicht", "pruefen", "welcher"], most: 1, shuffle: true },
    { id: "pfaehle", questions: ["hoeher"], most: 1 },
    { id: "zaun", questions: ["ordnen", "luecke", "zaunpruefen"], most: 1, shuffle: true },
    { id: "mass", questions: ["messen"], most: 1 },
  ],
  min: 1,
  max: 3,
};
const EASY = 6;

function context(rec, now) {
  const answers = (k) => (rec.skills[k] ? rec.skills[k].right + rec.skills[k].wrong : 0);
  return { answers, sure: (k) => !!rec.skills[k]?.wasSure || ["sicher", "lange", "gemeistert"].includes(stand(rec, k, now)) };
}

/** What the owl does herself at the end of a position, when the child did not: the bridge always stands. */
function selbst(id, s) {
  if (id === "bruecke" && s.bruecke === null) return [{ type: "bringen", len: [s.bach + 2] }, { type: "bruecke", id: s.id }];
  return [];
}

/**
 * One round on the new site (start()): the questions chosen by the one owl of every place (gamerun.js), each right
 * after its events, and between them what the owl does herself. Returns { steps, end }.
 */
export function plan(rec, state, rnd = Math.random, now = Date.now()) {
  const ctx = context(rec, now);
  const easy = SKILLS.reduce((a, k) => a + ctx.answers(k), 0) < EASY;
  const run = { ...RUN, max: easy ? 1 : RUN.max };
  const memo = new Map();
  const offer = (q, s, chosen, at) => {
    if (easy && q.id !== "laenger") return [];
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
        continue; // planned on the site as the owl would have left it; the child left it otherwise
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
  return { steps, end: [{ type: "fertig" }] };
}
