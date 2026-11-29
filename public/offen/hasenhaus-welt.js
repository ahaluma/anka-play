// The hare's house of the open Tal (#/hasenhaus): time. A simulated world like the other places: the state, the
// events that change it, the question catalogue and the plan of a round, in one file. Pure, no screen:
// hasenhaus.js draws it, tools/check-offen.mjs plays it in Node.
//
// One round is one day at the hare's house. Above the house the sky, below it the week: seven days in a row,
// Monday first, each with the weather it had. A round:
//   1. A new day (announced: "Ein neuer Tag. Heute ist Dienstag."). The day gets its weather in the week row.
//   2. "Tipp auf die Sonne! Dann geht sie auf." (each new day): the child taps, the sun rises, the hare has
//      breakfast. Free, nothing to get wrong.
//   3. The sun wanders on three times: to noon (the hare plays), to the evening (the hare has a bath), into the
//      night (the hare sleeps). Before a step: "Was macht der Hase als Nächstes?" After a step (announced: "Jetzt
//      wandert die Sonne weiter."): "Ist es jetzt Morgen, Mittag, Abend oder Nacht?"
//      Later the clock on the house: after a step "Schau auf die Uhr! Wie spät ist es?"; before a step "Um 6 Uhr
//      badet der Hase. Welche Uhr zeigt 6 Uhr?" Full hours only.
//   4. At night, the week: "Heute ist Mittwoch. Tipp auf gestern!" ("… auf morgen!"), "Wie war das Wetter
//      gestern?" (the week row shows it), "Tipp auf den Freitag!"
// Every question comes right after the event that makes its state; the answer is read from the world.
//
// State:
//   tag      today, 0 (Montag) to 6 (Sonntag), or -1 before the first day
//   zeit     0 Morgen, 1 Mittag, 2 Abend, 3 Nacht, or null before sunrise
//   wetter   the weather of each day of this week so far: [sonne | wolke | regen | null] × 7
//   stunde   the full hour on the clock, 1 to 12, fitting the time of day (STUNDEN), or null before sunrise
// Events:
//   { type: "tag", wetter }   a new day with its weather; after Sunday a new week begins (the row is empty again)
//   { type: "auf", stunde }     the sun rises: morning
//   { type: "weiter", stunde }  the sun wanders on: noon, evening, night
// The stunde must fit the new time of day; without one the clock shows the middle hour of it.

import { asks } from "./skills.js";
import * as GameRun from "./gamerun.js";

export const ZEITEN = ["morgen", "mittag", "abend", "nacht"];
/** What the hare does at each time of day. */
export const TUN = { morgen: "fruehstueck", mittag: "spielen", abend: "baden", nacht: "schlafen" };
/** The full hours that fit each time of day, on a clock with 1 to 12. */
export const STUNDEN = { morgen: [6, 7, 8], mittag: [11, 12, 1], abend: [5, 6, 7], nacht: [8, 9, 10] };
export const WETTER = ["sonne", "wolke", "regen"];
export const TAGE = ["montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag", "sonntag"];
/** The skills of the hare's house, in the order the parents' page shows them. */
export const SKILLS = ["tageszeit", "ablauf", "uhr", "gestern", "woche"];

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

export const empty = () => ({ tag: -1, zeit: null, wetter: Array(7).fill(null), stunde: null });

/** The hour the clock shows at time of day z: the event's, when it fits, else the middle one. */
const uhrFuer = (z, e) => {
  const list = STUNDEN[ZEITEN[z]];
  return list.includes(e.stunde) ? e.stunde : list[1];
};
/** A full hour that fits time of day z. */
export const stunde = (z, rnd = Math.random) => pick(rnd, STUNDEN[ZEITEN[z]]);

const RULES = {
  tag: (s, e) => {
    if (!WETTER.includes(e.wetter) || (s.zeit !== null && s.zeit !== 3)) return null;
    const tag = (s.tag + 1) % 7;
    const wetter = tag === 0 ? Array(7).fill(null) : [...s.wetter];
    wetter[tag] = e.wetter;
    return { tag, zeit: null, wetter, stunde: s.stunde ?? null };
  },
  auf: (s, e) => (s.tag >= 0 && s.zeit === null ? { ...s, zeit: 0, stunde: uhrFuer(0, e) } : null),
  weiter: (s, e) => (s.zeit !== null && s.zeit < 3 ? { ...s, zeit: s.zeit + 1, stunde: uhrFuer(s.zeit + 1, e) } : null),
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

/** What the hare is doing now, or null before sunrise. */
export const tut = (s) => (s.zeit === null ? null : TUN[ZEITEN[s.zeit]]);

// ---- The question catalogue --------------------------------------------------------------------------------
//   id       unique name
//   skill    the skill it counts for
//   params   (s, rnd, rec) => p, or null when it does not fit the world now
//   events   (s, p) => what happens right before it is asked
//   answer   (s, p) => the right answer, read from the world after the events
//   after    (s, p, answer) => what happens after it
//   form     zeit: cards of the four skies | tun: cards of what the hare does | tag: tap a day in the week row |
//            wetter: cards of the weather | zahl: cards of three hours | uhren: cards of three clocks |
//            stimmt: "Die Eule sagt: … Stimmt das?" ja or nein
export const QUESTIONS = [
  // "Ist es jetzt Morgen, Mittag, Abend oder Nacht?" right after the sun wandered on.
  {
    id: "jetzt",
    skill: "tageszeit",
    params: (s, rnd) => (s.zeit !== null && s.zeit < 3 ? { stunde: stunde(s.zeit + 1, rnd) } : null),
    events: (s, p) => [{ type: "weiter", stunde: p.stunde }],
    answer: (s) => ZEITEN[s.zeit],
    after: () => [],
    form: "zeit",
  },
  // "Die Eule sagt: Jetzt ist Abend. Stimmt das?" right after the sun wandered on; half the time she is right.
  {
    id: "jetztSagt",
    skill: "tageszeit",
    params: (s, rnd, rec) => {
      if (s.zeit === null || s.zeit >= 3 || answers(rec, "tageszeit") < 6) return null;
      const z = ZEITEN[s.zeit + 1];
      return { stunde: stunde(s.zeit + 1, rnd), sagt: rnd() < 0.5 ? z : pick(rnd, ZEITEN.filter((x) => x !== z)) };
    },
    events: (s, p) => [{ type: "weiter", stunde: p.stunde }],
    answer: (s, p) => (ZEITEN[s.zeit] === p.sagt ? "ja" : "nein"),
    after: () => [],
    form: "stimmt",
  },
  // "Was macht der Hase als Nächstes?" before the sun wanders on; then it does.
  {
    id: "danach",
    skill: "ablauf",
    params: (s, rnd) => (s.zeit !== null && s.zeit < 3 ? { stunde: stunde(s.zeit + 1, rnd) } : null),
    events: () => [],
    answer: (s) => TUN[ZEITEN[s.zeit + 1]],
    after: (s, p) => [{ type: "weiter", stunde: p.stunde }],
    form: "tun",
  },
  // "Schau auf die Uhr! Wie spät ist es?" right after the sun wandered on and the clock moved. Three hours to pick.
  {
    id: "uhr",
    skill: "uhr",
    params: (s, rnd) => {
      if (s.zeit === null || s.zeit >= 3) return null;
      const h = stunde(s.zeit + 1, rnd);
      return { stunde: h, wahl: wahl(rnd, h) };
    },
    events: (s, p) => [{ type: "weiter", stunde: p.stunde }],
    answer: (s) => s.stunde,
    after: () => [],
    form: "zahl",
  },
  // "Um 6 Uhr badet der Hase. Welche Uhr zeigt 6 Uhr?" before the sun wanders on; then the clock shows it.
  {
    id: "uhrbild",
    skill: "uhr",
    params: (s, rnd, rec) => {
      if (s.zeit === null || s.zeit >= 3 || answers(rec, "uhr") < 4) return null;
      const h = stunde(s.zeit + 1, rnd);
      return { stunde: h, wahl: wahl(rnd, h) };
    },
    events: () => [],
    answer: (s, p) => p.stunde,
    after: (s, p) => [{ type: "weiter", stunde: p.stunde }],
    form: "uhren",
  },
  // "Heute ist Mittwoch. Tipp auf gestern!" / "… auf morgen!" on the week row, at night.
  {
    id: "gestern",
    skill: "gestern",
    params: (s, rnd) => {
      if (s.zeit !== 3) return null;
      const can = [s.tag >= 1 && "gestern", s.tag <= 5 && "morgen"].filter(Boolean);
      return can.length ? { wann: pick(rnd, can) } : null;
    },
    events: () => [],
    answer: (s, p) => s.tag + (p.wann === "gestern" ? -1 : 1),
    after: () => [],
    form: "tag",
  },
  // "Wie war das Wetter gestern?" The week row shows it; only when yesterday's weather differs from today's.
  {
    id: "wetter",
    skill: "gestern",
    params: (s) => (s.zeit === 3 && s.tag >= 1 && s.wetter[s.tag - 1] !== s.wetter[s.tag] ? {} : null),
    events: () => [],
    answer: (s) => s.wetter[s.tag - 1],
    after: () => [],
    form: "wetter",
  },
  // "Tipp auf den Freitag!" Any day but today.
  {
    id: "wochentag",
    skill: "woche",
    params: (s, rnd) => (s.zeit === 3 ? { tag: pick(rnd, [0, 1, 2, 3, 4, 5, 6].filter((t) => t !== s.tag)) } : null),
    events: () => [],
    answer: (s, p) => p.tag,
    after: () => [],
    form: "tag",
  },
];
/** Three hours to pick from, the right one among them, the others not next to it so the hand looks different. */
function wahl(rnd, h) {
  const far = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((x) => Math.min(Math.abs(x - h), 12 - Math.abs(x - h)) >= 2);
  const others = shuffled(rnd, far).slice(0, 2);
  return shuffled(rnd, [h, ...others]);
}

export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

/** The weather of the next day: often the same as today, so a different yesterday is worth asking about. */
export const wetter = (state, rnd = Math.random) => (state.tag >= 0 && rnd() < 0.3 ? state.wetter[state.tag] : pick(rnd, WETTER));

// The GameRun of the hare's house (plan step 6, 29.11.): the day itself. Three positions for the three steps of
// the sun (to noon, to the evening, into the night), each with at most one question; then the night, with at most
// one question about the week. The one owl of every place (gamerun.js) picks them; a position without a question
// is a plain step where the sun only wanders on.
const SUN = { questions: ["uhrbild", "uhr", "danach", "jetztSagt", "jetzt"], most: 1 };
export const RUN = {
  positions: [
    { id: "mittag", ...SUN },
    { id: "abend", ...SUN },
    { id: "nacht", ...SUN },
    { id: "woche", questions: ["gestern", "wetter", "wochentag"], most: 1 },
  ],
  min: 1,
  max: 4,
  shuffle: true,
};
/** How often a question comes when its skill is due, on top of its skill's chance (as before the GameRun). */
const CHANCE = { uhrbild: 0.5, uhr: 0.5, danach: 0.5 };

/**
 * One day after sunrise (the screen sends "tag" and "auf" first). Returns { steps, end: [] }: each step
 * { id, skill, form, p, events, answer, after }, or a plain step { id: "weiter", plain: true, events } where the
 * sun only wanders on. Very easy at first: one "Ist es jetzt …?" and the day goes on.
 */
export function plan(rec, state, rnd = Math.random, now = Date.now()) {
  const early = answers(rec, "tageszeit") < 4;
  const first = Math.floor(rnd() * 3); // where the one question of a new child comes
  const params = new Map(); // the params of a question at a position, the same in the plan and on the screen
  const ways = new Map();
  /** Per step either `other` (with chance p) or `id`, decided once. */
  const way = (at, id, p, other) => {
    const key = `${id}@${at}`;
    if (!ways.has(key)) ways.set(key, rnd() < p ? other : id);
    return ways.get(key);
  };
  const offer = (q, s, chosen, at) => {
    if (at < 3 && early) return q.id === "jetzt" && at === first ? [{ skill: q.skill, p: get(q, s, at), always: true }].filter((c) => c.p) : [];
    if (at === 3 && early) return [];
    // One way to ask a skill per step, as before: the clock or the clock cards, "Ist es jetzt …?" or the owl's claim.
    if ((q.id === "uhrbild" || q.id === "uhr") && q.id !== way(at, "uhr", answers(rec, "uhr") >= 4 ? 0.5 : 0, "uhrbild")) return [];
    if ((q.id === "jetztSagt" || q.id === "jetzt") && q.id !== way(at, "jetzt", answers(rec, "tageszeit") >= 6 ? 0.3 : 0, "jetztSagt")) return [];
    if ((q.id === "jetzt" || q.id === "jetztSagt") && chosen.filter((c) => c.q.id === "jetzt" || c.q.id === "jetztSagt").length >= 2) return []; // twice a day at most
    const p = get(q, s, at);
    return p ? [{ skill: q.skill, p, chance: CHANCE[q.id] ?? 1 }] : [];
  };
  const get = (q, s, at) => {
    const key = `${q.id}@${at}`;
    if (!params.has(key)) params.set(key, q.params(s, rnd, rec));
    return params.get(key);
  };
  const world = create(state);
  const chosen = GameRun.plan(RUN, {
    rec,
    rnd,
    now,
    world,
    byId,
    offer,
    events: (q, s, p) => q.events(s, p),
    // After a sun position the sun has wandered on, with or without a question there.
    pass: (at, s) => (at < 3 && s.zeit < at + 1 ? [{ type: "weiter", stunde: stunde(at + 1, rnd) }] : []),
  });
  // The day on the real copy: each position's question, or a plain step of the sun.
  const steps = [];
  const w = create(state);
  for (let at = 0; at < RUN.positions.length; at++) {
    const c = chosen.find((x) => x.at === at);
    const q = c && byId[c.q.id];
    const ok = q && asks(rec, q.skill, now) && q.params(w.state, () => 0.5, rec) !== null;
    if (ok) {
      const events = q.events(w.state, c.p);
      const ahead = w.fork();
      if (events.every((e) => ahead.send(e))) {
        const answer = q.answer(ahead.state, c.p);
        const after = q.after(ahead.state, c.p, answer);
        if (after.every((e) => ahead.send(e))) {
          for (const e of [...events, ...after]) w.send(e);
          steps.push({ id: q.id, skill: q.skill, form: q.form, p: c.p, events, answer, after });
        }
      }
    }
    if (at < 3 && w.state.zeit < at + 1) {
      const e = { type: "weiter", stunde: stunde(at + 1, rnd) };
      w.send(e);
      steps.push({ id: "weiter", plain: true, events: [e] });
    }
  }
  return { steps, end: [] };
}
