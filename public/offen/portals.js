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
  // The playground: a die with five pips beside a ball pit.
  spielplatz: `<rect x="4" y="6" width="22" height="22" rx="4" class="m-card"/>
    <circle cx="10" cy="12" r="2.2" class="m-dot"/><circle cx="20" cy="12" r="2.2" class="m-dot"/><circle cx="15" cy="17" r="2.2" class="m-dot"/><circle cx="10" cy="22" r="2.2" class="m-dot"/><circle cx="20" cy="22" r="2.2" class="m-dot"/>
    <rect x="30" y="20" width="28" height="17" rx="4" class="m-bed"/>
    <circle cx="36" cy="22" r="3.5" class="m-apple"/><circle cx="43" cy="21" r="3.5" class="m-yellow"/><circle cx="50" cy="22" r="3.5" class="m-blue"/><circle cx="39" cy="27" r="3.5" class="m-blue"/><circle cx="47" cy="27" r="3.5" class="m-apple"/>`,
  // The garden: four beds, a carrot on one, the mole's hill on another, an arrow between them.
  garten: `<rect x="3" y="3" width="25" height="16" rx="3" class="m-bed"/><rect x="32" y="3" width="25" height="16" rx="3" class="m-bed"/>
    <rect x="3" y="21" width="25" height="16" rx="3" class="m-bed"/><rect x="32" y="21" width="25" height="16" rx="3" class="m-bed"/>
    <path d="M15.5 37a8 7 0 0 1 0-14a8 7 0 0 1 0 14Z" class="m-hole"/><circle cx="15.5" cy="28" r="3.2" class="m-mole"/>
    <path d="M42 7c0-2 7-2 7 0l-3 10q-.5 1-1 0Z" class="m-apple"/>
    <path d="M24 28h14M33 24l5 4-5 4" class="m-flight"/>`,
  // The hut: a ball machine (round globe on a red stand) with red, blue and yellow balls, a short column beside it.
  huette: `<circle cx="21" cy="17" r="14" class="m-glass"/><rect x="11" y="29" width="20" height="10" rx="2" class="m-stand"/>
    <circle cx="16" cy="23" r="4" class="m-apple"/><circle cx="25" cy="23" r="4" class="m-blue"/><circle cx="21" cy="16" r="4" class="m-yellow"/>
    <circle cx="21" cy="34" r="2.5" class="m-knob"/>
    <circle cx="46" cy="33" r="4" class="m-apple"/><circle cx="46" cy="25" r="4" class="m-apple"/><circle cx="55" cy="33" r="4" class="m-blue"/>`,
  // The building blocks: a little house of a triangle on a square, a round block beside it.
  bauklotz: `<path d="M6 20 20 6 34 20Z" class="m-blue"/><rect x="9" y="20" width="22" height="17" rx="1.5" class="m-yellow"/>
    <circle cx="46" cy="29" r="8" class="m-apple"/><rect x="38" y="8" width="18" height="9" rx="1.5" class="m-pad"/>`,
  // The stream: a stick across blue water, a flag on an upright stick beside it.
  bach: `<rect x="4" y="22" width="34" height="14" rx="3" class="m-blue"/><rect x="1" y="24" width="40" height="4" rx="2" class="m-trunk"/>
    <rect x="47" y="10" width="4" height="27" rx="1.5" class="m-trunk"/><path d="M51 10h10l-3 4 3 4H51Z" class="m-apple"/>`,
  // The animal house: a little red-roofed house on stilts, a hare beside it.
  tierhaus: `<rect x="9" y="30" width="2.5" height="8" class="m-trunk"/><rect x="28.5" y="30" width="2.5" height="8" class="m-trunk"/>
    <rect x="8" y="17" width="24" height="14" rx="1.5" class="m-wall"/><path d="M5 18 20 5 35 18Z" class="m-roof"/>
    <ellipse cx="49" cy="31" rx="7" ry="6" class="m-stone"/><ellipse cx="46" cy="19" rx="2" ry="6" class="m-stone"/><ellipse cx="52" cy="19" rx="2" ry="6" class="m-stone"/>`,
  // The bead string: a string with beads of four colours.
  perlen: `<path d="M3 14q27 14 54 0" class="m-string"/><circle cx="10" cy="17.5" r="5" class="m-apple"/><circle cx="21" cy="20.5" r="5" class="m-blue"/>
    <circle cx="32" cy="21" r="5" class="m-yellow"/><circle cx="43" cy="20" r="5" class="m-grass"/><circle cx="52" cy="17" r="4" class="m-apple"/>`,
  // The owl's room: a window with the evening sun, a calendar beside it.
  zimmer: `<rect x="4" y="5" width="28" height="26" rx="2" class="m-sky"/><circle cx="18" cy="24" r="6" class="m-sun"/>
    <rect x="4" y="5" width="28" height="26" rx="2" class="m-string"/><path d="M18 5v26M4 18h28" class="m-string"/>
    <rect x="38" y="8" width="18" height="22" rx="2" class="m-card"/><path d="M38 14h18" class="m-string"/>`,
  // The drawing boards: two little boards with dots of chalk.
  malbrett: `<rect x="3" y="8" width="25" height="22" rx="2" class="m-trunk"/><rect x="32" y="8" width="25" height="22" rx="2" class="m-trunk"/>
    <circle cx="10" cy="15" r="3" class="m-apple"/><circle cx="21" cy="23" r="3" class="m-blue"/><circle cx="39" cy="15" r="3" class="m-apple"/><circle cx="50" cy="23" r="3" class="m-blue"/>`,
  // The ramp: a board from a box down to the ground, a ball rolling down.
  rampe: `<rect x="3" y="14" width="18" height="22" rx="1" class="m-trunk"/><path d="M21 14 57 34" class="m-string"/>
    <circle cx="40" cy="19" r="5" class="m-apple"/>`,
  // The seesaw: a board tipped on a trestle, a pumpkin on the low end.
  wippe: `<path d="M24 34h12l-6-12Z" class="m-trunk"/><path d="M5 30 55 16" class="m-string"/><circle cx="11" cy="24" r="5" class="m-apple"/>`,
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
