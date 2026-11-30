// The bead string of the open Tal (#/perlen, the plan "Orte nach Fragenkatalog", 30.11.): a string across the table, a
// bowl of beads in four colours, each colour with its own note, and a hook on the wall for finished chains. A
// simulated world like the picnic: the state, the events that change it, the question catalogue and the plan of a
// round, all in one file. Pure, no screen: perlen.js draws it, tools/check-offen.mjs plays it in Node.
//
// The setup never changes (asked for 30.11.: "easy setup, like the picnic"): string, bowl, hook. Only the beads on
// the string change, and what the owl claps and stamps. A round:
//   1. The owl threads a pattern (two colours taking turns; once that is sicher also AAB, ABB, ABC). Up to two
//      questions on it, then the chain goes on the hook.
//   2. The owl claps and stamps a rhythm; one question on it.
//   3. Rand: a growing chain (1 red, 1 blue, 2 red, 1 blue, …): "Wie viele rote Perlen kommen jetzt?"
// The five perspectives (docs/FRAGENKATALOG.md), for the pattern and for the rhythm:
//   👁️ "Welche Perle kommt als Nächstes?" / "Was kommt jetzt: klatschen oder stampfen?"
//   ✋ "Fädel noch drei Perlen auf!" / "Mach es nach!"
//   🔍 one is covered: "Welche Perle kommt danach?" / "Was kommt danach?"
//   ✅ "Die Eule hat eine Perle falsch aufgefädelt. Welche?" / "Die Eule sagt: Jetzt kommt stampfen. Stimmt das?"
//   🔑 "Eine Perle ist herausgefallen. Welche fehlt?" / Rand: the chain on the string clapped and stamped
// What the child does not do, the owl does: she always finishes the chain and hangs it up.
//
// State:
//   art      "muster2" or "muster3": the kind of the chain's pattern (its skill)
//   einheit  the colours that repeat, e.g. ["rot", "blau"]
//   wachs    null, or { a, b }: a growing chain instead (a once, b, a twice, b, …)
//   kette    the colours on the string, left to right
//   zu       the index of a covered bead, or null     loch   the index of a bead that fell out, or null
//   falsch   the index of the bead the owl threaded wrong (its colour is in kette), or null
//   takt     null, or { einheit, schlaege }: the rhythm ("klatsch", "stampf") and the beats played so far
//   haken    how many chains hang on the hook
// Events:
//   { type: "start", art, einheit }     a new chain (the string empty)      { type: "faedeln", farben }   beads on
//   { type: "zudecken" } / { type: "aufdecken" }   the next bead on, covered / uncovered
//   { type: "vertauschen", at, farbe }  the owl threads one wrong            { type: "richten" }   she puts it right
//   { type: "fallen", at } / { type: "einsetzen" }  a bead falls out / goes back
//   { type: "aufhaengen" }              the chain onto the hook
//   { type: "wachsen", a, b }           a growing chain begins (the string empty)
//   { type: "takt", einheit } / { type: "spielen", n }   a new rhythm / the owl plays n beats of it

import { often, asks } from "./skills.js";
import * as GameRun from "./gamerun.js";

/** The skills of the bead string, in the order the parents' page shows them (Rand last). */
export const SKILLS = ["muster2", "muster3", "rhythmus", "uebertragen", "wachsend"];
export const FARBEN = ["rot", "blau", "gelb", "gruen"];
export const PLATZ = 14; // beads on the string at most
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

export const empty = () => ({ art: "muster2", einheit: ["rot", "blau"], wachs: null, kette: [], zu: null, loch: null, falsch: null, takt: null, haken: 0 });

/** The colour at place i of the chain's rule. */
export function soll(s, i) {
  if (!s.wachs) return s.einheit[i % s.einheit.length];
  for (let k = 1; ; k++) {
    if (i < k) return s.wachs.a;
    if (i === k) return s.wachs.b;
    i -= k + 1;
  }
}
/** The beat at place i of the rhythm. */
export const schlag = (t, i) => t.einheit[i % t.einheit.length];
const ruhig = (s) => s.zu === null && s.loch === null && s.falsch === null;

const RULES = {
  start: (s, e) => (["muster2", "muster3"].includes(e.art) && e.einheit?.length >= 2 && e.einheit.length <= 3 && e.einheit.every((f) => FARBEN.includes(f)) && new Set(e.einheit).size >= 2 ? { ...empty(), haken: s.haken, art: e.art, einheit: [...e.einheit] } : null),
  wachsen: (s, e) => (FARBEN.includes(e.a) && FARBEN.includes(e.b) && e.a !== e.b ? { ...empty(), haken: s.haken, art: "wachsend", wachs: { a: e.a, b: e.b } } : null),
  faedeln: (s, e) => (ruhig(s) && e.farben?.length && s.kette.length + e.farben.length <= PLATZ && e.farben.every((f, i) => f === soll(s, s.kette.length + i)) ? { ...s, kette: [...s.kette, ...e.farben] } : null),
  zudecken: (s) => (ruhig(s) && s.kette.length < PLATZ ? { ...s, kette: [...s.kette, soll(s, s.kette.length)], zu: s.kette.length } : null),
  aufdecken: (s) => (s.zu !== null ? { ...s, zu: null } : null),
  vertauschen: (s, e) => (ruhig(s) && e.at >= 0 && e.at < s.kette.length && FARBEN.includes(e.farbe) && e.farbe !== soll(s, e.at) ? { ...s, kette: s.kette.map((f, i) => (i === e.at ? e.farbe : f)), falsch: e.at } : null),
  richten: (s) => (s.falsch !== null ? { ...s, kette: s.kette.map((f, i) => (i === s.falsch ? soll(s, i) : f)), falsch: null } : null),
  fallen: (s, e) => (ruhig(s) && e.at > 0 && e.at < s.kette.length - 1 ? { ...s, loch: e.at } : null),
  einsetzen: (s) => (s.loch !== null ? { ...s, loch: null } : null),
  aufhaengen: (s) => (ruhig(s) && s.kette.length ? { ...s, kette: [], haken: s.haken + 1 } : null),
  takt: (s, e) => (e.einheit?.length >= 2 && e.einheit.every((x) => ["klatsch", "stampf"].includes(x)) && new Set(e.einheit).size === 2 ? { ...s, takt: { einheit: [...e.einheit], schlaege: [] } } : null),
  spielen: (s, e) => (s.takt && e.n >= 1 && s.takt.schlaege.length + e.n <= 10 ? { ...s, takt: { ...s.takt, schlaege: [...s.takt.schlaege, ...Array.from({ length: e.n }, (_, i) => schlag(s.takt, s.takt.schlaege.length + i))] } } : null),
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

function context(rec, now) {
  const answers = (k) => (rec.skills[k] ? rec.skills[k].right + rec.skills[k].wrong : 0);
  return { answers };
}

/** A new chain: two colours taking turns, or, when "muster3" is asked and needed more, AAB, ABB or ABC. */
export function start(rec, rnd = Math.random, now = Date.now()) {
  const drei = asks(rec, "muster3", now) && often(rec, "muster3", now) + rnd() * 0.3 > often(rec, "muster2", now) + rnd() * 0.3;
  const [a, b, c] = shuffled(rnd, FARBEN);
  const einheit = drei ? pick(rnd, [[a, a, b], [a, b, b], [a, b, c]]) : [a, b];
  return { type: "start", art: drei ? "muster3" : "muster2", einheit };
}
/** The first beads the owl threads: the pattern twice. */
export const anfang = (s) => ({ type: "faedeln", farben: Array.from({ length: s.einheit.length * 2 }, (_, i) => soll(s, i)) });

const TAKTE = [["klatsch", "stampf"], ["stampf", "klatsch"], ["klatsch", "klatsch", "stampf"], ["klatsch", "stampf", "stampf"]];
/** A rhythm of its own for each question, played twice. */
const takt = (rnd) => pick(rnd, TAKTE);
const vorspiel = (einheit) => [{ type: "takt", einheit }, { type: "spielen", n: einheit.length * 2 }];

// ---- The question catalogue -------------------------------------------------------------------------------
//   params (s, rnd, ctx) => p, or null; events: what happens right before it is asked; answer: read from the world
//   after the events; after: what happens with the answer; form: perle (a bead from the bowl), perlen (several, in
//   order), kette (a bead on the string), schlag (clap or stamp), schlaege (several), janein, zahl
const chain = (s) => !s.wachs && s.kette.length >= s.einheit.length * 2;
export const QUESTIONS = [
  // 👁️ "Welche Perle kommt als Nächstes?"
  {
    id: "weiter",
    skillOf: (s) => s.art,
    params: (s) => (chain(s) && ruhig(s) && s.kette.length < PLATZ ? {} : null),
    events: () => [],
    answer: (s) => soll(s, s.kette.length),
    after: (s, p, answer) => [{ type: "faedeln", farben: [answer] }],
    form: "perle",
  },
  // ✋ "Fädel noch drei Perlen auf!" Three from the bowl, in order.
  {
    id: "faedeln",
    skillOf: (s) => s.art,
    params: (s, rnd, ctx) => (chain(s) && ruhig(s) && s.kette.length + 3 <= PLATZ && ctx.answers(s.art) >= 3 ? {} : null),
    events: () => [],
    answer: (s) => [0, 1, 2].map((i) => soll(s, s.kette.length + i)),
    after: (s, p, answer) => [{ type: "faedeln", farben: answer }],
    form: "perlen",
  },
  // 🔍 "Eine Perle ist zugedeckt. Welche kommt danach?" The next one is threaded under a little cloth.
  {
    id: "danach",
    skillOf: (s) => s.art,
    params: (s, rnd, ctx) => (chain(s) && ruhig(s) && s.kette.length + 2 <= PLATZ && ctx.answers(s.art) >= 4 ? {} : null),
    events: () => [{ type: "zudecken" }],
    answer: (s) => soll(s, s.kette.length),
    after: (s, p, answer) => [{ type: "aufdecken" }, { type: "faedeln", farben: [answer] }],
    form: "perle",
  },
  // ✅ "Die Eule hat eine Perle falsch aufgefädelt. Welche?" One bead after the first round of the pattern; the child
  // taps it on the string, the owl puts it right.
  {
    id: "fehler",
    skillOf: (s) => s.art,
    params: (s, rnd, ctx) => {
      if (!chain(s) || !ruhig(s) || ctx.answers(s.art) < 6) return null;
      const at = between(rnd, s.einheit.length, s.kette.length - 1);
      return { at, farbe: pick(rnd, [...new Set(s.einheit)].filter((f) => f !== soll(s, at))) };
    },
    events: (s, p) => [{ type: "vertauschen", at: p.at, farbe: p.farbe }],
    answer: (s) => s.falsch,
    after: () => [{ type: "richten" }],
    form: "kette",
  },
  // 🔑 "Eine Perle ist herausgefallen. Welche fehlt?" A gap in the middle; the child finds it from both sides.
  {
    id: "loch",
    skillOf: (s) => s.art,
    params: (s, rnd, ctx) => (chain(s) && ruhig(s) && ctx.answers(s.art) >= 4 ? { at: between(rnd, 1, s.kette.length - 2) } : null),
    events: (s, p) => [{ type: "fallen", at: p.at }],
    answer: (s) => soll(s, s.loch),
    after: () => [{ type: "einsetzen" }],
    form: "perle",
  },
  // 👁️ "Was kommt jetzt: klatschen oder stampfen?" The owl claps and stamps a rhythm twice.
  {
    id: "jetzt",
    skill: "rhythmus",
    params: (s, rnd) => ({ einheit: takt(rnd) }),
    events: (s, p) => vorspiel(p.einheit),
    answer: (s) => schlag(s.takt, s.takt.schlaege.length),
    after: () => [{ type: "spielen", n: 1 }],
    form: "schlag",
  },
  // ✋ "Mach es nach!" The child claps and stamps the rhythm once.
  {
    id: "nach",
    skill: "rhythmus",
    params: (s, rnd, ctx) => (ctx.answers("rhythmus") >= 3 ? { einheit: takt(rnd) } : null),
    events: (s, p) => vorspiel(p.einheit),
    answer: (s) => s.takt.einheit,
    after: () => [],
    form: "schlaege",
  },
  // 🔍 "Ein Bild ist zugedeckt. Was kommt danach?" The next beat is shown covered.
  {
    id: "taktDanach",
    skill: "rhythmus",
    params: (s, rnd, ctx) => (ctx.answers("rhythmus") >= 4 ? { einheit: takt(rnd) } : null),
    events: (s, p) => vorspiel(p.einheit),
    answer: (s) => schlag(s.takt, s.takt.schlaege.length + 1),
    after: () => [{ type: "spielen", n: 2 }],
    form: "schlag",
  },
  // ✅ "Die Eule sagt: Jetzt kommt stampfen. Stimmt das?"
  {
    id: "taktStimmt",
    skill: "rhythmus",
    params: (s, rnd, ctx) => (ctx.answers("rhythmus") >= 6 ? { einheit: takt(rnd), sagt: pick(rnd, ["klatsch", "stampf"]) } : null),
    events: (s, p) => vorspiel(p.einheit),
    answer: (s, p) => (schlag(s.takt, s.takt.schlaege.length) === p.sagt ? "ja" : "nein"),
    after: () => [{ type: "spielen", n: 1 }],
    form: "janein",
  },
  // 🔑 Rand: the chain on the string clapped and stamped: "Rot heißt klatschen, blau heißt stampfen." Only for a chain
  // of two colours (AB, AAB, ABB). The child claps and stamps the first four beads.
  {
    id: "uebertragen",
    skill: "uebertragen",
    params: (s) => (!s.wachs && new Set(s.einheit).size === 2 && s.kette.length >= 4 && ruhig(s) ? { a: s.einheit[0], b: s.einheit.find((f) => f !== s.einheit[0]) } : null),
    events: (s, p) => [{ type: "takt", einheit: ["klatsch", "stampf"] }],
    answer: (s) => s.kette.slice(0, 4).map((f) => (f === s.einheit[0] ? "klatsch" : "stampf")),
    after: () => [],
    form: "schlaege",
  },
  // Rand: "Wie viele rote Perlen kommen jetzt?" A growing chain, two or three groups long.
  {
    id: "wachsend",
    skill: "wachsend",
    params: (s, rnd) => {
      const [a, b] = shuffled(rnd, FARBEN);
      const n = between(rnd, 2, 3);
      return { a, b, n, zahlen: [n, n + 1, n + 2] };
    },
    events: (s, p) => [{ type: "wachsen", a: p.a, b: p.b }, { type: "faedeln", farben: Array.from({ length: (p.n * (p.n + 3)) / 2 }, (_, i) => soll({ wachs: { a: p.a, b: p.b } }, i)) }],
    answer: (s, p) => p.n + 1,
    after: (s, p) => [{ type: "faedeln", farben: [...Array(p.n + 1).fill(p.a), p.b] }],
    form: "zahl",
  },
];
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

/** The run of one round: the chain, the rhythm, the growing chain. */
export const RUN = {
  positions: [
    { id: "kette", questions: ["weiter", "faedeln", "danach", "fehler", "loch", "uebertragen"], most: 2, shuffle: true },
    { id: "singen", questions: ["jetzt", "nach", "taktDanach", "taktStimmt"], most: 1, shuffle: true },
    { id: "wachsen", questions: ["wachsend"], most: 1 },
  ],
  min: 1,
  max: 3,
  cut: "first",
};
const EASY = 6;
const CHANCE = { weiter: 0.7, faedeln: 0.5, danach: 0.5, fehler: 0.5, loch: 0.5, jetzt: 0.6, nach: 0.5, taktDanach: 0.5, taktStimmt: 0.5, uebertragen: 0.5, wachsend: 1 };

/** What the owl does herself at the end of a position: she finishes the chain and hangs it up. */
function selbst(id, s) {
  if (id === "kette" && s.kette.length) {
    const rest = Math.min(PLATZ - s.kette.length, s.einheit.length);
    return [...(rest > 0 ? [{ type: "faedeln", farben: Array.from({ length: rest }, (_, i) => soll(s, s.kette.length + i)) }] : []), { type: "aufhaengen" }];
  }
  if (id === "wachsen" && s.wachs) return [{ type: "aufhaengen" }];
  return [];
}

/**
 * One round at the string as it is after start() and anfang(): the questions chosen by the one owl of every place
 * (gamerun.js), each right after its events, and between them what the owl does herself. Returns { steps, end }.
 */
export function plan(rec, state, rnd = Math.random, now = Date.now()) {
  const ctx = context(rec, now);
  const easy = SKILLS.reduce((a, k) => a + ctx.answers(k), 0) < EASY;
  const run = { ...RUN, max: easy ? 1 : RUN.max };
  const memo = new Map();
  const skillOf = (q, s) => q.skill ?? q.skillOf(s);
  const offer = (q, s, chosen, at) => {
    if (easy && q.id !== "weiter") return [];
    const k = `${q.id}@${at}:${JSON.stringify(s)}`;
    if (!memo.has(k)) memo.set(k, q.params(s, rnd, ctx));
    const p = memo.get(k);
    return p ? [{ skill: skillOf(q, s), p, chance: CHANCE[q.id] }] : [];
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
        continue;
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
  return { steps, end: [] };
}
