// The owl's room of the open Tal (#/zimmer, the plan "Orte nach Fragenkatalog", 30.11.): a window with the sky, a
// day plan on the wall (five pictures: breakfast, playing, lunch, bath, bed), a calendar for the week, a table. A
// simulated world like the picnic: the state, the events that change it, the question catalogue and the plan of a
// round, all in one file. Pure, no screen: zimmer.js draws it, tools/check-offen.mjs plays it in Node.
//
// The setup never changes (asked for 30.11.: "easy setup, like the picnic"). Only the sky in the window, what the owl
// does, the two cards on the table and the day in the calendar change. A round has up to four looks:
//   1. the window: the time of day (tageszeit)        2. the day plan: what comes before and after (vorher)
//   3. two cards on the table: what takes longer (dauer)   4. Rand: the calendar (gestern, woche)
// Each skill comes from all five perspectives (docs/FRAGENKATALOG.md):
//   tageszeit  👁️ "Ist es Morgen, Mittag, Abend oder Nacht?"  ✋ "Mach es Abend im Fenster!"
//              🔍 "Die Sonne wandert weiter. Wie sieht der Himmel gleich aus?"  ✅ "Es ist Abend. Stimmt das?"
//              🔑 "Was macht die Eule jetzt?" (at night she sleeps)
//   vorher     👁️ "Was hat die Eule vorher gemacht?"  ✋ "Leg den Tag der Reihe nach!"  🔍 "Was macht die Eule als
//              Nächstes?"  ✅ "Erst badet die Eule, dann frühstückt sie. Stimmt das?"  🔑 "Im Tagesplan fehlt ein Bild."
//   dauer      👁️ "Was dauert länger?"  ✋ "Leg vom kurzen zum langen!"  🔍 "Die Eule fängt beides zugleich an. Was
//              ist zuerst fertig?"  ✅ "Baden dauert länger als schlafen. Stimmt das?"  🔑 "Die Eule hat nur ganz kurz
//              Zeit. Was kann sie noch machen?"
//   Rand       "Wie war das Wetter gestern?"  "Heute ist Dienstag. Welcher Tag ist morgen?"
//
// State:
//   zeit     the sky in the window: "morgen", "mittag", "abend", "nacht", or null (the curtain is closed)
//   tun      what the owl does now: an index into TAG, or null
//   plan     the day plan on the wall: the pictures shown (indices into TAG), or null in a gap
//   karten   the cards on the table (DINGE), in order
//   heute    the day of the week in the calendar (0 Monday … 6 Sunday)
//   wetter   the weather of each day of this week so far ("sonne", "regen", "wolke"), today included

import * as GameRun from "./gamerun.js";

/** The skills of the owl's room, in the order the parents' page shows them (Rand last). */
export const SKILLS = ["tageszeit", "vorher", "dauer", "gestern", "woche"];
export const ZEITEN = ["morgen", "mittag", "abend", "nacht"];
/** The owl's day, in order: what she does and the figure it shows. */
export const TAG = ["fruehstueck", "spielen", "mittagessen", "baden", "schlafen"];
export const BILD = { fruehstueck: "ei", spielen: "ball", mittagessen: "salat", baden: "wanne", schlafen: "bett" };
/** What the owl does at each time of day. */
export const TUN = { morgen: "fruehstueck", mittag: "mittagessen", abend: "baden", nacht: "schlafen" };
const ZEIT_VON = { fruehstueck: "morgen", spielen: "morgen", mittagessen: "mittag", baden: "abend", schlafen: "nacht" };
/** Things that take a short or a long time, and how long (only the order matters; neighbours differ clearly). */
export const DAUER = { klatschen: 1, keks: 2, baden: 4, schlafen: 8 };
export const WETTER = ["sonne", "regen", "wolke"];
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

export const empty = () => ({ zeit: null, tun: null, plan: [], karten: [], heute: 0, wetter: ["sonne"] });

const RULES = {
  start: (s, e) => (Number.isInteger(e.heute) && e.heute >= 1 && e.heute <= 6 && e.wetter?.length === e.heute + 1 && e.wetter.every((w) => WETTER.includes(w)) ? { ...empty(), heute: e.heute, wetter: [...e.wetter] } : null),
  zeit: (s, e) => (ZEITEN.includes(e.zeit) ? { ...s, zeit: e.zeit } : null),
  vorhang: (s) => (s.zeit !== null ? { ...s, zeit: null } : null),
  // What the owl does brings its time of day into the window: playing is in the morning.
  tun: (s, e) => (Number.isInteger(e.i) && e.i >= 0 && e.i < TAG.length ? { ...s, tun: e.i, zeit: ZEIT_VON[TAG[e.i]], plan: TAG.slice(0, e.i + 1).map((_, k) => k) } : null),
  luecke: (s, e) => (s.plan.length >= 3 && e.at > 0 && e.at < s.plan.length - 1 ? { ...s, plan: s.plan.map((x, k) => (k === e.at ? null : x)) } : null),
  fuellen: (s) => (s.plan.includes(null) ? { ...s, plan: s.plan.map((x, k) => x ?? k) } : null),
  karten: (s, e) => (e.dinge?.length >= 2 && e.dinge.every((d) => DAUER[d]) && new Set(e.dinge).size === e.dinge.length ? { ...s, karten: [...e.dinge] } : null),
  ordnen: (s) => (s.karten.length ? { ...s, karten: [...s.karten].sort((a, b) => DAUER[a] - DAUER[b]) } : null),
  wegraeumen: (s) => (s.karten.length ? { ...s, karten: [] } : null),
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

/** A new round: a day of the week (Tuesday to Sunday, so there is a yesterday) with this week's weather. */
export function start(rnd = Math.random) {
  const heute = between(rnd, 1, 6);
  return { type: "start", heute, wetter: Array.from({ length: heute + 1 }, () => pick(rnd, WETTER)) };
}

const zeitTag = (zeit) => [{ type: "zeit", zeit }, { type: "tun", i: TAG.indexOf(TUN[zeit]) }];
const andere = (rnd, list, not, n) => shuffled(rnd, list.filter((x) => x !== not)).slice(0, n);

// ---- The question catalogue -------------------------------------------------------------------------------
//   params (s, rnd, ctx) => p, or null; events: what happens right before it is asked; answer: read from the world
//   after the events; after: what happens with the answer; form: himmel (sky cards), bild (picture cards),
//   bilder (several, in order), janein, tag (a day of the calendar)
export const QUESTIONS = [
  // ---- the window: tageszeit
  {
    id: "zeit",
    skill: "tageszeit",
    params: (s, rnd) => ({ zeit: pick(rnd, ZEITEN) }),
    events: (s, p) => zeitTag(p.zeit),
    answer: (s) => s.zeit,
    after: () => [],
    form: "himmel",
  },
  {
    id: "machZeit",
    skill: "tageszeit",
    params: (s, rnd, ctx) => (ctx.answers("tageszeit") >= 3 ? { zeit: pick(rnd, ZEITEN) } : null),
    events: (s) => (s.zeit ? [{ type: "vorhang" }] : []),
    answer: (s, p) => p.zeit,
    after: (s, p) => zeitTag(p.zeit),
    form: "himmel",
  },
  {
    id: "zeitDanach",
    skill: "tageszeit",
    params: (s, rnd, ctx) => (ctx.answers("tageszeit") >= 4 ? { zeit: pick(rnd, ZEITEN.slice(0, 3)) } : null),
    events: (s, p) => zeitTag(p.zeit),
    answer: (s) => ZEITEN[ZEITEN.indexOf(s.zeit) + 1],
    after: (s, p, answer) => zeitTag(answer),
    form: "himmel",
  },
  {
    id: "zeitStimmt",
    skill: "tageszeit",
    params: (s, rnd, ctx) => {
      if (ctx.answers("tageszeit") < 6) return null;
      const zeit = pick(rnd, ZEITEN);
      return { zeit, sagt: rnd() < 0.5 ? zeit : pick(rnd, ZEITEN.filter((z) => z !== zeit)) };
    },
    events: (s, p) => zeitTag(p.zeit),
    answer: (s, p) => (s.zeit === p.sagt ? "ja" : "nein"),
    after: () => [],
    form: "janein",
  },
  // 🔑 The sky is there, the owl waits: "Was macht die Eule jetzt?" Four pictures, one for each time of day.
  {
    id: "zeitTun",
    skill: "tageszeit",
    params: (s, rnd, ctx) => (ctx.answers("tageszeit") >= 4 ? { zeit: pick(rnd, ZEITEN), wahl: shuffled(rnd, ZEITEN.map((z) => TUN[z])) } : null),
    events: (s, p) => [{ type: "zeit", zeit: p.zeit }],
    answer: (s) => TUN[s.zeit],
    after: (s, p, answer) => [{ type: "tun", i: TAG.indexOf(answer) }],
    form: "bild",
  },
  // ---- the day plan: vorher (the order of the day)
  {
    id: "vorher",
    skill: "vorher",
    params: (s, rnd) => {
      const i = between(rnd, 1, TAG.length - 1);
      return { i, wahl: shuffled(rnd, [TAG[i - 1], ...andere(rnd, TAG, TAG[i - 1], 3).filter((x) => x !== TAG[i]).slice(0, 2)]) };
    },
    events: (s, p) => [{ type: "tun", i: p.i }],
    answer: (s) => TAG[s.tun - 1],
    after: () => [],
    form: "bild",
  },
  {
    id: "naechstes",
    skill: "vorher",
    params: (s, rnd, ctx) => {
      if (ctx.answers("vorher") < 3) return null;
      const i = between(rnd, 0, TAG.length - 2);
      return { i, wahl: shuffled(rnd, [TAG[i + 1], ...andere(rnd, TAG, TAG[i + 1], 3).filter((x) => x !== TAG[i]).slice(0, 2)]) };
    },
    events: (s, p) => [{ type: "tun", i: p.i }],
    answer: (s) => TAG[s.tun + 1],
    after: (s) => [{ type: "tun", i: s.tun + 1 }],
    form: "bild",
  },
  {
    id: "tagOrdnen",
    skill: "vorher",
    params: (s, rnd, ctx) => {
      if (ctx.answers("vorher") < 3) return null;
      const drei = [0, 2, 4].map((k) => TAG[k]);
      return { wahl: shuffled(rnd, drei) };
    },
    events: () => [],
    answer: () => ["fruehstueck", "mittagessen", "schlafen"],
    after: () => [{ type: "tun", i: 4 }],
    form: "bilder",
  },
  {
    id: "tagStimmt",
    skill: "vorher",
    params: (s, rnd, ctx) => {
      if (ctx.answers("vorher") < 6) return null;
      const [a, b] = shuffled(rnd, [0, 1, 2, 3, 4]).slice(0, 2).sort((x, y) => x - y);
      return rnd() < 0.5 ? { erst: TAG[a], dann: TAG[b] } : { erst: TAG[b], dann: TAG[a] };
    },
    events: () => [],
    answer: (s, p) => (TAG.indexOf(p.erst) < TAG.indexOf(p.dann) ? "ja" : "nein"),
    after: () => [],
    form: "janein",
  },
  {
    id: "tagLuecke",
    skill: "vorher",
    params: (s, rnd, ctx) => {
      if (ctx.answers("vorher") < 4) return null;
      const at = between(rnd, 1, 3);
      return { at, wahl: shuffled(rnd, [TAG[at], ...andere(rnd, TAG, TAG[at], 2)]) };
    },
    events: (s, p) => [{ type: "tun", i: 4 }, { type: "luecke", at: p.at }],
    answer: (s) => TAG[s.plan.indexOf(null)],
    after: () => [{ type: "fuellen" }],
    form: "bild",
  },
  // ---- two cards on the table: dauer
  {
    id: "dauer",
    skill: "dauer",
    params: (s, rnd) => ({ dinge: shuffled(rnd, pick(rnd, [["klatschen", "baden"], ["klatschen", "schlafen"], ["keks", "schlafen"], ["baden", "schlafen"]])) }),
    events: (s, p) => [{ type: "karten", dinge: p.dinge }],
    answer: (s) => s.karten.reduce((a, b) => (DAUER[b] > DAUER[a] ? b : a)),
    after: () => [{ type: "wegraeumen" }],
    form: "karte",
  },
  {
    id: "dauerOrdnen",
    skill: "dauer",
    params: (s, rnd, ctx) => (ctx.answers("dauer") >= 3 ? { dinge: shuffled(rnd, ["klatschen", pick(rnd, ["keks", "baden"]), "schlafen"]) } : null),
    events: (s, p) => [{ type: "karten", dinge: p.dinge }],
    answer: (s) => [...s.karten].sort((a, b) => DAUER[a] - DAUER[b]),
    after: () => [{ type: "ordnen" }, { type: "wegraeumen" }],
    form: "karten",
  },
  {
    id: "zuerst",
    skill: "dauer",
    params: (s, rnd, ctx) => (ctx.answers("dauer") >= 4 ? { dinge: shuffled(rnd, pick(rnd, [["klatschen", "baden"], ["keks", "schlafen"], ["klatschen", "schlafen"]])) } : null),
    events: (s, p) => [{ type: "karten", dinge: p.dinge }],
    answer: (s) => s.karten.reduce((a, b) => (DAUER[b] < DAUER[a] ? b : a)),
    after: () => [{ type: "wegraeumen" }],
    form: "karte",
  },
  {
    id: "dauerStimmt",
    skill: "dauer",
    params: (s, rnd, ctx) => {
      if (ctx.answers("dauer") < 6) return null;
      const [a, b] = shuffled(rnd, pick(rnd, [["klatschen", "baden"], ["keks", "schlafen"], ["baden", "schlafen"], ["klatschen", "schlafen"]]));
      return { a, b };
    },
    events: (s, p) => [{ type: "karten", dinge: [p.a, p.b] }],
    answer: (s, p) => (DAUER[p.a] > DAUER[p.b] ? "ja" : "nein"),
    after: () => [{ type: "wegraeumen" }],
    form: "janein",
  },
  {
    id: "kurz",
    skill: "dauer",
    params: (s, rnd, ctx) => (ctx.answers("dauer") >= 4 ? { dinge: shuffled(rnd, [pick(rnd, ["klatschen", "keks"]), "schlafen"]) } : null),
    events: (s, p) => [{ type: "karten", dinge: p.dinge }],
    answer: (s) => s.karten.find((d) => d !== "schlafen"),
    after: () => [{ type: "wegraeumen" }],
    form: "karte",
  },
  // ---- Rand: the calendar
  {
    id: "gestern",
    skill: "gestern",
    params: () => ({}),
    events: () => [],
    answer: (s) => s.wetter[s.heute - 1],
    after: () => [],
    form: "wetter",
  },
  {
    id: "woche",
    skill: "woche",
    params: (s) => (s.heute < 6 ? {} : null),
    events: () => [],
    answer: (s) => s.heute + 1,
    after: () => [],
    form: "tag",
  },
];
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

/** The run of one round: the window, the day plan, the table, the calendar. */
export const RUN = {
  positions: [
    { id: "fenster", questions: ["zeit", "machZeit", "zeitDanach", "zeitStimmt", "zeitTun"], most: 1, shuffle: true },
    { id: "tag", questions: ["vorher", "naechstes", "tagOrdnen", "tagStimmt", "tagLuecke"], most: 1, shuffle: true },
    { id: "tisch", questions: ["dauer", "dauerOrdnen", "zuerst", "dauerStimmt", "kurz"], most: 1, shuffle: true },
    { id: "kalender", questions: ["gestern", "woche"], most: 1, shuffle: true },
  ],
  min: 1,
  max: 3,
};
const EASY = 6;
const FIRST = { tageszeit: "zeit", vorher: "vorher", dauer: "dauer" };

function context(rec, now) {
  const answers = (k) => (rec.skills[k] ? rec.skills[k].right + rec.skills[k].wrong : 0);
  return { answers };
}

/** What the owl does herself at the end of a position: the sky is always open, the table always clear. */
function selbst(id, s) {
  if (id === "fenster" && s.zeit === null) return zeitTag("morgen");
  return [];
}

/**
 * One round in the room as it is after start(): the questions chosen by the one owl of every place (gamerun.js),
 * each right after its events, and between them what the owl does herself. Returns { steps, end }.
 */
export function plan(rec, state, rnd = Math.random, now = Date.now()) {
  const ctx = context(rec, now);
  const easy = ["tageszeit", "vorher", "dauer"].reduce((a, k) => a + ctx.answers(k), 0) < EASY;
  const run = { ...RUN, max: easy ? 1 : RUN.max };
  const memo = new Map();
  const offer = (q, s, chosen, at) => {
    if (easy && FIRST[q.skill] !== q.id) return [];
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

