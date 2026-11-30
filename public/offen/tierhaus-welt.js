// The animal house of the open Tal (#/tierhaus, the plan "Orte nach Fragenkatalog", 30.11.): a little house on
// stilts and a tree. Animals come one after the other and look for a place. A simulated world like the picnic: the
// state, the events that change it, the question catalogue and the plan of a round, all in one file. Pure, no
// screen: tierhaus.js draws it, tools/check-offen.mjs plays it in Node.
//
// The setup never changes (asked for 30.11.: "easy setup, like the picnic"): the house, the tree, five places round
// the house. Only the animals change. A round:
//   1. Three animals come, one after the other (four once "vor, hinter, zwischen" are open). "Setz den Hasen auf das
//      Dach!" The child taps the place; or the owl seats it herself.
//   2. When they all sit: "Wer sitzt unter dem Haus?" or "Der Igel sitzt neben dem Haus. Stimmt das?"
// At the end the animals go to sleep in the house.
// The five perspectives (docs/FRAGENKATALOG.md): ✋ seat the animal, 👁️ who sits there, ✅ the owl says where one
// sits, 🔑 the word used for a reason: "Gleich regnet es. Wo bleibt der Frosch trocken?" (on the roof or under the
// house) and, Rand, "Die Katze will sich verstecken. Wo sieht man sie nicht?" (in front of or behind the house).
// 🔍 "Der Hase und die Maus tauschen gleich die Plätze. Sitzt der Hase dann unter dem Haus?" (said before they swap).
//
// The places: auf (on the roof), unter (under the house, between the stilts), neben (right of the house), vor (in
// front of the door), hinter (behind the house, only the head shows above it), zwischen (between the house and the
// tree, on the left). "neben" and "zwischen" are both beside the house; in one round only one of them is there, so
// every place has exactly one word (docs/ORTE.md, rule 3). One animal per place.
//
// State:
//   ohne     the place not there this round ("neben" or "zwischen")
//   reihe    the animals of this round, in the order they come
//   plaetze  where the owl seats them, in that order (what the child did not do)
//   tiere    [{ art, platz }] the animals sitting
//   wartet   the animal that came and waits to be seated, or null
//   regen    true while it rains
// Events:
//   { type: "start", arten, plaetze, ohne }  a new round      { type: "kommen" }   the next animal comes
//   { type: "setzen", platz }                 the waiting animal to a free place
//   { type: "tauschen", a, b }                two animals swap their places
//   { type: "regen" } / { type: "sonne" }      a rain cloud comes / goes
//   { type: "schlafen" }                      all go into the house

import { often, asks } from "./skills.js";
import * as GameRun from "./gamerun.js";

/** The skills of the animal house, in the order the parents' page shows them (Rand last). */
export const SKILLS = ["lage1", "lage2"];
export const LAGE1 = ["auf", "unter", "neben"];
export const LAGE2 = ["vor", "hinter", "zwischen"];
export const PLAETZE = [...LAGE1, ...LAGE2];
export const TIERE = ["hare", "frog", "maus", "igel", "vogel", "katze"];
export const lageSkill = (platz) => (LAGE1.includes(platz) ? "lage1" : "lage2");
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
export function shuffled(rnd, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const empty = () => ({ ohne: "zwischen", reihe: [], plaetze: [], tiere: [], wartet: null, regen: false });
/** The two places of a 🔑 question, and the right one first: dry under the house, hidden behind it. */
export const GRUND = { trocken: ["unter", "auf"], versteck: ["hinter", "vor"] };
/** The places there this round. */
export const spots = (s) => PLAETZE.filter((p) => p !== s.ohne);
/** Who sits at a place. */
export const auf = (s, platz) => s.tiere.find((t) => t.platz === platz)?.art;
const nextArt = (s) => s.reihe.find((a) => a !== s.wartet && !s.tiere.some((t) => t.art === a));

const RULES = {
  start: (s, e) => {
    const ok = ["neben", "zwischen"].includes(e.ohne) && e.arten?.length >= 2 && e.arten.length <= 4 && new Set(e.arten).size === e.arten.length && e.arten.every((a) => TIERE.includes(a)) && e.plaetze?.length === e.arten.length && new Set(e.plaetze).size === e.plaetze.length && e.plaetze.every((p) => PLAETZE.includes(p) && p !== e.ohne);
    return ok ? { ...empty(), ohne: e.ohne, reihe: [...e.arten], plaetze: [...e.plaetze] } : null;
  },
  kommen: (s) => (!s.wartet && nextArt(s) ? { ...s, wartet: nextArt(s) } : null),
  setzen: (s, e) => (s.wartet && spots(s).includes(e.platz) && !auf(s, e.platz) ? { ...s, tiere: [...s.tiere, { art: s.wartet, platz: e.platz }], wartet: null } : null),
  tauschen: (s, e) => {
    const pa = s.tiere.find((t) => t.art === e.a)?.platz, pb = s.tiere.find((t) => t.art === e.b)?.platz;
    return pa && pb && e.a !== e.b && !s.wartet ? { ...s, tiere: s.tiere.map((t) => (t.art === e.a ? { ...t, platz: pb } : t.art === e.b ? { ...t, platz: pa } : t)) } : null;
  },
  regen: (s) => (!s.regen ? { ...s, regen: true } : null),
  sonne: (s) => (s.regen ? { ...s, regen: false } : null),
  schlafen: () => empty(),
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
  return { answers, lage2: asks(rec, "lage2", now), prefer: (rnd) => (asks(rec, "lage2", now) && often(rec, "lage2", now) + rnd() * 0.3 > often(rec, "lage1", now) + rnd() * 0.3 ? "lage2" : "lage1") };
}

/** A new round: three animals (four once lage2 is open) and where the owl would seat them. */
export function start(rec, rnd = Math.random, now = Date.now()) {
  const lage2 = asks(rec, "lage2", now);
  const ohne = lage2 ? pick(rnd, ["neben", "zwischen"]) : "zwischen";
  const n = lage2 ? 4 : 3;
  const arten = shuffled(rnd, TIERE).slice(0, n);
  return { type: "start", arten, plaetze: shuffled(rnd, PLAETZE.filter((p) => p !== ohne)).slice(0, n), ohne };
}

// ---- The question catalogue -------------------------------------------------------------------------------
//   params (s, rnd, ctx) => p, or null (p carries its skill: the word asked); events: what happens right before it
//   is asked; answer: read from the world after the events; after: what happens with the answer; form: platz (tap a
//   place), tier (tap an animal), janein
export const QUESTIONS = [
  // ✋ "Setz den Hasen auf das Dach!" The next animal comes; the free places glow.
  {
    id: "setz",
    params: (s, rnd, ctx) => {
      const art = nextArt(s);
      if (!art || s.wartet) return null;
      const frei = spots(s).filter((p) => !auf(s, p));
      const skill = ctx.prefer(rnd);
      const words = frei.filter((p) => lageSkill(p) === skill);
      if (!words.length || frei.length < 2) return null;
      return { skill, art, platz: pick(rnd, words) };
    },
    events: () => [{ type: "kommen" }],
    answer: (s, p) => p.platz,
    after: (s, p) => [{ type: "setzen", platz: p.platz }],
    form: "platz",
  },
  // 🔑 "Gleich regnet es. Wo bleibt der Frosch trocken?" The next animal comes, a cloud comes; on the roof and
  // under the house glow (both free). Or, Rand: "Die Katze will sich verstecken. Wo sieht man sie nicht?" in front of
  // and behind the house. Once the child has answered four times.
  {
    id: "grund",
    params: (s, rnd, ctx) => {
      const art = nextArt(s);
      if (!art || s.wartet || ctx.answers("lage1") < 4) return null;
      const skill = ctx.prefer(rnd);
      const art2 = skill === "lage1" ? "trocken" : "versteck";
      if (!GRUND[art2].every((p) => spots(s).includes(p) && !auf(s, p))) return null;
      return { skill, art, grund: art2, platz: GRUND[art2][0], wahl: shuffled(rnd, GRUND[art2]) };
    },
    events: (s, p) => [{ type: "kommen" }, ...(p.grund === "trocken" ? [{ type: "regen" }] : [])],
    answer: (s, p) => p.platz,
    after: (s, p) => [{ type: "setzen", platz: p.platz }, ...(s.regen ? [{ type: "sonne" }] : [])],
    form: "platz",
  },
  // 👁️ "Wer sitzt unter dem Haus?" When at least three sit; the child taps the animal.
  {
    id: "wo",
    params: (s, rnd, ctx) => {
      if (s.tiere.length < 3 || s.wartet) return null;
      const skill = ctx.prefer(rnd);
      const da = s.tiere.filter((t) => lageSkill(t.platz) === skill);
      return da.length ? { skill, platz: pick(rnd, da).platz } : null;
    },
    events: () => [],
    answer: (s, p) => auf(s, p.platz),
    after: () => [],
    form: "tier",
  },
  // 🔍 "Der Hase und die Maus tauschen gleich die Plätze. Sitzt der Hase dann unter dem Haus?" The two lift a
  // little; the place said is the other one's (yes) or another place there (no). Then they swap.
  {
    id: "tausch",
    params: (s, rnd, ctx) => {
      if (s.tiere.length < 3 || s.wartet || ctx.answers("lage1") < 6) return null;
      const skill = ctx.prefer(rnd);
      const [a, b] = shuffled(rnd, s.tiere);
      const others = spots(s).filter((p) => p !== b.platz && p !== a.platz && lageSkill(p) === skill);
      const wahr = lageSkill(b.platz) === skill && (rnd() < 0.5 || !others.length);
      if (!wahr && !others.length) return null;
      return { skill, a: a.art, b: b.art, sagt: wahr ? b.platz : pick(rnd, others) };
    },
    events: () => [],
    answer: (s, p) => (s.tiere.find((t) => t.art === p.b)?.platz === p.sagt ? "ja" : "nein"),
    after: (s, p) => [{ type: "tauschen", a: p.a, b: p.b }],
    form: "janein",
  },
  // ✅ "Der Igel sitzt neben dem Haus. Stimmt das?" One animal lifts a little; the place the owl says is its own, or
  // another one there this round. Once the child has answered six times.
  {
    id: "stimmt",
    params: (s, rnd, ctx) => {
      if (s.tiere.length < 3 || s.wartet || ctx.answers("lage1") < 6) return null;
      const skill = ctx.prefer(rnd);
      const t = pick(rnd, s.tiere);
      const others = spots(s).filter((p) => p !== t.platz && lageSkill(p) === skill);
      const wahr = lageSkill(t.platz) === skill && (rnd() < 0.5 || !others.length);
      if (!wahr && !others.length) return null;
      return { skill, art: t.art, sagt: wahr ? t.platz : pick(rnd, others) };
    },
    events: () => [],
    answer: (s, p) => (s.tiere.find((t) => t.art === p.art)?.platz === p.sagt ? "ja" : "nein"),
    after: () => [],
    form: "janein",
  },
];
export const byId = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

/** The run of one round: the animals come one after the other, then one look at all of them. */
export const RUN = {
  positions: [
    { id: "tier1", questions: ["setz", "grund"], most: 1, shuffle: true },
    { id: "tier2", questions: ["setz", "grund"], most: 1, shuffle: true },
    { id: "tier3", questions: ["setz", "grund"], most: 1, shuffle: true },
    { id: "tier4", questions: ["setz", "grund"], most: 1, shuffle: true },
    { id: "schauen", questions: ["wo", "stimmt", "tausch"], most: 1, shuffle: true },
  ],
  min: 1,
  max: 3,
  // The first ones are kept: a later animal's place was planned with the earlier ones sitting.
  cut: "first",
};
const EASY = 6;

/** What the owl does herself at the end of a position: the animal of this position comes and sits down. */
function selbst(id, s) {
  const n = Number(id.replace("tier", ""));
  if (!n || s.tiere.length >= n || s.tiere.length >= s.reihe.length) return [];
  const platz = s.plaetze.find((p) => !auf(s, p)) ?? spots(s).find((p) => !auf(s, p));
  return [...(s.wartet ? [] : [{ type: "kommen" }]), { type: "setzen", platz }];
}

/**
 * One round at the house as it is after start(): the questions chosen by the one owl of every place (gamerun.js),
 * each right after its events, and between them what the owl does herself. Returns { steps, end }.
 */
export function plan(rec, state, rnd = Math.random, now = Date.now()) {
  const ctx = context(rec, now);
  const easy = SKILLS.reduce((a, k) => a + ctx.answers(k), 0) < EASY;
  const run = { ...RUN, max: easy ? 1 : RUN.max };
  const memo = new Map();
  const offer = (q, s, chosen, at) => {
    if (easy && q.id !== "setz") return [];
    const k = `${q.id}@${at}:${JSON.stringify(s)}`;
    if (!memo.has(k)) memo.set(k, q.params(s, rnd, ctx));
    const p = memo.get(k);
    // Not every animal is the child's to seat, so there is room for a look at all of them at the end.
    return p ? [{ skill: p.skill, p, chance: q.id === "setz" ? 0.55 : q.id === "grund" ? 0.35 : 1 }] : [];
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
        continue; // planned at the house as the owl would have left it; the child left it otherwise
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
  return { steps, end: [{ type: "schlafen" }] };
}

