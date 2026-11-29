// The two portals at the bottom of every place (places.js): a door with a small picture of where it leads, and
// the place's name below it. The pictures are tiny vector scenes in the colours of the open Tal, no files.

import { el, link } from "../engine/ui/parts.js";
import { shared as T } from "../engine/i18n.js";
import { placeById } from "./places.js";

/** The small picture of each place, in a 60 × 40 box. */
const MINI = {
  // The picnic (the pond until 29.11.): a checked blanket with a green and a red plate, a biscuit on each.
  teich: `<path d="M4 18h52l-4 20H8Z" class="m-blanket"/><path d="M17 18l-2 20M30 18v20M43 18l2 20M6 28h48" class="m-check"/>
    <ellipse cx="19" cy="26" rx="10" ry="5.5" class="m-pad"/><ellipse cx="41" cy="26" rx="10" ry="5.5" class="m-pad-rose"/>
    <ellipse cx="19" cy="26" rx="7" ry="3.6" class="m-plate"/><ellipse cx="41" cy="26" rx="7" ry="3.6" class="m-plate"/>
    <circle cx="19" cy="25.5" r="2.6" class="m-keks"/><circle cx="41" cy="25.5" r="2.6" class="m-keks"/>`,
  // A tree with a round crown and red apples.
  apfelbaum: `<rect x="27" y="22" width="6" height="15" rx="2" class="m-trunk"/>
    <ellipse cx="30" cy="17" rx="17" ry="13" class="m-crown"/>
    <circle cx="22" cy="15" r="2.6" class="m-apple"/><circle cx="34" cy="11" r="2.6" class="m-apple"/>
    <circle cx="37" cy="20" r="2.6" class="m-apple"/><circle cx="27" cy="22" r="2.6" class="m-apple"/>
    <ellipse cx="30" cy="37" rx="22" ry="3" class="m-grass"/>`,
  // A path of number stones in the grass, a butterfly above.
  wiese: `<rect x="0" y="22" width="60" height="18" rx="4" class="m-grass"/>
    <circle cx="10" cy="31" r="5" class="m-stone"/><circle cx="23" cy="31" r="5" class="m-stone"/><circle cx="36" cy="31" r="5" class="m-stone"/><circle cx="49" cy="31" r="5" class="m-stone"/>
    <ellipse cx="27" cy="11" rx="5" ry="6" class="m-wing"/><ellipse cx="35" cy="11" rx="5" ry="6" class="m-wing"/>`,
  // Two fir trees with a garland between them (mushroom, leaf, mushroom), a nest below.
  waldrand: `<path d="M2 30 9 4 16 30Z" class="m-fir"/><path d="M44 30 51 4 58 30Z" class="m-fir"/>
    <path d="M12 12q18 8 36 0" class="m-branch"/>
    <path d="M17 19a4 4 0 0 1 8 0Z" class="m-apple"/><ellipse cx="30" cy="18" rx="3.5" ry="2.2" class="m-pad"/><path d="M35 19a4 4 0 0 1 8 0Z" class="m-apple"/>
    <path d="M20 31a10 7 0 0 0 20 0Z" class="m-nest"/><ellipse cx="30" cy="30" rx="3" ry="3.6" class="m-blue"/>`,
  // A hill with a bench, a hare on it, and the puddle below.
  huegel: `<path d="M0 30Q30 0 60 30Z" class="m-grass"/>
    <rect x="17" y="17" width="26" height="4" rx="1.5" class="m-trunk"/><rect x="19" y="21" width="3" height="7" class="m-trunk"/><rect x="38" y="21" width="3" height="7" class="m-trunk"/>
    <ellipse cx="28" cy="6" rx="1.6" ry="4.5" class="m-ear"/><ellipse cx="32" cy="6" rx="1.6" ry="4.5" class="m-ear"/><circle cx="30" cy="13" r="4.5" class="m-ear"/>
    <ellipse cx="30" cy="35" rx="22" ry="4.5" class="m-water"/>`,
  // The hare's house: a sky with the sun on its arc and the moon, the hare's ears behind a little roof.
  hasenhaus: `<rect x="0" y="0" width="60" height="26" rx="4" class="m-sky"/><path d="M6 24a24 18 0 0 1 48 0" class="m-flight m-faint"/>
    <circle cx="20" cy="10" r="5" class="m-sun"/><circle cx="46" cy="9" r="3.5" class="m-yellow"/>
    <path d="M18 38V30L30 22 42 30V38Z" class="m-wall"/><path d="M15 31 30 20 45 31" class="m-roof"/>
    <ellipse cx="48" cy="30" rx="1.6" ry="4.5" class="m-ear"/><ellipse cx="52" cy="30" rx="1.6" ry="4.5" class="m-ear"/><circle cx="50" cy="36" r="4" class="m-ear"/>`,
  // The workshop: a ball, a cube and a roll on a bench, a little painted board above.
  werkstatt: `<rect x="2" y="30" width="56" height="5" rx="2" class="m-trunk"/>
    <circle cx="12" cy="23" r="7" class="m-apple"/><path d="M22 19h11v11H22Z" class="m-blue"/><rect x="37" y="20" width="16" height="10" rx="5" class="m-yellow"/>
    <rect x="22" y="2" width="16" height="12" rx="1.5" class="m-card"/><rect x="24" y="4" width="4" height="4" class="m-dot"/><rect x="32" y="8" width="4" height="4" class="m-dot"/>`,
  // The playground: a die with five pips beside a ball pit.
  spielplatz: `<rect x="4" y="6" width="22" height="22" rx="4" class="m-card"/>
    <circle cx="10" cy="12" r="2.2" class="m-dot"/><circle cx="20" cy="12" r="2.2" class="m-dot"/><circle cx="15" cy="17" r="2.2" class="m-dot"/><circle cx="10" cy="22" r="2.2" class="m-dot"/><circle cx="20" cy="22" r="2.2" class="m-dot"/>
    <rect x="30" y="20" width="28" height="17" rx="4" class="m-bed"/>
    <circle cx="36" cy="22" r="3.5" class="m-apple"/><circle cx="43" cy="21" r="3.5" class="m-yellow"/><circle cx="50" cy="22" r="3.5" class="m-blue"/><circle cx="39" cy="27" r="3.5" class="m-blue"/><circle cx="47" cy="27" r="3.5" class="m-apple"/>`,
  // A stream with stones of different shapes on the bank.
  bach: `<path d="M0 6Q30 16 60 6V18Q30 28 0 18Z" class="m-water"/>
    <circle cx="12" cy="31" r="5" class="m-stone"/><path d="M24 36 30 25 36 36Z" class="m-stone"/><rect x="42" y="27" width="10" height="10" rx="1" class="m-stone"/>`,
  // The garden: four beds, a carrot on one, the mole's hill on another, an arrow between them.
  garten: `<rect x="3" y="3" width="25" height="16" rx="3" class="m-bed"/><rect x="32" y="3" width="25" height="16" rx="3" class="m-bed"/>
    <rect x="3" y="21" width="25" height="16" rx="3" class="m-bed"/><rect x="32" y="21" width="25" height="16" rx="3" class="m-bed"/>
    <path d="M15.5 37a8 7 0 0 1 0-14a8 7 0 0 1 0 14Z" class="m-hole"/><circle cx="15.5" cy="28" r="3.2" class="m-mole"/>
    <path d="M42 7c0-2 7-2 7 0l-3 10q-.5 1-1 0Z" class="m-apple"/>
    <path d="M24 28h14M33 24l5 4-5 4" class="m-flight"/>`,
  // The hut: a glass with red, blue and yellow marbles, a short column of marbles beside it.
  huette: `<rect x="8" y="5" width="26" height="32" rx="6" class="m-glass"/><rect x="10" y="2" width="22" height="5" rx="2" class="m-trunk"/>
    <circle cx="15" cy="31" r="4" class="m-apple"/><circle cx="24" cy="31" r="4" class="m-blue"/><circle cx="19" cy="24" r="4" class="m-yellow"/>
    <circle cx="27" cy="23" r="4" class="m-apple"/>
    <circle cx="46" cy="33" r="4" class="m-apple"/><circle cx="46" cy="25" r="4" class="m-apple"/><circle cx="55" cy="33" r="4" class="m-blue"/>`,
  // Home: a little house.
  home: `<rect x="17" y="17" width="26" height="19" rx="1.5" class="m-wall"/><path d="M13 19 30 5 47 19Z" class="m-roof"/>
    <rect x="26" y="25" width="8" height="11" rx="1" class="m-trunk"/>`,
  // The memory tables: two cards each, showing what is paired there.
  "memory-zahlen": `<rect x="6" y="5" width="21" height="30" rx="4" class="m-card"/><text x="16.5" y="27" class="m-num">3</text>
    <rect x="33" y="5" width="21" height="30" rx="4" class="m-card"/>
    <circle cx="39" cy="14" r="2.4" class="m-dot"/><circle cx="48" cy="20" r="2.4" class="m-dot"/><circle cx="39" cy="26" r="2.4" class="m-dot"/>`,
  "memory-formen": `<rect x="6" y="5" width="21" height="30" rx="4" class="m-card"/><circle cx="16.5" cy="20" r="6.5" class="m-apple"/>
    <rect x="33" y="5" width="21" height="30" rx="4" class="m-card"/><path d="M43.5 12.5L51 26.5H36Z" class="m-blue"/>`,
  "memory-original": `<rect x="6" y="5" width="21" height="30" rx="4" class="m-card"/><text x="16.5" y="27" class="m-num">3</text>
    <rect x="33" y="5" width="21" height="30" rx="4" class="m-card"/>
    <circle cx="39" cy="13" r="3" class="m-apple"/><circle cx="48" cy="20" r="3" class="m-apple"/><circle cx="39" cy="27" r="3" class="m-apple"/>`,
  "memory-rechnen": `<rect x="2" y="5" width="30" height="30" rx="4" class="m-card"/><text x="17" y="25" class="m-sum">2+3</text>
    <rect x="37" y="5" width="21" height="30" rx="4" class="m-card"/><text x="47.5" y="27" class="m-num">5</text>`,
};

export function miniScene(id, className = "mini") {
  const s = el("span", className);
  s.innerHTML = `<svg viewBox="0 0 60 40" aria-hidden="true" focusable="false">${MINI[id] ?? ""}</svg>`;
  return s;
}

/** The portals of a place: the neighbour on one side, Home in the middle, the neighbour on the other side
 *  (asked for 28.11.: a way Home at every place, and the portals half as high). names: the places' names. */
export function portals(here, names, label) {
  const box = el("nav", "portals");
  box.setAttribute("aria-label", label);
  const [a, b] = placeById[here].links;
  for (const [id, href, name] of [[a, `#/${a}`, names[a]], ["home", "#/", names.home ?? T.labels.home], [b, `#/${b}`, names[b]]]) {
    const p = link(`portal portal-${id}`, href);
    p.setAttribute("aria-label", name);
    const door = el("span", "portal-door");
    door.append(el("span", "portal-light"));
    p.append(door, miniScene(id, "portal-mini"), el("span", "portal-name", name));
    box.append(p);
  }
  return box;
}
