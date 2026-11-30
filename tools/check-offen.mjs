// Checks the owl of the open Tal (public/offen/): a simulated child plays many events at the pond, in the
// simulated world (world.js), with the question catalogue (questions.js) and the GameRun of the pond (runs.js).
//   - every question in the catalogue has an answer, a position in a run, and a text;
//   - a child who answers well reaches "sicher" in every skill of the pond, one after the other;
//   - "Wie viele?" comes after almost every event at first and gets rarer once counting is sicher, but never stops;
//   - the stands follow the rule: 20 answers, then 18 of the last 20;
//   - while "mehr" or "weniger" is practised, the owl asks to point only at a clear difference (at least 2);
//   - every place links to exactly two others, both ways (places.js);
//   - sharing among two or three plates with a rest (the apple tree's until 29.11.) is part of the picnic's run;
//   - the playground since 30.11. also: the field under the owl (her figure covers the number), the field after hers,
//     where the child was before the hop, and the owl counting down to the start (only before the first roll);
//   - the garden (garten-welt.js), a loop: a carrot grows away from the mole, the child steers him there, then one
//     or two guesses, each after the plan that makes its state, starting where the one before left the mole; a
//     good child becomes sicher in both skills, and a sicher one comes rarer;
//     since 29.11. also "Erst …, dann …. Stimmt das?" at the growing carrot and, Rand, left or right of the mole
//     (where the carrot is); a good child becomes sicher in every skill of the garden, Rand included;
//   - the owl's room (zimmer-welt.js, 30.11.): the sky to make is not shown before, the cards hold the answer once,
//     the curtain is open at the end, a good child becomes sicher
//   - the drawing boards (malbrett-welt.js, 30.11.): the cards hold the answer once, the boards are alike after each
//     copy and comparison, the half is mirrored, the boards are clean at the end, a good child becomes sicher
//   - the ramp (rampe-welt.js, 30.11.): what is round rolls down, exactly one of the kind asked is on the ramp, the
//     crate is full at the end, a good child becomes sicher
//   - the seesaw (wippe-welt.js, 30.11.): pairs at least two steps apart, the big balloon meets the small stone, the
//     guess comes before it tips, it tips after each question, a good child becomes sicher
//   - the bead string (perlen-welt.js, 30.11.): a rule is shown twice before it is asked, the owl's mistake comes
//     after the first round of the pattern, the chain is on the hook at the end, a good child becomes sicher
//   - the animal house (tierhaus-welt.js, 30.11.): the house and the tree stay; every animal has a place at the end,
//     never neben and zwischen in one round, the word asked fits the skill counted, a good child becomes sicher
//   - the sticks by the stream (bach-welt.js, 30.11.): the stream and the pebbles stay; the bridge always stands,
//     sticks to compare at least two pebbles apart, a new child gets one question, a good child becomes sicher
//   - the building blocks (bauklotz-welt.js, 30.11.): the table, the box and the card stay; every question right
//     after the events that make it, its answer read from the table, exactly one block fits a tap question, no
//     square beside a rectangle while the shapes are practised, the picture stands at the end of every round and the
//     table is empty; a good child becomes sicher in every skill, Rand included;
//   - the hut (huette-welt.js), a loop: marbles roll into the empty glass, the child draws them until one colour is left, a
//     question now and then, each answer read from the glass or the board as they are then; "kann" and "sicher"
//     come with yes and with no; a good child becomes sicher in all four skills, and a sicher one comes rarer.
//
//   node tools/check-offen.mjs           prints a short report, exits 1 when a check fails

import * as S from "../public/offen/skills.js";
import * as Owl from "../public/offen/owl.js";
import * as World from "../public/offen/world.js";
import { RUNS } from "../public/offen/runs.js";
import { QUESTIONS, byId, skillOf, answerOf } from "../public/offen/questions.js";
import { PLACES, placeById } from "../public/offen/places.js";
import * as Tal from "../public/offen/tal.js";
import * as Spiel from "../public/offen/spielplatz-welt.js";
import * as Garten from "../public/offen/garten-welt.js";
import * as Huette from "../public/offen/huette-welt.js";
import * as Bauklotz from "../public/offen/bauklotz-welt.js";
import * as Bach from "../public/offen/bach-welt.js";
import * as Tierhaus from "../public/offen/tierhaus-welt.js";
import * as Perlen from "../public/offen/perlen-welt.js";
import * as Zimmer from "../public/offen/zimmer-welt.js";
import * as Malbrett from "../public/offen/malbrett-welt.js";
import * as Rampe from "../public/offen/rampe-welt.js";
import * as Wippe from "../public/offen/wippe-welt.js";
import { numbersFor, secondTry } from "../public/offen/zahlen.js";
import E from "../public/eltern/lang/de.js";

const RUN = RUNS.teich;

let failed = 0;
const check = (ok, text) => {
  if (!ok) {
    failed++;
    console.error("FAIL " + text);
  }
};

// A seeded chance source, so the report is the same every time.
function seeded(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/** Play `events` events; the child answers right with chance `skill`. Returns what happened per block of 20 events. */
function play(events, skill, seed = 1) {
  const rnd = seeded(seed);
  const rec = S.valid(null);
  const now = Date.now();
  const blocks = [];
  const sureAt = {};
  let sharedOnce = false;
  const lengths = [];
  let sharedAt;
  for (let e = 0; e < events; e++) {
    const world = World.create();
    const plan = Owl.placement(rec, rnd, now);
    const n = plan.n;
    world.send({ type: "kommen", n });
    const hop = (to) => world.send({ type: "huepf", from: "shore", to });
    if (plan.kind === "teilen") {
      // Sharing among two or three plates (the apple tree's until 29.11.): its own short event.
      check(S.asks(rec, "teilen", now), "teilen while it is not in the Fragenkatalog");
      check(plan.n === plan.plates * plan.each + plan.rest && plan.rest < plan.plates && plan.n <= 10 && plan.each >= 1, `teilen: ${JSON.stringify(plan)}`);
      check(plan.plates === 2 || S.isSure(rec, "teilen", now), "three plates before sharing among two was sicher");
      if (plan.rest) check(S.isOpen(rec, "rest", now), "a rest to ask before it was open");
      const on = plan.plates === 3 ? ["rot", "gruen", "blau"] : ["rot", "gruen"];
      for (let i = 0; i < plan.each; i++) for (const p of on) check(hop(p), "teilen: a biscuit could not go on its plate");
      check(world.state.shore === plan.rest, "teilen: the rest is not what stays in the bowl");
      if (plan.byOwl) check(plan.rest > 0 && S.asks(rec, "rest", now), "the owl shares without a rest to ask");
      else S.answer(rec, "teilen", rnd() < skill, now);
      if (plan.rest && S.asks(rec, "rest", now)) S.answer(rec, "rest", rnd() < skill, now);
      for (const { id } of S.SKILLS) if (S.isSure(rec, id, now) && sureAt[id] === undefined) sureAt[id] = e + 1;
      continue;
    }
    if (plan.kind === "share" || plan.kind === "rest") {
      const id = "verteilen";
      if (plan.kind === "rest") check(S.isSure(rec, "verteilen", now), "one left over before sharing was sicher");
      check(S.isOpen(rec, id, now), `${id} before it was open`);
      if (plan.kind === "share") check(n % 2 === 0 && (sharedOnce || n <= 4), `sharing ${n} frogs too early`);
      if (plan.kind === "rest") check(n % 2 === 1, "a rest with an even number");
      S.answer(rec, id, rnd() < skill, now);
      if (plan.kind === "share") sharedOnce = (rec.skills.verteilen.right + rec.skills.verteilen.wrong) >= 10;
      for (let i = 0; i < Math.floor(n / 2); i++) hop("rot"), hop("gruen");
    } else {
      if (plan.kind === "make") S.answer(rec, "legen", rnd() < skill, now);
      const a = Math.floor(rnd() * (n + 1)); // the child spreads the frogs somehow
      for (let i = 0; i < n; i++) hop(i < a ? "rot" : "gruen");
    }
    check(world.state.shore === (plan.kind === "rest" ? 1 : 0), "frogs left on the shore");
    const firstShare = plan.kind === "share" && sharedAt === undefined ? (sharedAt = e + 1) : 0;
    const steps = Owl.plan(RUN, rec, world.state, rnd, now);
    check(steps.length > 0, "an event without a question");
    check(steps.length <= RUN.max, `an event with ${steps.length} questions`);
    let pos = -1;
    for (const { q } of steps) {
      const i = RUN.positions.findIndex((p) => p.questions.includes(q.id));
      check(i >= pos, `${q.id} asked out of the order of the run`);
      pos = i;
    }
    lengths.push(steps.length);
    const block = (blocks[Math.floor(e / 20)] ??= { events: 0, withCount: 0, questions: 0 });
    block.events++;
    if (steps.some((s) => s.q.id === "wie-viele")) block.withCount++;
    for (const step of steps) {
      const { q } = step;
      const ctx = { open: (id) => S.isOpen(rec, id, now), dran: () => false, easy: rec.wrongRow >= 3 };
      if (!q.fits(world.state, { ...ctx, dran: (id) => ["neu", "uebt", "wackelt"].includes(S.stand(rec, id, now)) })) continue; // the screen checks again
      const p = q.still && !q.still(world.state, step.p) ? q.params(world.state, rnd, ctx) : step.p;
      const red = world.state.rot;
      const green = world.state.gruen;
      if (q.form !== "action") for (const ev of q.events?.(world.state, p) ?? []) check(world.send(ev), `${q.id}: the world refused ${ev.type}`);
      const id = skillOf(q, world.state, p);
      check(S.isOpen(rec, id, now), `asked ${id} before it was open`);
      if ((id === "mehr" || id === "weniger") && !S.isSure(rec, id, now)) check(Math.abs(red - green) >= 2, `${id} asked at ${red} against ${green} while practised`);
      const truth = answerOf(q, world.state, p);
      if (q.id === "zusammen") check(truth === world.total, "Wie viele zusammen? answers the total");
      S.answer(rec, id, rnd() < skill, now);
      block.questions++;
      if (q.form === "action") for (const ev of q.events(world.state, p)) world.send(ev); // the child (with the owl's help) makes it fair
      if (q.id === "mach-gerecht") check(answerOf(q, world.state, p), "after Mach es gerecht the pads are fair");
    }
    world.send({ type: "platsch" });
    for (const { id } of S.SKILLS) if (S.isSure(rec, id, now) && sureAt[id] === undefined) sureAt[id] = e + 1;
  }
  return { rec, blocks, sureAt, sharedAt, lengths };
}

// The stand rule.
{
  const rec = S.valid(null);
  for (let i = 0; i < 7; i++) S.answer(rec, "zaehlen5", true);
  check(S.stand(rec, "zaehlen5") === "uebt", "7 right answers are not yet sicher");
  S.answer(rec, "zaehlen5", true);
  check(S.stand(rec, "zaehlen5") === "sicher", "the first 8 all right is sicher (the faster way)");
  for (let i = 0; i < 12; i++) S.answer(rec, "zaehlen5", true);
  check(S.stand(rec, "zaehlen5") === "sicher", "20 of 20 is sicher");
  // One miss among the first 8: the usual way, 18 of the last 20 after at least 20 answers.
  const slow = S.valid(null);
  S.answer(slow, "mehr", false);
  for (let i = 0; i < 18; i++) S.answer(slow, "mehr", true);
  check(S.stand(slow, "mehr") === "uebt", "with a miss at the start: 18 right of 19 are not yet sicher");
  S.answer(slow, "mehr", true);
  check(S.stand(slow, "mehr") === "sicher", "19 of 20 is sicher");
  // Sicher the faster way, then up to 2 misses before 20 answers keep it sicher, a third makes it wobble.
  const fast = S.valid(null);
  for (let i = 0; i < 8; i++) S.answer(fast, "gleich", true);
  S.answer(fast, "gleich", false);
  S.answer(fast, "gleich", false);
  check(S.stand(fast, "gleich") === "sicher", "two misses after the faster way: still sicher");
  S.answer(fast, "gleich", false);
  check(S.stand(fast, "gleich") === "wackelt", "a third miss: wackelt");
  check(S.stand(rec, "zaehlen10") === "neu", "the next skill opens when the one before is sicher");
  check(S.stand(rec, "mehr") === "neu" && S.stand(rec, "gleich") === "neu", "comparing is open from the start, beside counting");
  check(S.stand(rec, "weniger") === "zu", "weniger waits until mehr is sicher");
  check(S.stand(rec, "fuenfer") === "zu", "five friends wait for counting and sharing");
  for (let i = 0; i < 6; i++) S.answer(rec, "zaehlen5", false);
  check(S.stand(rec, "zaehlen5") === "wackelt", "6 wrong of the last 20 after sicher: wackelt");
  check(S.isOpen(rec, "zaehlen10"), "a skill that wackelt keeps the next one open");
  check(rec.stars === 20, "one star for every right answer");
}

// The catalogue: every question has a position of a run, an answer, a form and a text.
{
  const { default: T } = await import("../public/offen/lang/de.js");
  const places = new Set(Object.values(RUNS).flatMap((r) => r.positions.flatMap((p) => p.questions)));
  for (const q of QUESTIONS) {
    check(places.has(q.id), `${q.id} fits no position of a run`);
    check(RUN.positions.some((p) => p.id === q.position && p.questions.includes(q.id)), `${q.id}: position ${q.position} does not list it`);
    check(q.answer !== undefined, `${q.id} has no answer`);
    check(["number", "yesno", "pad", "action"].includes(q.form), `${q.id}: unknown form ${q.form}`);
    check(T[q.say] !== undefined, `${q.id}: no text ${q.say}`);
  }
  for (const r of Object.values(RUNS)) for (const p of r.positions) for (const id of p.questions) check(byId[id], `run ${r.place}: unknown question ${id}`);
}

// The world: events change the state, impossible ones are refused.
{
  const w = World.create();
  check(w.send({ type: "kommen", n: 3 }) && w.state.shore === 3, "three frogs come");
  check(w.send({ type: "huepf", from: "shore", to: "rot" }) && w.state.rot === 1 && w.state.shore === 2, "a frog hops onto the red pad");
  check(!w.send({ type: "huepf", from: "gruen", to: "rot" }), "no frog on the green pad to hop");
  check(!w.send({ type: "weg", pad: "gruen" }), "no frog on the green pad to jump off");
  check(w.send({ type: "dazu", pad: "gruen" }) && w.total === 2, "one more comes");
  const f = w.fork();
  f.send({ type: "platsch" });
  check(w.total === 2 && f.total === 0, "a fork plays ahead without changing the world");
  check(w.history.length === 3, "the world remembers what happened");
}

// One more, one fewer: the owl puts a biscuit on a plate or eats one, so the total changes too (the picnic,
// 29.11.). The plan ahead plays the same events, so it knows the number afterwards (review, 29.11.).
{
  const ctx = { open: () => true, dran: () => false, easy: false };
  check(!byId["einer-weg"].fits({ shore: 0, rot: 0, gruen: 0 }, ctx), "einer-weg: no biscuit to eat, so it does not fit");
  check(!byId["einer-dazu"].fits({ shore: 0, rot: 10, gruen: 10 }, ctx), "einer-dazu: no room on a full plate");
  for (const id of ["einer-dazu", "einer-weg"]) {
    const q = byId[id];
    const w = World.create();
    w.send({ type: "kommen", n: 5 });
    for (const to of ["rot", "rot", "rot", "gruen", "gruen"]) w.send({ type: "huepf", from: "shore", to });
    check(q.fits(w.state, ctx), `${id}: fits with biscuits on both plates`);
    const pad = q.params(w.state, Math.random, ctx);
    const before = { ...w.state };
    for (const e of q.events(w.state, pad)) check(w.send(e), `${id}: its event can happen`);
    check(w.state.rot + w.state.gruen === before.rot + before.gruen + (id === "einer-dazu" ? 1 : -1), `${id}: the total changes by one`);
    check(answerOf(q, w.state, pad) === before[pad] + (id === "einer-dazu" ? 1 : -1), `${id}: the answer is read from the world`);
  }
  // Making both plates the same comes before one more or one fewer in the run, and both of those come about
  // equally often (review, 29.11.: "one fewer" came about one time in ten, making the same almost never).
  const ids = RUNS.teich.positions.map((p) => p.id);
  check(ids.indexOf("gerecht") < ids.indexOf("veraendern"), "the picnic: making the plates the same comes before one more or one fewer");
  const rec = S.valid(null);
  for (const k of ["zaehlen5", "zaehlen10", "mehr", "gleich", "weniger", "legen", "verteilen", "merken"]) for (let i = 0; i < 20; i++) S.answer(rec, k, true);
  for (const k of ["dazu", "weg", "umverteilen"]) S.answer(rec, k, true);
  const rnd = seeded(41);
  const n = { dazu: 0, weg: 0, umverteilen: 0 };
  for (let e = 0; e < 2000; e++) {
    const w = World.create();
    const k = 4 + Math.floor(rnd() * 6);
    w.send({ type: "kommen", n: k });
    for (let i = 0; i < k; i++) w.send({ type: "huepf", from: "shore", to: rnd() < 0.5 ? "rot" : "gruen" });
    for (const { q } of Owl.plan(RUNS.teich, rec, w.state, rnd)) if (q.id === "einer-dazu") n.dazu++; else if (q.id === "einer-weg") n.weg++; else if (q.id === "mach-gerecht") n.umverteilen++;
  }
  check(n.weg > 0.6 * n.dazu && n.dazu > 0.6 * n.weg, `the picnic: one more ${n.dazu} times, one fewer ${n.weg} times`);
  check(n.umverteilen > 300, `the picnic: making the plates the same only ${n.umverteilen} times in 2000 rounds`);
}

// The burrow at the pond: some frogs of a pad hop in, or all of one pad while both make 5 or 10 (28.11.).
{
  const ctx = { open: () => true, dran: () => false, easy: false };
  const q = byId["im-bau"];
  check(!q.fits({ shore: 0, rot: 1, gruen: 1, bau: 0 }, ctx), "im-bau: needs 2 on a pad, or 5 or 10 together");
  for (let i = 0; i < 200; i++) {
    const w = World.create();
    const n = 2 + (i % 9);
    w.send({ type: "kommen", n });
    for (let k = 0; k < n; k++) w.send({ type: "huepf", from: "shore", to: k % 3 ? "rot" : "gruen" });
    if (!q.fits(w.state, ctx)) continue;
    const p = q.params(w.state, Math.random, ctx);
    const before = { ...w.state };
    for (const e of q.events(w.state, p)) check(w.send(e), "im-bau: its frogs can hop in");
    check(answerOf(q, w.state, p) === p.n && p.n >= 1 && w.state.bau === p.n, "im-bau: the answer is how many hopped in");
    check(p.both ? p.k === before.rot + before.gruen && w.state[p.pad] === 0 : p.n < p.k && p.k === before[p.pad], "im-bau: the number known before fits");
  }
}

const good = play(600, 0.95);
console.log("A child with 95 % right, 600 events at the pond:");
console.log("  sicher after event: " + S.skillsAt("teich").map(({ id }) => `${id} ${good.sureAt[id] ?? "–"}`).join(", "));
console.log("  events with \"Wie viele?\" per block of 20: " + good.blocks.map((b) => b.withCount).join(" "));
console.log("  first \"Verteil die Frösche\" at event " + good.sharedAt);
const short = good.lengths.filter((n) => n < RUN.min).length;
console.log(`  questions per event: ${Math.min(...good.lengths)} to ${Math.max(...good.lengths)}, fewer than ${RUN.min} in ${short} of ${good.lengths.length}`);
// Since 29.11. a run is filled up only with skills being practised, so short runs are fine (the main goal: as
// little play time as possible); an empty one is not (checked in play()).
for (const { id } of S.skillsAt("teich")) check(good.sureAt[id] !== undefined, `${id} never became sicher`);
// The first five events of 200 children (one child is too few: 5 of 5 at 90 % is luck).
const firsts = Array.from({ length: 200 }, (_, i) => play(5, 0.95, i + 1).blocks[0]);
const first = firsts.reduce((n, b) => n + b.withCount, 0) / firsts.reduce((n, b) => n + b.events, 0);
const late = good.blocks.slice(-5).reduce((n, b) => n + b.withCount, 0) / good.blocks.slice(-5).reduce((n, b) => n + b.events, 0);
check(first >= 0.85, `"Wie viele?" at first after ${Math.round(first * 100)} % of events, wanted almost all`);
check(late < 0.5 && late > 0, `"Wie viele?" late after ${Math.round(late * 100)} % of events, wanted rarer but not never`);

const weak = play(200, 0.6, 7);
console.log("A child with 60 % right, 200 events: " + S.report(weak.rec).filter((r) => S.skillsAt("teich").some((k) => k.id === r.id)).map((r) => `${r.id} ${r.stand}`).join(", "));
const lucky = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((seed) => S.isSure(play(100, 0.6, seed).rec, "zaehlen5")).length;
check(lucky <= 1, `a child with 60 % right is sicher in counting in ${lucky} of 10 plays`);

// The places: each links to exactly two others, both ways, and every place can be reached.
{
  for (const p of PLACES) {
    check(p.links.length === 2 && new Set(p.links).size === 2 && !p.links.includes(p.id), `${p.id} must link to two other places`);
    for (const l of p.links) check(placeById[l]?.links.includes(p.id), `${p.id} -> ${l} has no way back`);
  }
  const seen = new Set(["teich"]);
  const todo = ["teich"];
  while (todo.length) for (const l of placeById[todo.pop()].links) if (!seen.has(l)) seen.add(l), todo.push(l);
  check(seen.size === PLACES.length, "a place that cannot be reached from the pond");
  const { default: T } = await import("../public/offen/lang/de.js");
  for (const p of PLACES) check(T.places[p.id], `no name for ${p.id}`);
  for (const k of S.SKILLS) check(E.skills[k.id], `no parents' name for ${k.id}`);
}


// ---- Every skill of a newer place is in its place's list (tal.js).
for (const k of S.SKILLS) check(Tal.SKILLS_AT[k.places?.[0]] === undefined || Tal.SKILLS_AT[k.places[0]].includes(k.id), `${k.id} missing from its place's list`);

// ---- The playground (spielplatz-welt.js): a race to the slide against the owl; every question right after the
// event that makes its state, the answer read from the world; the child wins most races.
{
  const rnd = seeded(29);
  const now = Date.now();
  const { default: T } = await import("../public/offen/lang/de.js");
  check(Spiel.SKILLS.every((k) => Tal.SKILLS_AT.spielplatz.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("spielplatz")) && E.skills[k]), "spielplatz: its skills are not all listed in skills.js and the texts");
  for (const k of ["wuerfel", "schnell", "dran", "dranSchnell", "euleDran", "punkte", "punkteZu", "fingerAn", "finger", "wohin", "brauchst", "eulesagt", "mehr", "weniger", "gleich", "vorDir", "vorEule", "zuviel", "zuvielEule", "gewonnen", "verloren", "zeigFeld", "anstellen", "erster", "letzter", "wievielte", "steht", "nach", "vorher", "runter", "runterSagt", "runterTipp"]) check(T.spielplatz[k], `spielplatz: no text ${k}`);
  for (const d of Spiel.DINGE) check(T.spielplatz.dinge[d], `spielplatz: no word for ${d}`);
  check(T.spielplatz.rang.length >= 5 && T.spielplatz.plaetze.length >= 5, "spielplatz: not five places in the line");
  const w0 = Spiel.create();
  check(w0.send({ type: "start", ziel: 10 }) && !w0.send({ type: "ziehen" }) && w0.send({ type: "wuerfeln", augen: 3 }) && !w0.send({ type: "wuerfeln", augen: 2 }) && !w0.send({ type: "zeigen", n: 2 }) && w0.send({ type: "ziehen" }) && w0.state.kind === 3 && w0.state.dran === "eule", "spielplatz: one die at a time, the child hops, then the owl");
  check(w0.send({ type: "zeigen", n: 4 }) && w0.send({ type: "zu" }) && w0.send({ type: "ziehen" }) && w0.state.eule === 4 && w0.state.letzte.eule === 4 && !w0.state.finger, "spielplatz: the owl's roll with her fingers");
  const w1 = Spiel.create({ ...Spiel.empty(10), kind: 8 });
  check(w1.send({ type: "wuerfeln", augen: 3 }) && w1.send({ type: "ziehen" }) && w1.state.kind === 8 && w1.state.stehen === "kind" && !w1.state.sieger, "spielplatz: too much, the figure stays");
  const w2 = Spiel.create({ ...Spiel.empty(10), kind: 8 });
  check(!w2.send({ type: "anstellen", dinge: ["apfel", "pilz"] }), "spielplatz: children line up before the race is over");
  check(w2.send({ type: "wuerfeln", augen: 2 }) && w2.send({ type: "ziehen" }) && w2.state.sieger === "kind" && !w2.send({ type: "wuerfeln", augen: 1 }) && w2.send({ type: "rutschen" }), "spielplatz: the exact number reaches the slide");
  check(w2.send({ type: "anstellen", dinge: ["apfel", "pilz", "blatt"] }) && w2.state.reihe.length === 3 && !w2.send({ type: "anstellen", dinge: ["beere", "zapfen"] }), "spielplatz: one line at the slide after the race");
  check(w2.send({ type: "start", ziel: 10 }) && !w2.state.reihe.length, "spielplatz: the line goes with a new race");
  let won = 0;
  let races = 0;
  const race = (rec, right) => {
    const world = Spiel.create();
    check(world.send({ type: "start", ziel: Spiel.zielFor(rec) }), "spielplatz: no race starts");
    const p = Spiel.plan(rec, world.state, rnd, now);
    const asked = p.steps.filter((s) => !s.plain);
    check(asked.length >= 1 && asked.length <= Spiel.MAX, `spielplatz: ${asked.length} questions in a race`);
    const firstRoll = p.steps.findIndex((st) => st.id === "rollen");
    check(firstRoll >= 0 && p.steps[firstRoll].tap && p.steps.slice(0, firstRoll).every((st) => Spiel.byId[st.id]?.skill === "rueckwaerts"), "spielplatz: the race does not start with the child's roll (or the countdown)");
    for (const st of p.steps) {
      if (st.plain) {
        for (const e of st.events) check(world.send(e), `spielplatz: the world refused ${e.type} (${st.id})`);
        continue;
      }
      check(S.isOpen(rec, st.skill, now), `spielplatz: ${st.skill} asked before it was open`);
      for (const e of st.events) check(world.send(e), `spielplatz: the world refused ${e.type}`);
      const s = world.state;
      check(JSON.stringify(Spiel.byId[st.id].answer(s, st.p)) === JSON.stringify(st.answer), `spielplatz: ${st.id} answer not read from the world`);
      if (st.id === "steht") check(s.eule >= 2 && s.eule < s.ziel && s.eule !== s.kind, "spielplatz: the field under the owl has no numbers around it");
      if (st.id === "nach") check(st.answer === s.eule + 1 && st.answer <= s.ziel, "spielplatz: the field after the owl");
      if (st.id === "vorher") check(st.answer >= 1 && st.answer + st.p.n === s.kind, "spielplatz: where the child was before");
      if (Spiel.byId[st.id].skill === "rueckwaerts") check(!s.kind && !s.eule && !s.wurf, "spielplatz: counting down after the start");
      if (st.id === "runter") check(st.answer >= 1 && st.p.zahlen.every((z, i) => z === st.p.zahlen[0] - i), "spielplatz: the countdown");
      if (st.id === "wuerfel") check(s.wurf.zu === st.p.zu && st.answer >= 1 && st.answer <= 6, "spielplatz: the die");
      if (st.id === "wuerfelSagt") check(!s.wurf.zu && (st.answer === "ja") === (st.p.sagt === s.wurf.augen) && Math.abs(st.p.sagt - s.wurf.augen) <= 1, "spielplatz: the owl's claim about the die");
      if (st.id === "finger") check(s.finger.zu && st.answer === s.finger.n && s.dran === "eule", "spielplatz: the fingers are hidden when asked");
      if (st.id === "wohin") check(s.wurf.wer === "kind" && st.answer > s.kind && st.answer <= s.ziel, "spielplatz: where the child lands");
      if (st.id === "brauchst") check(s.ziel === 10 && st.answer === 10 - s.kind && st.answer <= 6, "spielplatz: the friend of ten");
      if (st.id === "eulesagt") check(Math.abs(st.p.sagt - s.eule) <= 1, "spielplatz: the owl's claim about her field");
      if (st.id === "mehr" || st.id === "weniger") check(Math.abs(s.letzte.kind - s.letzte.eule) >= 2, "spielplatz: comparing rolls that look alike");
      if (st.id === "abstand") check(st.answer >= 1 && st.answer <= 10, "spielplatz: the distance");
      if (st.id === "zeigFeld") check(s.dran === "eule" && st.answer > s.eule && st.answer <= s.ziel && st.answer !== s.kind, "spielplatz: the field the owl hops to");
      if (st.id.startsWith("reihe-")) check(s.gerutscht && s.reihe.length >= 3 && s.reihe.length <= 5, "spielplatz: the line comes after the slide, 3 to 5 children");
      if (st.id === "reihe-wievielte") check(st.answer >= 1 && st.answer <= s.reihe.length, "spielplatz: a place in the line");
      S.answer(rec, st.skill, right(st), now);
      for (const e of st.after) check(world.send(e), `spielplatz: the world refused ${e.type} after ${st.id}`);
    }
    check(world.state.sieger && !world.state.wurf && !world.state.finger, "spielplatz: the race ends without a winner");
    for (const e of p.end) check(world.send(e), "spielplatz: the winner cannot slide");
    check(world.state.gerutscht, "spielplatz: the winner did not slide");
    races++;
    if (world.state.sieger === "kind") won++;
    return p;
  };
  for (let e = 0; e < 100; e++) {
    const fresh = S.valid(null);
    const p = race(fresh, () => true);
    const asked = p.steps.filter((s) => !s.plain);
    check(asked.every((s) => s.id === "wuerfel" && !s.p.zu && s.answer <= 3), `spielplatz: a new child gets ${asked.map((s) => s.id)}`);
  }
  const rec = S.valid(null);
  for (const id of ["reihe10", "fuenfer"]) for (let i = 0; i < 8; i++) S.answer(rec, id, true, now);
  const sureAt = {};
  const per = [];
  for (let r = 0; r < 300; r++) {
    const p = race(rec, () => rnd() < 0.95);
    per.push(p.steps.filter((s) => !s.plain).length);
    for (const k of Spiel.SKILLS) if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = r + 1;
  }
  const kinds = new Set();
  const again = S.valid(null);
  for (const id of ["reihe10", "fuenfer", "zaehlen5"]) for (let i = 0; i < 8; i++) S.answer(again, id, true, now);
  for (let r = 0; r < 60; r++) race(again, () => true).steps.forEach((s) => kinds.add(s.id));
  for (const id of ["wuerfel", "finger", "wohin", "eulesagt", "mehr", "abstand", "zeigFeld", "reihe-tipp", "reihe-erster", "steht", "nach", "vorher", "runter", "runterSagt", "runterTipp"]) check(kinds.has(id), `spielplatz: ${id} never asked in a race`);
  console.log(`The playground, a good child, sicher after race: ${Spiel.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", ")}; questions per race ${(per.reduce((a, b) => a + b, 0) / per.length).toFixed(1)}; the child won ${won} of ${races} races`);
  for (const k of Spiel.SKILLS) check(rec.skills[k]?.wasSure, `spielplatz: ${k} never became sicher`);
  check(won >= races * 0.7, `spielplatz: the child won only ${won} of ${races} races`);
}

// ---- The garden (garten-welt.js): a loop of steering to a carrot and guessing where the mole comes out.
{
  const rnd = seeded(13);
  const now = Date.now();
  const { default: T } = await import("../public/offen/lang/de.js");
  check([...Garten.QUESTIONS, ...Garten.STORY].every((q) => Garten.SKILLS.includes(q.skill)), "garten: a question counts for a skill of another place");
  check(Garten.SKILLS.every((k) => Tal.SKILLS_AT.garten.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("garten")) && E.skills[k]), "garten: its skills are not all listed in skills.js and the texts");
  // The world refuses what cannot happen.
  const w0 = Garten.create();
  check(w0.state.n === 4, "garten: the garden is not 4 × 4");
  check(!w0.send({ type: "graben", dir: "hoch" }), "garten: the mole dug before he came");
  check(w0.send({ type: "auftauchen", x: 0, y: 0 }) && !w0.send({ type: "graben", dir: "links" }), "garten: the mole dug out of the garden");
  check(!w0.send({ type: "wachsen", x: 0, y: 0 }), "garten: a carrot grew under the mole");
  check(w0.send({ type: "wachsen", x: 1, y: 0 }) && !w0.send({ type: "wachsen", x: 2, y: 0 }), "garten: two carrots at once");
  check(!w0.send({ type: "fressen" }), "garten: the mole ate a carrot he is not at");
  check(w0.send({ type: "graben", dir: "rechts" }) && w0.send({ type: "fressen" }) && !w0.state.karotte, "garten: the mole could not eat the carrot he reached");
  check(w0.send({ type: "zettel", pfeile: ["links", "links", "runter"] }) && w0.send({ type: "ablaufen" }) && Garten.key(w0.state.maul) === "0,1", "garten: a bump at the edge is not a step");
  check(w0.send({ type: "weglegen" }) && w0.send({ type: "saeen", x: 0, y: 2 }) && w0.send({ type: "graben", dir: "runter" }) && !w0.send({ type: "fressen" }), "garten: the mole ate a seed");
  check(w0.send({ type: "spriessen" }) && w0.send({ type: "spriessen" }) && !w0.send({ type: "spriessen" }) && w0.send({ type: "fressen" }), "garten: the carrot does not grow in three steps");

  const firstSeen = {};
  const seenStimmt = { ja: 0, nein: 0 };
  /** One loop the way the screen plays it: a carrot, steering there by the shortest way, then the guesses. */
  const loop = (rec, world, right = () => true) => {
    for (const e of Garten.start(world.state)) check(world.send(e), "garten: the mole cannot come up");
    const c = Garten.carrot(rec, world.state, rnd);
    const d = Garten.dist(c, world.state.maul);
    const early = !rec.skills.pfeil?.wasSure && (rec.skills.pfeil ? rec.skills.pfeil.right + rec.skills.pfeil.wrong : 0) < 10;
    check(d >= 1 && d <= (early ? 2 : 5), `garten: the carrot grows ${d} beds from the mole`);
    const grows = Garten.story(rec, world.state, c, rnd, now);
    if (grows) {
      // The carrot grows where the child sees it: seed, sprout, carrot, and a question about before and after.
      check(S.isOpen(rec, "vorher", now), "garten: vorher asked before it was open");
      for (const e of grows.events) check(world.send(e), `garten: the event ${e.type} before ${grows.id} cannot happen`);
      check(JSON.stringify(Garten.byId[grows.id].answer(world.state, grows.p)) === JSON.stringify(grows.answer), `garten: ${grows.id} answer not read from the world`);
      if (grows.form === "stimmt") seenStimmt[grows.answer]++;
      if (grows.form === "pic") check(Garten.STUFEN.indexOf(grows.answer) === world.state.stufe - 1 + (grows.id === "danach" ? 1 : -1), `garten: ${grows.id} is not the step before or after`);
      for (const e of grows.after) check(world.send(e), `garten: the event ${e.type} after ${grows.id} cannot happen`);
      check(world.state.stufe === 3, "garten: the carrot did not grow up");
      S.answer(rec, grows.skill, right(grows), now);
    } else check(world.send(c), "garten: the carrot cannot grow");
    const side = Garten.seite(rec, world.state, rnd, now);
    if (side) {
      const k = world.state.karotte;
      const m = world.state.maul;
      check(k.y === m.y && (side.answer === "ja") === ((k.x < m.x ? "links" : "rechts") === side.p.frage), "garten: left or right is not where the carrot is");
      S.answer(rec, side.skill, right(side), now);
    }
    for (const st of Garten.first(rec, world.state, rnd, now)) {
      const goal = Garten.key(world.state.karotte);
      check(S.isOpen(rec, st.skill, now), `garten: ${st.skill} asked before it was open`);
      for (const e of st.events) check(world.send(e), `garten: the event ${e.type} before ${st.id} cannot happen`);
      check(JSON.stringify(Garten.byId[st.id].answer(world.state)) === JSON.stringify(st.answer), `garten: ${st.id} answer not read from the world`);
      for (const e of st.after) check(world.send(e), `garten: the event ${e.type} after ${st.id} cannot happen`);
      if (st.id === "trifft") {
        (firstSeen[st.answer] = (firstSeen[st.answer] ?? 0) + 1);
        check((st.answer === "ja") === !world.state.karotte && (st.answer === "nein" || Garten.key(world.state.maul) === goal), "garten: hit or miss is not what happened");
      }
      S.answer(rec, st.skill, right(st), now);
    }
    const told = [grows, side].filter(Boolean);
    if (!world.state.karotte) return told;
    const steps0 = Garten.dist(world.state.maul, world.state.karotte);
    while (Garten.key(world.state.maul) !== Garten.key(world.state.karotte)) {
      const m = world.state.maul;
      const k = world.state.karotte;
      check(world.send({ type: "graben", dir: k.x > m.x ? "rechts" : k.x < m.x ? "links" : k.y > m.y ? "runter" : "hoch" }), "garten: steering failed");
    }
    check(world.state.spur.length === steps0, "garten: the trail does not hold the steered steps");
    check(world.send({ type: "fressen" }), "garten: the mole could not eat the carrot");
    const steps = Garten.guesses(rec, world.state, rnd, now);
    check(steps.length >= 1 && steps.length <= 2, `garten: ${steps.length} guesses after steering`);
    for (const st of steps) {
      check(S.isOpen(rec, st.skill, now), `garten: ${st.skill} asked before it was open`);
      const from = Garten.key(world.state.maul);
      for (const e of st.events) check(world.send(e), `garten: the event ${e.type} before ${st.id} cannot happen`);
      check(Garten.byId[st.id].answer(world.state) === st.answer, `garten: ${st.id} answer not read from the world`);
      check(st.answer !== from, "garten: the plan ends where the mole is");
      if (st.skill === "pfeil") check(world.state.zettel.length === 1, "garten: one arrow is not one arrow");
      for (const e of st.after) check(world.send(e), `garten: the event ${e.type} after ${st.id} cannot happen`);
      check(Garten.key(world.state.maul) === st.answer, "garten: the mole did not come out where the answer said");
      S.answer(rec, st.skill, right(st), now);
    }
    return [...told, ...steps];
  };
  for (let e = 0; e < 200; e++) {
    const fresh = S.valid(null);
    check(loop(fresh, Garten.create()).every((st) => st.skill !== "pfeilweg"), "garten: a new child gets a way of arrows");
  }
  const rec = S.valid(null);
  const world = Garten.create();
  const sureAt = {};
  const asked = {};
  for (let e = 0; e < 900; e++) {
    const stands = Object.fromEntries(Garten.SKILLS.map((k) => [k, S.stand(rec, k, now)]));
    const steps = loop(rec, world, () => rnd() < 0.95);
    for (const k of Garten.SKILLS) {
      const a = (asked[k] ??= [0, 0, 0, 0]);
      const n = steps.filter((st) => st.skill === k).length;
      if (["uebt", "neu", "wackelt"].includes(stands[k])) (a[0]++, (a[1] += n));
      else if (stands[k] === "sicher") (a[2]++, (a[3] += n));
      if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = e + 1;
    }
  }
  check((firstSeen.ja ?? 0) > 20 && (firstSeen.nein ?? 0) > 20, `garten: hit ${firstSeen.ja} and miss ${firstSeen.nein} not both common`);
  console.log("The garden, a good child, sicher after loop: " + Garten.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", "));
  for (const k of Garten.SKILLS) check(rec.skills[k]?.wasSure, `garten: ${k} never became sicher`);
  check(seenStimmt.ja > 5 && seenStimmt.nein > 5, `garten: "Stimmt das?" about the order came ${seenStimmt.ja} times right, ${seenStimmt.nein} times turned round`);
  const rate = (a, i) => (a.at(i) ? a.at(i + 1) / a.at(i) : 0);
  console.log("Questions per loop while practised / once sicher: " + Garten.SKILLS.map((k) => `${k} ${rate(asked[k], 0).toFixed(2)}/${rate(asked[k], 2).toFixed(2)}`).join(", "));
  for (const k of Garten.SKILLS) {
    const a = asked[k];
    if (a.at(0) >= 5 && a.at(2) >= 20) check(rate(a, 2) < rate(a, 0), `garten: ${k} does not come rarer once sicher`);
    if (a.at(2) >= 20) check(a.at(3) > 0, `garten: ${k} never comes back once sicher`);
  }
}

// ---- The hut (huette-welt.js): a ladder race against the owl out of a ball machine, new balls after every turn;
// every question right after the event that makes its state, the answer read from the world; each draw is honest
// chance, the child wins most races.
{
  const rnd = seeded(17);
  const now = Date.now();
  const { default: T } = await import("../public/offen/lang/de.js");
  check(Huette.SKILLS.every((k) => Tal.SKILLS_AT.huette.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("huette")) && E.skills[k]), "huette: its skills are not all listed in skills.js and the texts");
  check(Huette.QUESTIONS.every((q) => S.SKILLS.some((d) => d.id === q.skill) && E.skills[q.skill]), "huette: a question counts for a skill that does not exist");
  for (const k of ["draw", "farben", "regelDu", "regelEule", "regelFenster", "gelb", "neu", "eher", "wer", "chanceDu", "chanceEule", "kann", "sicher", "kannDu", "kannEule", "sicherDu", "sicherEule", "brauchst", "gleich", "tauschen", "wirTauschen", "nichtTauschen", "meiste", "gewonnen", "verloren", "leiter", "fenster"]) check(T.huette[k], `huette: no text ${k}`);
  // The world refuses what cannot happen.
  const w0 = Huette.create();
  check(!w0.send({ type: "fuellen", kugeln: { rot: 2 } }), "huette: balls before the race started");
  check(!w0.send({ type: "start", ziel: 6, farbe: "rot" }) && !w0.send({ type: "start", ziel: 2, farbe: "gelb" }), "huette: a race with a wrong ladder");
  check(w0.send({ type: "start", ziel: 2, farbe: "rot" }) && w0.state.farben.eule === "blau", "huette: the child climbs red, the owl blue");
  check(!w0.send({ type: "ziehen", farbe: "rot" }), "huette: a ball came out of the empty machine");
  check(!w0.send({ type: "fuellen", kugeln: { gelb: 2 } }) && !w0.send({ type: "fuellen", kugeln: { rot: 9, blau: 7 } }), "huette: a filling without red and blue, or too many balls");
  check(w0.send({ type: "fuellen", kugeln: { rot: 1, gelb: 1 } }) && Huette.byId.kann.answer(w0.state, { farbe: "blau" }) === "nein", "huette: blue can come without a blue ball");
  check(w0.send({ type: "ziehen", farbe: "gelb" }) && !w0.state.sieger && w0.state.brett.gelb === 1 && !w0.send({ type: "ziehen", farbe: "gelb" }), "huette: a yellow ball is nobody's");
  check(w0.send({ type: "fuellen", kugeln: { rot: 2 } }) && w0.state.glas.gelb === 0 && w0.state.glas.rot === 2, "huette: the balls left did not roll out");
  check(w0.send({ type: "ziehen", farbe: "rot" }) && w0.send({ type: "fuellen", kugeln: { rot: 3 } }), "huette: new balls after a draw");
  check(Huette.byId.sicherGewinnen.answer(w0.state, { wer: "kind" }) === "ja" && Huette.byId.kannGewinnen.answer(w0.state, { wer: "kind" }) === "ja", "huette: one rung to go and only red inside: the child wins for sure");
  check(!w0.send({ type: "leeren" }), "huette: the race was cleared before anyone won");
  check(w0.send({ type: "ziehen", farbe: "rot" }) && w0.state.sieger === "kind" && !w0.send({ type: "fuellen", kugeln: { rot: 1 } }), "huette: two red rungs, the child is at the window");
  check(w0.send({ type: "leeren" }) && !Huette.total(w0.state.glas) && !Huette.total(w0.state.brett), "huette: machine and ladders were not emptied");
  // The draws are by chance, by how many of each colour are inside.
  const drawn = { rot: 0, blau: 0, gelb: 0 };
  for (let i = 0; i < 4000; i++) drawn[Huette.draw({ rot: 3, blau: 1, gelb: 0 }, rnd)]++;
  check(drawn.gelb === 0 && drawn.rot > 2.5 * drawn.blau && drawn.rot < 3.5 * drawn.blau, `huette: draws ${JSON.stringify(drawn)} not 3 to 1`);

  const seen = {};
  const draws = [];
  let won = 0;
  let races = 0;
  /** One race the way the screen plays it. */
  const race = (rec, right) => {
    const world = Huette.create();
    check(world.send(Huette.start(rec, rnd)), "huette: no race starts");
    const p = Huette.plan(rec, world.state, rnd, now);
    const asked = p.steps.filter((s) => !s.plain);
    check(asked.length <= Huette.MAX_FRAGEN, `huette: ${asked.length} questions in a race`);
    check(p.steps[0].id === "fuellen", "huette: the race does not start with balls rolling in");
    let n = 0;
    let fillings = 0;
    for (const st of p.steps) {
      if (st.plain) {
        for (const e of st.events) check(world.send(e), `huette: the world refused ${e.type} (${st.id})`);
        if (st.tap) n++;
        if (st.id === "fuellen") fillings++;
        continue;
      }
      check(S.isOpen(rec, st.skill, now), `huette: ${st.skill} asked before it was open`);
      const s = world.state;
      check(Huette.byId[st.id].answer(s, st.p) === st.answer && st.answer !== undefined && st.answer !== null, `huette: ${st.id} answer not read from the world`);
      if (st.id === "eher") check(st.options.length >= 2 && st.options.includes(st.answer) && st.options.every((f) => s.glas[f] > 0), "huette: the colours to choose are not the ones in the machine");
      if (st.id === "meiste") check(s.sieger && s.brett[st.answer] > Math.max(...Huette.FARBEN.filter((f) => f !== st.answer).map((f) => s.brett[f])), "huette: the highest column is not the answer");
      if (st.id === "wer" || st.id === "mehrChance") check(Huette.drin(s, "kind") !== Huette.drin(s, "eule") && Huette.drin(s, "kind") && Huette.drin(s, "eule"), "huette: who climbs more likely, asked when it is even");
      if (st.id === "kannGewinnen" || st.id === "sicherGewinnen") check(Huette.need(s, st.p.wer) === 1, `huette: ${st.id} asked with more than one rung to go`);
      if (st.id === "brauchst") check(st.p.zahlen.includes(st.answer) && st.answer === s.ziel - s.brett[s.farben.kind], "huette: the rungs still needed");
      if (st.id !== "meiste") check(!s.sieger, `huette: ${st.id} asked after the race was over`);
      const k = `${st.id}:${st.answer}`;
      seen[k] = (seen[k] ?? 0) + 1;
      S.answer(rec, st.skill, right(st), now);
      for (const e of st.after ?? []) check(world.send(e), `huette: the world refused ${e.type} after ${st.id}`);
      if (st.id === "tauschen") check((st.answer === "ja") === (st.after.length === 1), "huette: the swap does not follow the answer");
    }
    check(world.state.sieger, "huette: the race ends without a winner");
    check(fillings === n, `huette: ${fillings} fillings for ${n} draws`);
    races++;
    if (world.state.sieger === "kind") won++;
    check(world.send({ type: "leeren" }), "huette: the race cannot be cleared");
    draws.push(n);
    return p;
  };
  for (let e = 0; e < 200; e++) {
    const fresh = S.valid(null);
    const st = Huette.start(fresh, rnd);
    check(st.ziel === 2, `huette: a new child gets ${st.ziel} rungs`);
    const w = Huette.create();
    w.send(st);
    const k = Huette.mischung(fresh, w.state, rnd);
    check(Huette.total(k) <= 4 && !k.gelb, `huette: a new child gets ${JSON.stringify(k)}`);
    const p = race(fresh, () => true);
    check(p.steps.filter((s) => !s.plain).every((s) => s.id === "kann"), "huette: a new child gets another question than can-it-come");
  }
  const rec = S.valid(null);
  for (const id of ["wuerfelbild", "gleich", "zaehlen5"]) for (let i = 0; i < 8; i++) S.answer(rec, id, true, now);
  const sureAt = {};
  const per = [];
  won = 0;
  races = 0;
  for (let r = 0; r < 600; r++) {
    const p = race(rec, () => rnd() < 0.95);
    per.push(p.steps.filter((s) => !s.plain).length);
    for (const k of Huette.SKILLS) if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = r + 1;
  }
  console.log(`The hut, draws per race: ${Math.min(...draws)} to ${Math.max(...draws)}, ${(draws.reduce((a, b) => a + b, 0) / draws.length).toFixed(1)} on average; questions per race ${(per.reduce((a, b) => a + b, 0) / per.length).toFixed(1)}; the child won ${won} of ${races} races`);
  console.log("The hut, questions seen: " + Object.entries(seen).map(([k, n]) => `${k} ${n}`).join(", "));
  for (const k of ["kann:ja", "kann:nein", "sicher:ja", "sicher:nein", "kannGewinnen:ja", "kannGewinnen:nein", "sicherGewinnen:ja", "sicherGewinnen:nein", "mehrChance:ja", "mehrChance:nein", "wer:kind", "wer:eule", "eher:rot", "brauchst:1", "gleich:ja", "gleich:nein", "meiste:rot", "tauschen:ja", "tauschen:nein"]) check((seen[k] ?? 0) > 3, `huette: ${k} came only ${seen[k] ?? 0} times`);
  const ja = (seen["sicher:ja"] ?? 0) + (seen["sicherGewinnen:ja"] ?? 0);
  const nein = (seen["sicher:nein"] ?? 0) + (seen["sicherGewinnen:nein"] ?? 0);
  check(ja > nein / 4, `huette: "sicher" is yes ${ja} times, no ${nein} times`);
  console.log("The hut, a good child, sicher after race: " + Huette.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", "));
  for (const k of Huette.SKILLS) check(rec.skills[k]?.wasSure, `huette: ${k} never became sicher`);
  check(won >= races * 0.7 && won <= races * 0.92, `huette: the child won ${won} of ${races} races`);
}

// ---- The building blocks (bauklotz-welt.js, 30.11.): a table with a box of shaped blocks and a picture card.
{
  const E = (await import("../public/eltern/lang/de.js")).default;
  const T = (await import("../public/offen/lang/de.js")).default;
  check(Bauklotz.SKILLS.every((k) => Tal.SKILLS_AT.bauklotz.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("bauklotz")) && E.skills[k]), "bauklotz: its skills are not all listed in skills.js and the texts");
  for (const k of ["title", "start", "form", "ist", "bauen", "luecke", "noch", "ecken", "ende", "formName", "kiste", "karte", "dreh"]) check(T.bauklotz[k], `bauklotz: no text ${k}`);
  const w0 = Bauklotz.create();
  check(!w0.send({ type: "legen", id: 1 }) && !w0.send({ type: "fallen", at: 0 }), "bauklotz: a block laid without a card");
  check(w0.send({ type: "karte", bild: "auto" }) && w0.send({ type: "auspacken", steine: [{ form: "kreis", farbe: "rot" }, { form: "dreieck", farbe: "blau" }] }), "bauklotz: no card, no blocks");
  check(!w0.send({ type: "legen", id: 2 }), "bauklotz: a triangle went onto the car");
  check(w0.send({ type: "legen", id: 1 }) && w0.state.karte.teile[1].farbe === "rot" && !w0.state.karte.teile[2].farbe, "bauklotz: the wheel is not on the first empty wheel");
  check(w0.send({ type: "fallen", at: 1 }) && !w0.send({ type: "fallen", at: 1 }), "bauklotz: an empty place fell off");
  check(w0.send({ type: "wegraeumen" }) && !w0.state.karte && !w0.state.tisch.length, "bauklotz: not cleared");
  const rnd = seeded(31);
  const now = Date.now();
  const seen = {};
  const round = (rec, right) => {
    const world = Bauklotz.create();
    check(world.send(Bauklotz.auspacken(rec, rnd, now)), "bauklotz: the owl cannot take out her blocks");
    const p = Bauklotz.plan(rec, world.state, rnd, now);
    for (const st of p.steps) {
      if (st.plain) {
        for (const e of st.events) check(world.send(e), `bauklotz: the owl's ${e.type} cannot happen`);
        continue;
      }
      for (const e of st.events) check(world.send(e), `bauklotz: the event ${e.type} before ${st.id} cannot happen`);
      const s = world.state;
      check(S.asks(rec, st.skill, now), `bauklotz: ${st.skill} asked but not in the catalogue`);
      check(JSON.stringify(Bauklotz.byId[st.id].answer(s, st.p)) === JSON.stringify(st.answer), `bauklotz: ${st.id} answer not read from the table`);
      if (st.form === "tap") {
        const form = st.id === "form" ? st.p.form : s.karte.teile[st.p.at].form;
        check(s.tisch.filter((x) => x.form === form).length === 1, `bauklotz: ${st.id} has not exactly one block that fits`);
      }
      if ((st.id === "form" || st.id === "name") && !S.isSure(rec, "formen", now) && !rec.skills.formen?.wasSure) check(!(s.tisch.some((x) => x.form === "quadrat") && s.tisch.some((x) => x.form === "rechteck")), "bauklotz: square beside rectangle while the shapes are practised");
      if (st.id === "dreh") check(s.tisch.find((x) => x.id === st.p.id)?.form !== "kreis", "bauklotz: a circle to turn");
      const key = st.form === "janein" || st.id === "ecken" ? `${st.id}:${st.answer}` : st.id;
      seen[key] = (seen[key] ?? 0) + 1;
      S.answer(rec, st.skill, right(st), now);
      for (const e of st.after) check(world.send(e), `bauklotz: the event ${e.type} after ${st.id} cannot happen`);
    }
    check(Bauklotz.fertig(world.state) && !world.state.tisch.length, "bauklotz: the picture does not stand, or blocks are left on the table");
    for (const e of p.end) check(world.send(e), "bauklotz: cannot clear up");
    return p.steps.filter((st) => !st.plain);
  };
  for (let i = 0; i < 200; i++) {
    const asked = round(S.valid(null), () => true);
    check(asked.length === 1 && asked[0].id === "form", "bauklotz: a new child gets more than one shape to tap");
  }
  const rec = S.valid(null);
  const sureAt = {};
  let n = 0;
  for (let r = 0; r < 600; r++) {
    n += round(rec, () => rnd() < 0.95).length;
    for (const k of Bauklotz.SKILLS) if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = n;
  }
  console.log("The building blocks, a good child, sicher after question: " + Bauklotz.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", "));
  for (const k of Bauklotz.SKILLS) check(rec.skills[k]?.wasSure, `bauklotz: ${k} never became sicher`);
  for (const k of ["form", "name:ja", "name:nein", "dreh:ja", "dreh:nein", "bauen", "luecke", "noch", "ecken:3", "ecken:4"]) check((seen[k] ?? 0) > 3, `bauklotz: ${k} came only ${seen[k] ?? 0} times`);
}

// ---- The sticks by the stream (bach-welt.js, 30.11.): sand, a stream and a row of pebbles.
{
  const E = (await import("../public/eltern/lang/de.js")).default;
  const T = (await import("../public/offen/lang/de.js")).default;
  check(Bach.SKILLS.every((k) => Tal.SKILLS_AT.bach.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("bach")) && E.skills[k]), "bach: its skills are not all listed in skills.js and the texts");
  for (const k of ["title", "start", "laenger", "reicht", "zuKurz", "hoeher", "ordnen", "messen", "ende", "stockName", "bach", "steine", "dieser", "luecke", "welcher", "zaunStimmt"]) check(T.bach[k], `bach: no text ${k}`);
  const w0 = Bach.create();
  check(w0.send({ type: "start", bach: 4 }) && w0.send({ type: "bringen", len: [3, 6] }), "bach: no sticks");
  check(!w0.send({ type: "bruecke", id: 1 }) && !w0.send({ type: "versinkt", id: 2 }), "bach: a short stick reached across, or a long one fell in");
  check(w0.send({ type: "versinkt", id: 1 }) && w0.send({ type: "bruecke", id: 2 }) && w0.state.bruecke === 6 && !w0.state.haufen.length, "bach: the bridge is not laid");
  check(!w0.send({ type: "bruecke", id: 2 }), "bach: a second bridge");
  check(w0.send({ type: "bringen", len: [2, 5] }) && w0.send({ type: "aufstellen", links: 3, rechts: 4 }) && w0.send({ type: "fahne", seite: "rechts" }) && !w0.send({ type: "fahne", seite: "links" }), "bach: the flag");
  check(!w0.send({ type: "bringen", len: [1, 2, 3, 4] }), "bach: four sticks in the sand");
  check(w0.send({ type: "fertig" }) && w0.state.bruecke === null && !w0.state.pfaehle && w0.state.bach === 4, "bach: the stream did not take the sticks");
  const rnd = seeded(37);
  const now = Date.now();
  const seen = {};
  const round = (rec, right) => {
    const world = Bach.create();
    check(world.send(Bach.start(rnd)), "bach: no stream");
    const p = Bach.plan(rec, world.state, rnd, now);
    for (const st of p.steps) {
      if (st.plain) {
        for (const e of st.events) check(world.send(e), `bach: the owl's ${e.type} cannot happen`);
        continue;
      }
      for (const e of st.events) check(world.send(e), `bach: the event ${e.type} before ${st.id} cannot happen`);
      const s = world.state;
      check(S.asks(rec, st.skill, now), `bach: ${st.skill} asked but not in the catalogue`);
      check(JSON.stringify(Bach.byId[st.id].answer(s, st.p)) === JSON.stringify(st.answer), `bach: ${st.id} answer not read from the site`);
      // Comparing by eye: lengths at least two pebbles apart, a stick for "reicht" two longer or shorter than the stream.
      if (st.id === "luecke") check(s.haufen.filter((x) => x.len > s.zaun[0] && x.len < s.zaun[2]).length === 1, "bach: not exactly one stick fits the gap");
      if (st.id === "welcher") check(s.haufen.filter((x) => x.len > s.bach).length === 1 && s.haufen.every((x) => Math.abs(x.len - s.bach) >= 2), "bach: welcher: not exactly one stick clearly reaches");
      if (st.id === "laenger" || st.id === "ordnen" || st.id === "pruefen" || st.id === "zaunpruefen") {
        const l = s.haufen.map((x) => x.len).sort((a, b) => a - b);
        check(l.every((x, i) => i === 0 || x - l[i - 1] >= 2), `bach: ${st.id} sticks too alike: ${l}`);
      }
      if (st.id === "laenger") check(Math.max(...s.haufen.map((x) => x.len)) > s.bach, "bach: the longer stick does not reach across");
      if (st.id === "reicht") check(Math.abs(s.haufen[0].len - s.bach) >= 2, "bach: reicht too close to tell");
      if (st.id === "hoeher") check(Math.abs(s.pfaehle.links - s.pfaehle.rechts) >= 2, "bach: the upright sticks too alike");
      const key = st.form === "janein" || st.form === "pfahl" ? `${st.id}:${st.answer}` : st.id;
      seen[key] = (seen[key] ?? 0) + 1;
      S.answer(rec, st.skill, right(st), now);
      for (const e of st.after) check(world.send(e), `bach: the event ${e.type} after ${st.id} cannot happen`);
    }
    check(world.state.bruecke !== null, "bach: no bridge at the end of the round");
    for (const e of p.end) check(world.send(e), "bach: the stream cannot take the sticks");
    return p.steps.filter((st) => !st.plain);
  };
  for (let i = 0; i < 200; i++) {
    const asked = round(S.valid(null), () => true);
    check(asked.length === 1 && asked[0].id === "laenger", "bach: a new child gets more than one stick question");
  }
  const rec = S.valid(null);
  for (let i = 0; i < 40; i++) S.answer(rec, "zaehlen5", true, now - (40 - i) * 86400000);
  const sureAt = {};
  let n = 0;
  for (let r = 0; r < 600; r++) {
    n += round(rec, () => rnd() < 0.95).length;
    for (const k of Bach.SKILLS) if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = n;
  }
  console.log("The stream, a good child, sicher after question: " + Bach.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", "));
  for (const k of Bach.SKILLS) check(rec.skills[k]?.wasSure, `bach: ${k} never became sicher`);
  for (const k of ["laenger", "reicht:ja", "reicht:nein", "pruefen:ja", "pruefen:nein", "welcher", "zaunpruefen:ja", "zaunpruefen:nein", "hoeher:links", "hoeher:rechts", "ordnen", "luecke", "messen"]) check((seen[k] ?? 0) > 3, `bach: ${k} came only ${seen[k] ?? 0} times`);
}

// ---- The animal house (tierhaus-welt.js, 30.11.): a house on stilts and a tree; animals come and look for a place.
{
  const E = (await import("../public/eltern/lang/de.js")).default;
  const T = (await import("../public/offen/lang/de.js")).default;
  check(Tierhaus.SKILLS.every((k) => Tal.SKILLS_AT.tierhaus.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("tierhaus")) && E.skills[k]), "tierhaus: its skills are not all listed in skills.js and the texts");
  for (const k of ["title", "start", "setz", "wo", "ist", "ende", "tierName", "platzName", "haus", "trocken", "versteck", "tausch"]) check(T.tierhaus[k], `tierhaus: no text ${k}`);
  const w0 = Tierhaus.create();
  check(!w0.send({ type: "start", arten: ["hare", "frog"], plaetze: ["auf", "zwischen"], ohne: "zwischen" }), "tierhaus: a place that is not there this round");
  check(w0.send({ type: "start", arten: ["hare", "frog"], plaetze: ["auf", "neben"], ohne: "zwischen" }), "tierhaus: no round");
  check(!w0.send({ type: "setzen", platz: "auf" }) && w0.send({ type: "kommen" }) && !w0.send({ type: "kommen" }), "tierhaus: seated without coming, or two waiting");
  check(!w0.send({ type: "setzen", platz: "zwischen" }) && w0.send({ type: "setzen", platz: "auf" }) && Tierhaus.auf(w0.state, "auf") === "hare", "tierhaus: the hare is not on the roof");
  check(w0.send({ type: "kommen" }) && !w0.send({ type: "setzen", platz: "auf" }), "tierhaus: two animals on one place");
  check(w0.send({ type: "setzen", platz: "vor" }) && !w0.send({ type: "kommen" }), "tierhaus: a third animal came");
  check(w0.send({ type: "schlafen" }) && !w0.state.tiere.length, "tierhaus: the animals did not go to sleep");
  const rnd = seeded(41);
  const now = Date.now();
  const seen = {};
  const round = (rec, right) => {
    const world = Tierhaus.create();
    check(world.send(Tierhaus.start(rec, rnd, now)), "tierhaus: no round");
    check(!(Tierhaus.spots(world.state).includes("neben") && Tierhaus.spots(world.state).includes("zwischen")), "tierhaus: neben and zwischen in one round");
    const p = Tierhaus.plan(rec, world.state, rnd, now);
    for (const st of p.steps) {
      if (st.plain) {
        for (const e of st.events) check(world.send(e), `tierhaus: the owl's ${e.type} cannot happen`);
        continue;
      }
      for (const e of st.events) check(world.send(e), `tierhaus: the event ${e.type} before ${st.id} cannot happen`);
      const s = world.state;
      check(S.asks(rec, st.skill, now), `tierhaus: ${st.skill} asked but not in the catalogue`);
      check(JSON.stringify(Tierhaus.byId[st.id].answer(s, st.p)) === JSON.stringify(st.answer), `tierhaus: ${st.id} answer not read from the house`);
      const word = st.id === "stimmt" || st.id === "tausch" ? st.p.sagt : st.p.platz;
      if (st.id === "grund") check(st.p.wahl.every((x) => Tierhaus.spots(s).includes(x) && !Tierhaus.auf(s, x)) && st.p.wahl.includes(st.answer), "tierhaus: a reason question without its two free places");
      check(Tierhaus.lageSkill(word) === st.skill, `tierhaus: ${st.id} asks "${word}" for ${st.skill}`);
      if (st.id === "setz") check(Tierhaus.spots(s).filter((x) => !Tierhaus.auf(s, x)).length >= 2, "tierhaus: only one free place to put the animal");
      seen[`${st.id}:${word}`] = (seen[`${st.id}:${word}`] ?? 0) + 1;
      seen[st.id] = (seen[st.id] ?? 0) + 1;
      if (st.form === "janein") seen[`${st.id}:${st.answer}`] = (seen[`stimmt:${st.answer}`] ?? 0) + 1;
      S.answer(rec, st.skill, right(st), now);
      for (const e of st.after) check(world.send(e), `tierhaus: the event ${e.type} after ${st.id} cannot happen`);
    }
    check(world.state.tiere.length === world.state.reihe.length && !world.state.wartet, "tierhaus: an animal has no place at the end of the round");
    for (const e of p.end) check(world.send(e), "tierhaus: the animals cannot go to sleep");
    return p.steps.filter((st) => !st.plain);
  };
  for (let i = 0; i < 200; i++) {
    const asked = round(S.valid(null), () => true);
    check(asked.length === 1 && asked[0].id === "setz" && asked[0].skill === "lage1", "tierhaus: a new child gets more than one animal to seat");
  }
  const rec = S.valid(null);
  const sureAt = {};
  let n = 0;
  for (let r = 0; r < 400; r++) {
    n += round(rec, () => rnd() < 0.95).length;
    for (const k of Tierhaus.SKILLS) if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = n;
  }
  console.log("The animal house, a good child, sicher after question: " + Tierhaus.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", "));
  for (const k of Tierhaus.SKILLS) check(rec.skills[k]?.wasSure, `tierhaus: ${k} never became sicher`);
  for (const p of Tierhaus.PLAETZE) check((seen[`setz:${p}`] ?? 0) > 3, `tierhaus: "${p}" to seat came only ${seen[`setz:${p}`] ?? 0} times`);
  for (const k of ["wo", "stimmt:ja", "stimmt:nein", "tausch:ja", "tausch:nein", "grund:unter", "grund:hinter"]) check((seen[k] ?? 0) > 3, `tierhaus: ${k} came only ${seen[k] ?? 0} times`);
}

// ---- The bead string (perlen-welt.js, 30.11.): a string, a bowl of beads, a hook; the owl claps and stamps.
{
  const E = (await import("../public/eltern/lang/de.js")).default;
  const T = (await import("../public/offen/lang/de.js")).default;
  check(Perlen.SKILLS.every((k) => Tal.SKILLS_AT.perlen.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("perlen")) && E.skills[k]), "perlen: its skills are not all listed in skills.js and the texts");
  for (const k of ["title", "start", "weiter", "faedeln", "danach", "fehler", "loch", "jetzt", "nach", "taktDanach", "taktSagt", "uebertragen", "wachsend", "ende", "farbe", "schlag", "versteckt", "haken", "schale"]) check(T.perlen[k], `perlen: no text ${k}`);
  const w0 = Perlen.create();
  check(w0.send({ type: "start", art: "muster3", einheit: ["rot", "rot", "blau"] }) && !w0.send({ type: "faedeln", farben: ["rot", "blau"] }), "perlen: a bead against the pattern");
  check(w0.send({ type: "faedeln", farben: ["rot", "rot", "blau", "rot"] }) && w0.send({ type: "fallen", at: 2 }) && !w0.send({ type: "faedeln", farben: ["rot"] }), "perlen: threaded with a gap");
  check(w0.send({ type: "einsetzen" }) && w0.send({ type: "vertauschen", at: 3, farbe: "blau" }) && w0.send({ type: "richten" }) && w0.state.kette[3] === "rot", "perlen: the owl's mistake not put right");
  check(w0.send({ type: "aufhaengen" }) && !w0.state.kette.length && w0.state.haken === 1, "perlen: the chain is not on the hook");
  check(w0.send({ type: "wachsen", a: "gelb", b: "gruen" }) && w0.send({ type: "faedeln", farben: ["gelb", "gruen", "gelb", "gelb", "gruen"] }) && !w0.send({ type: "faedeln", farben: ["gruen"] }), "perlen: the growing chain");
  check(w0.send({ type: "takt", einheit: ["klatsch", "stampf"] }) && w0.send({ type: "spielen", n: 3 }) && w0.state.takt.schlaege.join() === "klatsch,stampf,klatsch", "perlen: the rhythm");
  const rnd = seeded(43);
  const now = Date.now();
  const seen = {};
  const round = (rec, right) => {
    const world = Perlen.create();
    check(world.send(Perlen.start(rec, rnd, now)) && world.send(Perlen.anfang(world.state)), "perlen: no chain");
    const p = Perlen.plan(rec, world.state, rnd, now);
    for (const st of p.steps) {
      if (st.plain) {
        for (const e of st.events) check(world.send(e), `perlen: the owl's ${e.type} cannot happen`);
        continue;
      }
      for (const e of st.events) check(world.send(e), `perlen: the event ${e.type} before ${st.id} cannot happen`);
      const s = world.state;
      check(S.asks(rec, st.skill, now), `perlen: ${st.skill} asked but not in the catalogue`);
      check(JSON.stringify(Perlen.byId[st.id].answer(s, st.p)) === JSON.stringify(st.answer), `perlen: ${st.id} answer not read from the string`);
      // The rule must be seen before it is asked: the pattern twice on the string, or the rhythm played twice.
      if (["weiter", "faedeln", "danach", "fehler", "loch"].includes(st.id)) check(s.kette.length >= s.einheit.length * 2, `perlen: ${st.id} before the pattern was shown twice`);
      if (st.id === "fehler") check(s.falsch >= s.einheit.length, "perlen: the mistake in the first round of the pattern");
      if (["jetzt", "nach", "taktDanach", "taktStimmt"].includes(st.id)) check(s.takt.schlaege.length === s.takt.einheit.length * 2, `perlen: ${st.id} before the rhythm was played twice`);
      seen[st.id] = (seen[st.id] ?? 0) + 1;
      seen[`${st.id}:${st.skill}`] = (seen[`${st.id}:${st.skill}`] ?? 0) + 1;
      if (st.form === "janein") seen[`${st.id}:${st.answer}`] = (seen[`${st.id}:${st.answer}`] ?? 0) + 1;
      S.answer(rec, st.skill, right(st), now);
      for (const e of st.after) check(world.send(e), `perlen: the event ${e.type} after ${st.id} cannot happen`);
    }
    check(!world.state.kette.length, "perlen: the chain is not on the hook at the end of the round");
    return p.steps.filter((st) => !st.plain);
  };
  for (let i = 0; i < 200; i++) {
    const asked = round(S.valid(null), () => true);
    check(asked.length === 1 && asked[0].id === "weiter" && asked[0].skill === "muster2", "perlen: a new child gets more than one bead to choose");
  }
  const rec = S.valid(null);
  const sureAt = {};
  let n = 0;
  for (let r = 0; r < 600; r++) {
    n += round(rec, () => rnd() < 0.95).length;
    for (const k of Perlen.SKILLS) if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = n;
  }
  console.log("The bead string, a good child, sicher after question: " + Perlen.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", "));
  for (const k of Perlen.SKILLS) check(rec.skills[k]?.wasSure, `perlen: ${k} never became sicher`);
  for (const k of ["weiter:muster2", "weiter:muster3", "faedeln", "danach", "fehler", "loch", "jetzt", "nach", "taktDanach", "taktStimmt:ja", "taktStimmt:nein", "uebertragen", "wachsend"]) check((seen[k] ?? 0) > 3, `perlen: ${k} came only ${seen[k] ?? 0} times`);
}

// ---- The owl's room (zimmer-welt.js, 30.11.): a window, a calendar, the day plan and a table.
{
  const E = (await import("../public/eltern/lang/de.js")).default;
  const T = (await import("../public/offen/lang/de.js")).default;
  check(Zimmer.SKILLS.every((k) => Tal.SKILLS_AT.zimmer.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("zimmer")) && E.skills[k]), "zimmer: its skills are not all listed in skills.js and the texts");
  for (const q of Zimmer.QUESTIONS) check(T.zimmer[q.id] || ["zeitStimmt", "tagStimmt", "dauerStimmt"].includes(q.id), `zimmer: no text for ${q.id}`);
  const w0 = Zimmer.create();
  check(w0.send({ type: "start", heute: 2, wetter: ["sonne", "regen", "wolke"] }) && !w0.send({ type: "start", heute: 0, wetter: ["sonne"] }), "zimmer: a Monday has no yesterday in this week");
  check(w0.send({ type: "tun", i: 3 }) && w0.state.plan.length === 4 && w0.send({ type: "luecke", at: 2 }) && w0.state.plan[2] === null && w0.send({ type: "fuellen" }) && w0.state.plan[2] === 2, "zimmer: the gap in the day plan");
  check(w0.send({ type: "karten", dinge: ["schlafen", "klatschen", "baden"] }) && w0.send({ type: "ordnen" }) && w0.state.karten.join() === "klatschen,baden,schlafen", "zimmer: from short to long");
  check(w0.send({ type: "zeit", zeit: "abend" }) && w0.send({ type: "vorhang" }) && w0.state.zeit === null, "zimmer: the curtain");
  for (const [a, b] of [["klatschen", "keks"], ["keks", "baden"], ["baden", "schlafen"]]) check(Zimmer.DAUER[b] >= Zimmer.DAUER[a] * 2, `zimmer: ${a} and ${b} take too alike a time`);
  const rnd = seeded(47);
  const now = Date.now();
  const seen = {};
  const round = (rec, right) => {
    const world = Zimmer.create();
    check(world.send(Zimmer.start(rnd)), "zimmer: no day");
    const p = Zimmer.plan(rec, world.state, rnd, now);
    for (const st of p.steps) {
      if (st.plain) {
        for (const e of st.events) check(world.send(e), `zimmer: the owl's ${e.type} cannot happen`);
        continue;
      }
      for (const e of st.events) check(world.send(e), `zimmer: the event ${e.type} before ${st.id} cannot happen`);
      const s = world.state;
      check(S.asks(rec, st.skill, now), `zimmer: ${st.skill} asked but not in the catalogue`);
      check(JSON.stringify(Zimmer.byId[st.id].answer(s, st.p)) === JSON.stringify(st.answer), `zimmer: ${st.id} answer not read from the room`);
      if (st.p.wahl && st.form === "bild") check(st.p.wahl.includes(st.answer) && new Set(st.p.wahl).size === st.p.wahl.length && st.p.wahl.length >= 3, `zimmer: ${st.id} cards do not hold the answer once`);
      if (st.id === "machZeit") check(s.zeit === null, "zimmer: the sky to make is already in the window");
      if (["zeit", "zeitStimmt", "zeitDanach", "zeitTun"].includes(st.id)) check(s.zeit !== null, `zimmer: ${st.id} with the curtain closed`);
      seen[st.id] = (seen[st.id] ?? 0) + 1;
      if (st.form === "janein") seen[`${st.id}:${st.answer}`] = (seen[`${st.id}:${st.answer}`] ?? 0) + 1;
      S.answer(rec, st.skill, right(st), now);
      for (const e of st.after) check(world.send(e), `zimmer: the event ${e.type} after ${st.id} cannot happen`);
    }
    check(world.state.zeit !== null, "zimmer: the curtain stays closed at the end of the round");
    return p.steps.filter((st) => !st.plain);
  };
  for (let i = 0; i < 200; i++) {
    const asked = round(S.valid(null), () => true);
    check(asked.length === 1 && ["zeit", "vorher", "dauer"].includes(asked[0].id), "zimmer: a new child gets more than one easy question");
  }
  const rec = S.valid(null);
  const sureAt = {};
  let n = 0;
  for (let r = 0; r < 600; r++) {
    n += round(rec, () => rnd() < 0.95).length;
    for (const k of Zimmer.SKILLS) if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = n;
  }
  console.log("The owl's room, a good child, sicher after question: " + Zimmer.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", "));
  for (const k of Zimmer.SKILLS) check(rec.skills[k]?.wasSure, `zimmer: ${k} never became sicher`);
  for (const q of Zimmer.QUESTIONS) check((seen[q.id] ?? 0) > 3, `zimmer: ${q.id} came only ${seen[q.id] ?? 0} times`);
  for (const k of ["zeitStimmt", "tagStimmt", "dauerStimmt"]) check((seen[`${k}:ja`] ?? 0) > 3 && (seen[`${k}:nein`] ?? 0) > 3, `zimmer: ${k} not both yes and no`);
}

// ---- The drawing boards (malbrett-welt.js, 30.11.): two boards of nine fields, the owl's and the child's.
{
  const E = (await import("../public/eltern/lang/de.js")).default;
  const T = (await import("../public/offen/lang/de.js")).default;
  check(Malbrett.SKILLS.every((k) => Tal.SKILLS_AT.malbrett.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("malbrett")) && E.skills[k]), "malbrett: its skills are not all listed in skills.js and the texts");
  const TEXT = { genauStimmt: "genauSagt", zeigStimmt: "hierAnders" };
  for (const q of Malbrett.QUESTIONS) check(T.malbrett[TEXT[q.id] ?? q.id], `malbrett: no text for ${q.id}`);
  const w0 = Malbrett.create();
  check(w0.send({ type: "links", felder: ["rot", null, null, null, "blau", null, null, null, null] }) && w0.send({ type: "zudecken" }) && !w0.send({ type: "links", felder: Array(9).fill(null) }), "malbrett: the owl draws under the cloth");
  check(w0.send({ type: "aendern", at: 4, farbe: null }) && w0.send({ type: "aufdecken" }) && w0.state.links[4] === null, "malbrett: the change under the cloth");
  check([0, 3, 6].map(Malbrett.spiegelt).join() === "2,5,8" && Malbrett.spiegelt(4) === 4, "malbrett: the mirror");
  const rnd = seeded(53);
  const now = Date.now();
  const seen = {};
  const same = (a, b) => !Malbrett.anders(a, b).length;
  const round = (rec, right) => {
    const world = Malbrett.create();
    const p = Malbrett.plan(rec, world.state, rnd, now);
    for (const st of p.steps) {
      for (const e of st.events) check(world.send(e), `malbrett: the event ${e.type} before ${st.id} cannot happen`);
      const s = world.state;
      check(S.asks(rec, st.skill, now), `malbrett: ${st.skill} asked but not in the catalogue`);
      check(JSON.stringify(Malbrett.byId[st.id].answer(s, st.p)) === JSON.stringify(st.answer), `malbrett: ${st.id} answer not read from the boards`);
      check(!s.zu, `malbrett: ${st.id} with the owl's board covered`);
      if (st.form === "karte") {
        const want = st.id === "blau" ? s.links.map((x) => (x ? st.p.farbe : null)) : s.links;
        check(st.p.karten.filter((k) => same(k, want)).length === 1 && st.p.karten.every((k, i) => st.p.karten.findIndex((o) => same(o, k)) === i), `malbrett: ${st.id} cards do not hold the answer once`);
      }
      if (st.form === "felder") check(st.answer.length > 0 && new Set(st.answer).size === st.answer.length, `malbrett: ${st.id} asks no fields`);
      if (st.id === "anders") check(Malbrett.anders(s.links, s.rechts).length === 1, "malbrett: more than one field differs");
      if (st.id === "richten") check(st.answer.length === 2, "malbrett: not two fields to fix");
      if (st.id === "naechstes") check(st.answer.length > 0 && st.answer.every((i) => s.links[i] && !s.rechts[i]), "malbrett: no dot missing in the copy");
      if (st.id === "wieviele") check(st.p.zahlen.includes(st.answer), "malbrett: the number is not on the cards");
      if (st.id === "haelfte") check(s.spiegel && [2, 5, 8].every((i) => !s.rechts[i]), "malbrett: the half to draw is drawn already");
      seen[st.id] = (seen[st.id] ?? 0) + 1;
      if (st.form === "janein") seen[`${st.id}:${st.answer}`] = (seen[`${st.id}:${st.answer}`] ?? 0) + 1;
      S.answer(rec, st.skill, right(st), now);
      for (const e of st.after) check(world.send(e), `malbrett: the event ${e.type} after ${st.id} cannot happen`);
      if (["nach", "richten", "genauStimmt", "anders", "wieviele", "zeigStimmt", "waehle", "naechstes"].includes(st.id)) check(same(world.state.links, world.state.rechts), `malbrett: the boards differ after ${st.id}`);
      if (st.id === "haelfte") check([0, 3, 6].every((i) => world.state.rechts[i] === world.state.rechts[Malbrett.spiegelt(i)]), "malbrett: the picture is not mirrored after haelfte");
    }
    for (const e of p.end) check(world.send(e), "malbrett: the boards cannot be wiped");
    check(world.state.links.every((x) => !x) && world.state.rechts.every((x) => !x), "malbrett: the boards are not clean at the end");
    return p.steps;
  };
  for (let i = 0; i < 200; i++) {
    const asked = round(S.valid(null), () => true);
    check(asked.length === 1 && ["waehle", "anders"].includes(asked[0].id), "malbrett: a new child gets more than one easy question");
  }
  const rec = S.valid(null);
  const sureAt = {};
  let n = 0;
  for (let r = 0; r < 600; r++) {
    n += round(rec, () => rnd() < 0.95).length;
    for (const k of Malbrett.SKILLS) if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = n;
  }
  console.log("The drawing boards, a good child, sicher after question: " + Malbrett.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", "));
  for (const k of Malbrett.SKILLS) check(rec.skills[k]?.wasSure, `malbrett: ${k} never became sicher`);
  for (const q of Malbrett.QUESTIONS) check((seen[q.id] ?? 0) > 3, `malbrett: ${q.id} came only ${seen[q.id] ?? 0} times`);
  for (const k of ["genauStimmt", "zeigStimmt"]) check((seen[`${k}:ja`] ?? 0) > 3 && (seen[`${k}:nein`] ?? 0) > 3, `malbrett: ${k} not both yes and no`);
}

// ---- The ramp (rampe-welt.js, 30.11.): a board from a box to a basket, a crate with four solids.
{
  const E = (await import("../public/eltern/lang/de.js")).default;
  const T = (await import("../public/offen/lang/de.js")).default;
  check(Rampe.SKILLS.every((k) => Tal.SKILLS_AT.rampe.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("rampe")) && E.skills[k]), "rampe: its skills are not all listed in skills.js and the texts");
  const TEXT = { stimmt: "sagt" };
  for (const q of Rampe.QUESTIONS) check(T.rampe[TEXT[q.id] ?? q.id], `rampe: no text for ${q.id}`);
  for (const d of Rampe.KOERPER) check(T.rampe.zeig[d] && T.rampe.sagt[d] && T.rampe.vonoben[d] && T.rampe.name[d], `rampe: a text for ${d} is missing`);
  const w0 = Rampe.create();
  check(w0.send({ type: "legen", ding: "kugel" }) && w0.send({ type: "legen", ding: "wuerfel" }) && w0.send({ type: "rollen" }) && w0.state.korb.join() === "kugel" && w0.state.oben.join() === "wuerfel", "rampe: the ball rolls, the cube stays");
  check(!w0.send({ type: "legen", ding: "kugel" }) && w0.send({ type: "zurueck" }) && w0.state.kiste.length === 4, "rampe: back into the crate");
  const rnd = seeded(59);
  const now = Date.now();
  const seen = {};
  const sure = { right: 20, wrong: 0, last: Array(20).fill(1), sureSince: now - 864e5, wasSure: true };
  const round = (rec, right) => {
    const world = Rampe.create();
    const p = Rampe.plan(rec, world.state, rnd, now);
    for (const st of p.steps) {
      for (const e of st.events) check(world.send(e), `rampe: the event ${e.type} before ${st.id} cannot happen`);
      const s = world.state;
      check(S.asks(rec, st.skill, now), `rampe: ${st.skill} asked but not in the catalogue`);
      check(JSON.stringify(Rampe.byId[st.id].answer(s, st.p)) === JSON.stringify(st.answer), `rampe: ${st.id} answer not read from the ramp`);
      if (st.form === "kiste") check([st.answer].flat().every((d) => s.kiste.includes(d)), `rampe: ${st.id} answer not in the crate`);
      if (st.id === "leg") check(s.kiste.some((d) => !st.answer.includes(d)), "rampe: every solid is right");
      if (st.id === "rollt") check(s.oben.length === 3 && s.oben.filter((d) => Rampe.ROLLT[d] === st.p.rollt).length === 1, "rampe: not exactly one of the kind on the ramp");
      if (st.form === "bild") check(st.p.wahl.includes(st.answer) && new Set(st.p.wahl).size === st.p.wahl.length && st.p.wahl.length >= 3, `rampe: ${st.id} cards do not hold the answer once`);
      seen[st.id] = (seen[st.id] ?? 0) + 1;
      if (st.form === "janein") seen[`${st.id}:${st.answer}`] = (seen[`${st.id}:${st.answer}`] ?? 0) + 1;
      S.answer(rec, st.skill, right(st), now);
      for (const e of st.after) check(world.send(e), `rampe: the event ${e.type} after ${st.id} cannot happen`);
      check(!world.state.oben.some((d) => Rampe.ROLLT[d]), `rampe: something round stays on top after ${st.id}`);
    }
    for (const e of p.end) check(world.send(e), "rampe: the solids cannot go back");
    check(world.state.kiste.length === 4, "rampe: the crate is not full at the end");
    return p.steps;
  };
  for (let i = 0; i < 200; i++) {
    const asked = round(S.valid(null), () => true);
    check(asked.length === 1 && asked[0].id === "zeig", "rampe: a new child gets more than one easy question");
  }
  const rec = S.valid(null);
  rec.skills.formen = { ...sure };
  const sureAt = {};
  let n = 0;
  for (let r = 0; r < 600; r++) {
    n += round(rec, () => rnd() < 0.95).length;
    for (const k of Rampe.SKILLS) if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = n;
  }
  console.log("The ramp, a good child, sicher after question: " + Rampe.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", "));
  for (const k of Rampe.SKILLS) check(rec.skills[k]?.wasSure, `rampe: ${k} never became sicher`);
  for (const q of Rampe.QUESTIONS) check((seen[q.id] ?? 0) > 3, `rampe: ${q.id} came only ${seen[q.id] ?? 0} times`);
  check((seen["stimmt:ja"] ?? 0) > 3 && (seen["stimmt:nein"] ?? 0) > 3, "rampe: stimmt not both yes and no");
}

// ---- The seesaw (wippe-welt.js, 30.11.): a seesaw and a basket with five things.
{
  const E = (await import("../public/eltern/lang/de.js")).default;
  const T = (await import("../public/offen/lang/de.js")).default;
  check(Wippe.SKILLS.every((k) => Tal.SKILLS_AT.wippe.includes(k) && S.SKILLS.some((d) => d.id === k && d.places?.includes("wippe")) && E.skills[k]), "wippe: its skills are not all listed in skills.js and the texts");
  const TEXT = { stimmt: "sagt" };
  for (const q of Wippe.QUESTIONS) check(T.wippe[TEXT[q.id] ?? q.id], `wippe: no text for ${q.id}`);
  check(Wippe.PAARE.every(([a, b]) => Math.abs(Wippe.gewicht(a) - Wippe.gewicht(b)) >= 2) && !Wippe.PAARE.some((p) => p.includes("kuerbis") && p.includes("stein")), "wippe: a pair too alike to tell");
  check(Wippe.PAARE.some((p) => p.includes("ballon") && p.includes("stein")), "wippe: the big balloon and the small stone never meet");
  const w0 = Wippe.create();
  check(w0.send({ type: "halten" }) && w0.send({ type: "setzen", seite: "links", ding: "ballon" }) && w0.send({ type: "setzen", seite: "rechts", ding: "stein" }) && Wippe.unten(w0.state) === null, "wippe: the owl holds it level");
  check(w0.send({ type: "loslassen" }) && Wippe.unten(w0.state) === "rechts", "wippe: the stone goes down, the balloon up");
  check(!w0.send({ type: "setzen", seite: "links", ding: "apple" }) && w0.send({ type: "zurueck" }) && Wippe.imKorb(w0.state).length === 5, "wippe: back into the basket");
  const w1 = Wippe.create();
  check(w1.send({ type: "setzen", seite: "links", ding: "maus" }) && w1.send({ type: "setzen", seite: "rechts", ding: "maus" }) && Wippe.unten(w1.state) === null, "wippe: two mice keep it level");
  const rnd = seeded(61);
  const now = Date.now();
  const seen = {};
  const round = (rec, right) => {
    const world = Wippe.create();
    const p = Wippe.plan(rec, world.state, rnd, now);
    for (const st of p.steps) {
      for (const e of st.events) check(world.send(e), `wippe: the event ${e.type} before ${st.id} cannot happen`);
      const s = world.state;
      check(S.asks(rec, st.skill, now), `wippe: ${st.skill} asked but not in the catalogue`);
      check(JSON.stringify(Wippe.byId[st.id].answer(s, st.p)) === JSON.stringify(st.answer), `wippe: ${st.id} answer not read from the seesaw`);
      if (["sehen", "stimmt"].includes(st.id)) check(Wippe.unten(s) !== null && s[Wippe.unten(s)] === (Wippe.gewicht(s.links) > Wippe.gewicht(s.rechts) ? s.links : s.rechts), `wippe: ${st.id} asked before the seesaw tipped`);
      if (st.id === "vorher") check(s.halt && Wippe.unten(s) === null, "wippe: the seesaw tipped before the guess");
      if (st.id === "leg") check(Wippe.imKorb(s).some((d) => !st.answer.includes(d)), "wippe: every thing is right");
      if (st.form === "bild") check(st.p.wahl.includes(st.answer) && new Set(st.p.wahl).size === st.p.wahl.length && st.p.wahl.length >= 3 && st.p.wahl.filter((t) => Wippe.gewicht(t) > Wippe.gewicht(st.p.tier)).length === 1, `wippe: ${st.id} cards do not hold the answer once`);
      seen[st.id] = (seen[st.id] ?? 0) + 1;
      if (st.form === "janein") seen[`${st.id}:${st.answer}`] = (seen[`${st.id}:${st.answer}`] ?? 0) + 1;
      S.answer(rec, st.skill, right(st), now);
      for (const e of st.after) check(world.send(e), `wippe: the event ${e.type} after ${st.id} cannot happen`);
      check(!world.state.halt && Wippe.unten(world.state) !== null, `wippe: the seesaw does not tip after ${st.id}`);
    }
    for (const e of p.end) check(world.send(e), "wippe: the things cannot go back");
    check(Wippe.imKorb(world.state).length === 5 && !world.state.links && !world.state.rechts, "wippe: the basket is not full at the end");
    return p.steps;
  };
  for (let i = 0; i < 200; i++) {
    const asked = round(S.valid(null), () => true);
    check(asked.length === 1 && asked[0].id === "sehen", "wippe: a new child gets more than one easy question");
  }
  const rec = S.valid(null);
  const sureAt = {};
  let n = 0;
  for (let r = 0; r < 600; r++) {
    n += round(rec, () => rnd() < 0.95).length;
    for (const k of Wippe.SKILLS) if (S.isSure(rec, k, now) && sureAt[k] === undefined) sureAt[k] = n;
  }
  console.log("The seesaw, a good child, sicher after question: " + Wippe.SKILLS.map((k) => `${k} ${sureAt[k] ?? "–"}`).join(", "));
  for (const k of Wippe.SKILLS) check(rec.skills[k]?.wasSure, `wippe: ${k} never became sicher`);
  for (const q of Wippe.QUESTIONS) check((seen[q.id] ?? 0) > 3, `wippe: ${q.id} came only ${seen[q.id] ?? 0} times`);
  check((seen["stimmt:ja"] ?? 0) > 3 && (seen["stimmt:nein"] ?? 0) > 3, "wippe: stimmt not both yes and no");
}

// The second try after a miss (scene.js, teich.js, 29.11.): two numbers stay, the right one and the nearest other
// that was not tapped; the right one is the bigger about half of the time.
{
  let bigger = 0, n = 0;
  for (let i = 0; i < 4000; i++) {
    const truth = Math.floor(Math.random() * 11);
    const shown = numbersFor(truth, 0, 10);
    const picked = shown.filter((x) => x !== truth)[Math.floor(Math.random() * (shown.length - 1))];
    const two = secondTry(shown, truth, picked);
    check(two.length === 2 && two.includes(truth) && !two.includes(picked), `second try for ${truth} after ${picked}: ${two}`);
    const other = two.find((x) => x !== truth);
    check(shown.every((x) => x === truth || x === picked || Math.abs(x - truth) >= Math.abs(other - truth)), `second try for ${truth}: ${other} is not the nearest`);
    check(two.join() === shown.filter((x) => two.includes(x)).join(), "second try: the numbers keep their keys");
    if (truth > 0 && truth < 10) (n++, (bigger += truth > other ? 1 : 0));
  }
  check(Math.abs(bigger / n - 0.5) < 0.1, `second try: the right one is the bigger in ${Math.round((100 * bigger) / n)} %`);
  check(secondTry([0, 1], 1, 0).length === 1, "second try with two numbers: nothing left to choose");
}

// Every place has its own short sound (engine/ui/sound.js MOTIFS, plan step 9, 29.11.).
{
  const { MOTIFS } = await import("../public/engine/ui/sound.js");
  for (const p of PLACES) check(typeof MOTIFS[p.id] === "function", `${p.id}: no sound of its own`);
}

if (failed) process.exit(1);
console.log("ok");
