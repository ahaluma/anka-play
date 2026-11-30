// The open Tal (the concept "Das offene Tal"): no stations, but small skills. Every question the owl asks counts
// for one skill, right or wrong. From the last answers the skill gets a stand, and the stand decides how often
// the owl practises it. Pure functions: no screen, no storage (tools/check-offen.mjs runs them in Node).
//
// The rules (decided 28.11.):
//   - a skill is "sicher" after at least 20 answers, with 90 % of the last 20 right (18 of 20), or sooner when the
//     first 8 answers are all right (FAST, 29.11.);
//   - one star for every right answer;
//   - counting beyond 10 starts slowly once counting to 10 is sicher (not at the pond yet).

/** The skills of the pond, in learning order. `after`: the skills that must have been sicher first; none means
 *  open from the start. Comparing runs beside counting from the first event: "mehr" and "gleich viele" at
 *  once, "weniger" (the hardest word) once "mehr" is sicher. Skills taught at other places, like "teilen" at
 *  the apple tree, do not block here yet. */
export const SKILLS = [
  { id: "zaehlen5", strand: "zahlen", after: [] },
  { id: "mehr", strand: "zahlen", after: [] },
  { id: "gleich", strand: "zahlen", after: [] },
  { id: "weniger", strand: "zahlen", after: ["mehr"] },
  { id: "legen", strand: "zahlen", after: [] },
  { id: "zaehlen10", strand: "zahlen", after: ["zaehlen5"] },
  { id: "merken", strand: "zahlen", after: ["zaehlen5"] },
  { id: "dazu", strand: "zahlen", after: ["zaehlen5"] },
  { id: "weg", strand: "zahlen", after: ["zaehlen5"] },
  { id: "verteilen", strand: "zahlen", after: ["gleich"] },
  { id: "umverteilen", strand: "zahlen", after: ["verteilen"] },
  { id: "fuenfer", strand: "zahlen", after: ["zaehlen5", "umverteilen"] },
  { id: "zehner", strand: "zahlen", after: ["zaehlen10", "fuenfer"] },
  // How many hopped into the burrow at the pond, when the number before is known (the burrow became part of the
  // pond, 28.11.).
  { id: "zerlegen5", strand: "zahlen", after: ["zaehlen5"] },
  { id: "zerlegen10", strand: "zahlen", after: ["zerlegen5", "zaehlen10"] },
  // Sharing among two or three plates, then what is left over in the bowl (the apple tree's until 29.11.).
  { id: "teilen", strand: "zahlen", after: ["verteilen"] },
  // rand: the upper edge of preschool (FRAGENKATALOG "Rand", decided 29.11.): it opens only once the skill before
  // it was sicher, and it does not count for "everything learned" (a place's keepsake, the end of the Tal).
  { id: "rest", strand: "zahlen", after: ["teilen"], rand: true },
  // The other places (tal.js). Inside a place the next skill opens once the one before was sicher; across
  // places nothing locks, so the child can wander freely.
  // Before and after in a story: the carrot that grows in the garden (from the meadow, 29.11.); the hare's house's
  // "ablauf" went into it (MERGED below). Left or right of the mole is Rand (the plan "Orte nach Fragenkatalog",
  // 29.11.: a question the garden's picture carries already).
  { id: "vorher", strand: "ordnen", after: [], places: ["garten", "zimmer"] },
  { id: "linksrechts", strand: "wege", after: ["pfeil"], places: ["garten"], rand: true },
  // Six places left the map on 29.11. (the hopscotch, the beads, the hill, the stream, the hare's house, the
  // workshop); their skills that are meant for preschool children move into the four places, each with its own id
  // as before, so a child's progress carries over. Walking on and back on the number path stays at the playground.
  { id: "weiter", strand: "zahlen", after: [], places: ["spielplatz"] },
  // Finding a number on the path ("Tipp auf Feld 7!") and first, second, last in the line at the slide: the
  // hopscotch's, at the playground since 29.11.
  { id: "stein", strand: "zahlen", after: [], places: ["spielplatz"] },
  { id: "erster", strand: "ordnen", after: [], places: ["spielplatz"] },
  // The number path in the race (30.11., the plan "Orte nach Fragenkatalog"): the field under the owl, the field
  // after hers (the old id of the number path to 10), and counting down to the start.
  { id: "reihe10", strand: "zahlen", after: [], places: ["spielplatz"] },
  { id: "rueckwaerts", strand: "zahlen", after: [], places: ["spielplatz"] },
  // The playground (spielplatz-welt.js): a race to the slide against the owl. Dice patterns first; fingers beside
  // it. (The race also asks counting, more and fewer, the number path and the friends of ten, which are the skills
  // of the pond.) Estimating left on 29.11.: while the child can see and count, it makes no
  // sense; it comes back with a game of its own.
  { id: "wuerfelbild", strand: "zahlen", after: [], places: ["spielplatz"] },
  { id: "fingerbild", strand: "zahlen", after: [], places: ["spielplatz"] },
  // The garden (garten-welt.js): directions and ways. One arrow first; a way of several arrows once it is sicher.
  { id: "pfeil", strand: "wege", after: [], places: ["garten"] },
  { id: "pfeilweg", strand: "wege", after: ["pfeil"], places: ["garten"] },
  // The building blocks (bauklotz-welt.js, the plan "Orte nach Fragenkatalog", 30.11.): a table, a box of shaped
  // blocks and a picture card. The shapes, each with its old id (the stream's until 29.11.), so a child's progress
  // comes back. Counting corners is Rand.
  { id: "formen", strand: "formen", after: [], places: ["bauklotz"] },
  { id: "formen2", strand: "formen", after: ["formen"], places: ["bauklotz"] },
  { id: "bauen", strand: "formen", after: ["formen"], places: ["bauklotz"] },
  { id: "ecken", strand: "formen", after: ["formen2"], places: ["bauklotz"], rand: true },
  // The sticks by the stream (bach-welt.js, the plan "Orte nach Fragenkatalog", 30.11.): longer and higher (one
  // skill, "hoeher" went into "laenger"), three in order, and measuring with pebbles as Rand.
  { id: "laenger", strand: "messen", after: [], places: ["bach"] },
  { id: "ordnen3", strand: "messen", after: ["laenger"], places: ["bach"] },
  { id: "messen", strand: "messen", after: ["laenger", "zaehlen5"], places: ["bach"], rand: true },
  // The animal house (tierhaus-welt.js, 30.11.): where the animals sit. "vor, hinter, zwischen" is Rand.
  { id: "lage1", strand: "raum", after: [], places: ["tierhaus"] },
  { id: "lage2", strand: "raum", after: ["lage1"], places: ["tierhaus"], rand: true },
  // The bead string (perlen-welt.js, 30.11.): patterns of two colours, then AAB, ABB, ABC; a clapped rhythm. Rand:
  // the pattern clapped (uebertragen) and the growing chain.
  { id: "muster2", strand: "muster", after: [], places: ["perlen"] },
  { id: "muster3", strand: "muster", after: ["muster2"], places: ["perlen"] },
  { id: "rhythmus", strand: "muster", after: [], places: ["perlen"] },
  { id: "uebertragen", strand: "muster", after: ["muster2", "rhythmus"], places: ["perlen"], rand: true },
  { id: "wachsend", strand: "muster", after: ["muster3"], places: ["perlen"], rand: true },
  // The owl's room (zimmer-welt.js, 30.11.): the time of day in the window, what takes longer; the order of the day is
  // "vorher" (above), like the carrot growing in the garden. Rand: yesterday and the days of the week.
  { id: "tageszeit", strand: "zeit", after: [], places: ["zimmer"] },
  { id: "dauer", strand: "zeit", after: [], places: ["zimmer"] },
  { id: "gestern", strand: "zeit", after: ["tageszeit"], places: ["zimmer"], rand: true },
  { id: "woche", strand: "zeit", after: ["gestern"], places: ["zimmer"], rand: true },
  // The drawing boards (malbrett-welt.js, 30.11.): copy a picture exactly ("nachmalen" went into "genau") and find
  // what differs. Rand: draw the other half (symmetry).
  { id: "genau", strand: "formen", after: [], places: ["malbrett"] },
  { id: "vergleichen", strand: "formen", after: [], places: ["malbrett"] },
  { id: "symmetrie", strand: "formen", after: ["genau"], places: ["malbrett"], rand: true },
  // The ramp (rampe-welt.js, 30.11.): the solids, what rolls and what stays. Rand: what a solid looks like from above.
  { id: "koerper", strand: "formen", after: [], places: ["rampe"] },
  { id: "vonoben", strand: "raum", after: ["koerper", "formen"], places: ["rampe"], rand: true },
  // The seesaw (wippe-welt.js, 30.11.): what is heavier, without lifting (the stream's old id until 29.11.).
  { id: "schwerer", strand: "messen", after: [], places: ["wippe"] },
  // The hut (huette-welt.js): chance and data. What can come out of the glass first; what comes for sure, what
  // comes more likely and reading the board's columns once that is sicher.
  { id: "moeglich", strand: "daten", after: [], places: ["huette"] },
  { id: "gewiss", strand: "daten", after: ["moeglich"], places: ["huette"] },
  { id: "eher", strand: "daten", after: ["moeglich"], places: ["huette"], rand: true },
  { id: "saeulen", strand: "daten", after: ["moeglich"], places: ["huette"] },
];
/** The skills a place practises: the pond's are the ones without `places`. Counting, comparing and laying an
 *  amount come back everywhere, so a skill is the same skill at every place. */
export const skillsAt = (place) => SKILLS.filter((k) => (k.places ?? ["teich"]).includes(place));
/** Is the skill Rand: not part of "everything learned"? */
export const isRand = (id) => !!SKILLS.find((k) => k.id === id)?.rand;

/** Skills that went into another one (the plan, 29.11.: fewer skills, less play time to the end): the old id's
 *  progress is carried over to the new one when a record is loaded, the further of the two wins. */
export const MERGED = { ablauf: "vorher", hoeher: "laenger", nachmalen: "genau" };
const reach = (s) => (s ? (s.wasMastered || s.mastered ? 3 : 0) + (s.wasSure ? 2 : 0) + (s.right + s.wrong) / 1e4 : -1);

export const WINDOW = 20; // the last answers that decide the stand
export const MIN = 20; // answers before a skill can be sicher
export const SURE = 18; // of the last 20: sicher (90 %)
/** The faster way for a child who already knows (29.11.): the first 8 answers all right is sicher too. Until 20
 *  answers it stays sicher with at most 2 misses, as 18 of 20 allows; from 20 answers the usual rule. The check
 *  after a week (lange) catches anything shaky. */
export const FAST = 8;
const DAY = 864e5;
export const LONG_DAYS = 7; // sicher for this many days: lange sicher
/** Gemeistert (29.11., "Ausnehmen mit Auffrischung"): a skill that was sicher for a week (lange) and then got the
 *  next CHECK answers right has passed the week's check. Its questions leave the Fragenkatalog for this child: no
 *  GameRun asks them, and no run is filled up with them.
 *  Stichproben (29.11., "Sporadische Check of latest level achievement for each skills"): every gemeistert skill
 *  comes back now and then as one single question, on a day between SPOT_MIN and SPOT_MAX days later, different
 *  for each skill and each time, so the checks are spread out and not all on one day. Where skills are levels of
 *  one thing (LEVELS: counting to 5, then to 10), only the highest gemeistert level is checked: a right answer
 *  there counts for the levels below too. Right: out until the next Stichprobe; wrong: back in the catalogue and
 *  practised again (wackelt), and the level below is checked next, so the owl finds the level the child still
 *  holds. A forgotten skill is sicher again after RELEARN answers right in a row. */
export const CHECK = 2;
export const SPOT_MIN = 14;
export const SPOT_MAX = 42;
export const RELEARN = 6;

/** How often the owl practises a skill of this stand, per chance (the concept's table). A gemeistert skill: never,
 *  but once when its Stichprobe is due (often()). */
/** Skills that are levels of one thing, lowest first. */
export const LEVELS = [
  ["zaehlen5", "zaehlen10"],
  ["zerlegen5", "zerlegen10"],
  ["pfeil", "pfeilweg"],
  ["verteilen", "umverteilen"],
  ["teilen", "rest"],
  ["fuenfer", "zehner"],
  ["lage1", "lage2"],
  ["muster2", "muster3"],
];
const chainOf = (id) => LEVELS.find((c) => c.includes(id)) ?? [id];
const above = (id) => chainOf(id).slice(chainOf(id).indexOf(id) + 1);
const below = (id) => chainOf(id).slice(0, chainOf(id).indexOf(id));

/** The day of the next Stichprobe: between SPOT_MIN and SPOT_MAX days after `now`, spread by skill and time
 *  (no Math.random, so the rules stay pure and the checks can run them). */
function nextSpot(id, now) {
  let h = Math.floor(now / 6e4) >>> 0;
  for (const c of id) h = (Math.imul(h ^ c.charCodeAt(0), 2654435761) + 0x9e3779b9) >>> 0;
  return now + (SPOT_MIN + (h % (SPOT_MAX - SPOT_MIN + 1))) * DAY;
}

export const HOW_OFTEN = { neu: 0.9, uebt: 0.9, wackelt: 0.9, sicher: 0.25, lange: 0.25, gemeistert: 0, zu: 0 };


/** An empty record, or the saved one made safe. */
export function valid(rec) {
  const r = rec && typeof rec === "object" ? rec : {};
  const skills = r.skills && typeof r.skills === "object" ? r.skills : {};
  for (const [old, into] of Object.entries(MERGED)) {
    if (!skills[old]) continue;
    if (reach(skills[old]) > reach(skills[into])) skills[into] = skills[old];
    delete skills[old];
  }
  return { skills, stars: Number(r.stars) || 0, wrongRow: Number(r.wrongRow) || 0 };
}

const entry = (rec, id) => (rec.skills[id] ??= { right: 0, wrong: 0, last: [], sureSince: null, wasSure: false });

/** Count one answer. Returns the record (changed in place). */
export function answer(rec, id, right, now = Date.now()) {
  const s = entry(rec, id);
  if (right) s.right++;
  else s.wrong++;
  s.last.push(right ? 1 : 0);
  if (s.last.length > WINDOW) s.last.splice(0, s.last.length - WINDOW);
  if (right) rec.stars++;
  rec.wrongRow = right ? 0 : rec.wrongRow + 1;
  if (s.mastered) {
    // A Stichprobe of a gemeistert skill: right, out until the next one, and the levels below are held too;
    // wrong, back into the catalogue, and the level below is checked next.
    if (right) {
      for (const k of [...below(id), id]) {
        const b = rec.skills[k];
        if (b?.mastered) (b.mastered = now), (b.spot = nextSpot(k, now));
      }
    } else {
      forgot(s);
      const low = below(id).reverse().find((k) => rec.skills[k]?.mastered);
      if (low) rec.skills[low].spot = now;
    }
    return rec;
  }
  const st = stand(rec, id, now);
  if (st === "sicher" || st === "lange") {
    s.wasSure = true;
    s.sureSince ??= now;
    // The week's check: after a week sicher, the next CHECK answers right make it gemeistert.
    if (st === "lange") {
      s.check = right ? (s.check ?? 0) + 1 : 0;
      if (s.check >= CHECK) (s.mastered = now), (s.spot = nextSpot(id, now)), (s.wasMastered = true);
    }
  } else if (st === "wackelt") {
    s.sureSince = null;
    s.check = 0;
  }
  return rec;
}

const rightOfLast = (s) => s.last.reduce((a, b) => a + b, 0);

/** A gemeistert skill answered wrong at its Stichprobe: practised again from a short window. */
function forgot(s) {
  s.mastered = null;
  s.spot = null;
  s.sureSince = null;
  s.check = 0;
  s.last = [0];
}

/**
 * The stand of a skill:
 *   zu       not yet: a skill before was never sicher
 *   neu      open, no answer yet
 *   uebt     fewer than 20 answers, or under 90 % of the last 20
 *   sicher   at least 20 answers and 18 of the last 20 right, or the first 8 all right (FAST)
 *   lange    sicher for a week or more: the week's check is running
 *   gemeistert  the week's check passed: out of the Fragenkatalog, but for a Stichprobe now and then
 *   wackelt  was sicher, now under 18 of the last 20: practised again like a new one
 */
export function stand(rec, id, now = Date.now()) {
  const def = SKILLS.find((k) => k.id === id);
  const s = rec.skills[id];
  const n = s ? s.right + s.wrong : 0;
  if (!n && def?.after.some((id) => !rec.skills[id]?.wasSure)) return "zu"; // opens once the ones before were sicher
  if (!n) return "neu";
  if (s.mastered) return "gemeistert";
  const r = rightOfLast(s);
  const fast = n >= FAST && n < MIN && s.wrong <= (s.wasSure ? WINDOW - SURE : 0);
  // Forgotten at a Stichprobe: the window starts short; RELEARN right in a row is sicher again.
  const relearn = s.wasSure && n >= MIN && s.last.length < WINDOW && s.last.length >= RELEARN && s.last.slice(-RELEARN).every(Boolean);
  if ((n >= MIN && r >= SURE) || fast || relearn) return s.sureSince && now - s.sureSince >= LONG_DAYS * DAY ? "lange" : "sicher";
  return s.wasSure ? "wackelt" : "uebt";
}

/** Was the skill ever gemeistert (the week's check passed once)? Like wasSure, it never goes away again: the end
 *  of the Tal (weg.js) counts it. (Records from before it was kept: gemeistert now.) */
export const wasMastered = (rec, id) => !!(rec.skills[id]?.wasMastered || rec.skills[id]?.mastered);

export const isSure = (rec, id, now) => ["sicher", "lange", "gemeistert"].includes(stand(rec, id, now));

/** Is the skill open (practised or past)? */
export const isOpen = (rec, id, now) => stand(rec, id, now) !== "zu";

/** Is a Stichprobe of this gemeistert skill due? Never while a higher level of it is gemeistert: that one is
 *  checked instead. (Records from before the Stichproben: four weeks after it was gemeistert.) */
export const refreshDue = (rec, id, now = Date.now()) => {
  const s = rec.skills[id];
  if (!s?.mastered || above(id).some((k) => rec.skills[k]?.mastered)) return false;
  return now >= (s.spot ?? s.mastered + 28 * DAY);
};

/** How often the owl asks for this skill now (0 to 1). */
export const often = (rec, id, now) => {
  const st = stand(rec, id, now);
  return st === "gemeistert" ? (refreshDue(rec, id, now) ? 1 : 0) : HOW_OFTEN[st];
};

/** Is the skill in this child's Fragenkatalog: open, and not gemeistert (unless its Stichprobe is due)? Only
 *  questions of such skills go into a GameRun, and a run is only filled up with them. */
export const asks = (rec, id, now = Date.now()) => {
  const st = stand(rec, id, now);
  return st !== "zu" && (st !== "gemeistert" || refreshDue(rec, id, now));
};

/** One line per skill, for parents: right, wrong, right of the last 20, stand. */
export const report = (rec, now = Date.now()) =>
  SKILLS.map(({ id }) => {
    const s = rec.skills[id];
    return { id, right: s?.right ?? 0, wrong: s?.wrong ?? 0, lastRight: s ? rightOfLast(s) : 0, lastN: s?.last.length ?? 0, stand: stand(rec, id, now) };
  });
