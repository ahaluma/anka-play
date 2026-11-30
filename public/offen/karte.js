// The map on Home: one open meadow with every place of the open Tal on it, and the memory table in the middle
// (asked for 29.11.: "eine offene Wiese und verschiedene Stationen auf der Karte zurück", as the Tal map of the
// old game was, kept at commit 5bad194). The landscape is drawn once as an <svg>; each place is a round button
// with the place's small picture (portals.js) and its name, at its spot in the landscape: the picnic on its blanket (the pond until 29.11.),
// the hut below the hill, the garden by the stream, the playground on the meadow (four places since 29.11.). A dotted trail joins the
// places in the order of their portals (places.js), so the map and the portals tell the same way round.
// The child's owl stands beside the place played last (store "lastPlace", written by engine/main.js).

import { el, link } from "../engine/ui/parts.js";
import { store } from "../engine/store.js";
import { sound } from "../engine/ui/sound.js";
import { miniScene } from "./portals.js";
import { PLACES } from "./places.js";
import { figure } from "./figures.js";
import { KEEPSAKES } from "./weg.js";

/** The map's picture is W × H; the places stand at these points in it. */
const W = 360;
const H = 540;
export const SPOTS = {
  huette: { x: 168, y: 110 },
  zimmer: { x: 316, y: 126 },
  malbrett: { x: 268, y: 50 },
  rampe: { x: 318, y: 282 },
  wippe: { x: 232, y: 474 },
  bauklotz: { x: 262, y: 206 },
  garten: { x: 258, y: 350 },
  bach: { x: 316, y: 412 },
  spielplatz: { x: 62, y: 290 },
  tierhaus: { x: 62, y: 190 },
  perlen: { x: 56, y: 392 },
  teich: { x: 122, y: 474 },
  memory: { x: 170, y: 290 },
};

/** The landscape: sky, sun, firs, the hill, the meadow, the stream from the hill down past the garden, the
 *  picnic blanket, a few flowers. Quiet colours of the open Tal. */
const LAND = `
  <rect width="${W}" height="${H}" class="k-meadow"/>
  <path d="M0 0H${W}V120Q270 92 180 108T0 116Z" class="k-sky"/>
  <circle cx="200" cy="34" r="17" class="k-sun"/>
  <path d="M206 120Q286 18 360 92V140H206Z" class="k-hill"/>
  <path d="M0 150Q120 120 220 140T360 136V${H}H0Z" class="k-meadow"/>
  <path d="M0 152Q120 122 220 142T360 138" class="k-ridge"/>
  <g class="k-fir"><path d="M4 140 22 70 40 140Z"/><path d="M90 136 106 60 122 136Z"/><path d="M30 146 44 96 58 146Z"/></g>
  <path d="M360 130C330 190 342 240 330 290S350 380 330 430S300 500 318 ${H}" class="k-stream-edge"/>
  <path d="M360 130C330 190 342 240 330 290S350 380 330 430S300 500 318 ${H}" class="k-stream"/>
  <g transform="rotate(-4 168 472)"><rect x="110" y="446" width="116" height="54" rx="6" class="k-blanket"/>
    <path d="M139 446v54M168 446v54M197 446v54M110 464h116M110 482h116" class="k-check"/></g>
  <g class="k-flower"><circle cx="150" cy="186" r="3.5"/><circle cx="236" cy="216" r="3.5"/><circle cx="128" cy="330" r="3.5"/>
    <circle cx="226" cy="356" r="3.5"/><circle cx="30" cy="452" r="3.5"/><circle cx="196" cy="320" r="3.5"/></g>
  <g class="k-flower k-flower-y"><circle cx="122" cy="236" r="3.5"/><circle cx="246" cy="252" r="3.5"/><circle cx="160" cy="382" r="3.5"/>
    <circle cx="20" cy="236" r="3.5"/><circle cx="252" cy="420" r="3.5"/></g>
  <g class="k-grass"><path d="M140 290l3-7 3 7M232 330l3-7 3 7M40 380l3-7 3 7M200 160l3-7 3 7M110 470l3-7 3 7"/></g>`;

/** The trail: a smooth closed curve through the places in the order of their portals. */
function trail() {
  const order = [PLACES[0].id];
  while (order.length < PLACES.length) {
    const here = PLACES.find((p) => p.id === order.at(-1));
    order.push(here.links.find((id) => !order.includes(id)) ?? here.links[0]);
  }
  const pts = order.map((id) => SPOTS[id]);
  const n = pts.length;
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [pts[(i - 1 + n) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${c2.x.toFixed(1)} ${c2.y.toFixed(1)} ${p2.x} ${p2.y}`;
  }
  // A short side path from the trail to the memory table in the middle.
  const m = SPOTS.memory;
  return `<path d="${d}" class="k-trail"/><path d="M${m.x} ${m.y}Q150 210 ${SPOTS.huette.x} ${SPOTS.huette.y + 30}" class="k-trail"/>`;
}

/** A ring of small petals round a place's disc: one for every skill there, bright once it was learned (weg.js). */
function petals(total, learned) {
  const r = 45;
  let dots = "";
  for (let i = 0; i < total; i++) {
    const a = (i / total) * 2 * Math.PI - Math.PI / 2;
    const x = (r * Math.cos(a)).toFixed(1);
    const y = (r * Math.sin(a)).toFixed(1);
    dots += i < learned ? `<circle cx="${x}" cy="${y}" r="5.2" class="petal on"/>` : `<circle cx="${x}" cy="${y}" r="2.6" class="petal"/>`;
  }
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "-52 -52 104 104");
  svg.setAttribute("class", "spot-petals");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = dots;
  return svg;
}

/**
 * The map. names: the places' names (offen/lang places, plus memory). owlOf(): the owl of the child playing.
 * way (weg.js, optional): growth, the places with their learned skills (petals round the disc, a keepsake once a
 * place is done, a sparkle where something new opened), tip, the place the owl suggests (it glows), and asleep:
 * today's play time is up, the places cannot be opened.
 */
export function karte(names, label, owlOf, way = null) {
  const grown = Object.fromEntries((way?.growth ?? []).map((g) => [g.id, g]));
  const box = el("nav", "karte card");
  box.setAttribute("aria-label", label);
  const land = el("div", "karte-land");
  land.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${LAND}${trail()}</svg>`;
  box.append(land);

  const last = store.get("lastPlace", null);
  const at = (p) => {
    const s = SPOTS[p];
    return `left:${((s.x / W) * 100).toFixed(2)}%;top:${((s.y / H) * 100).toFixed(2)}%`;
  };
  for (const id of [...PLACES.map((p) => p.id), "memory"]) {
    const href = id === "memory" ? "#/memory-zahlen" : `#/${id}`;
    const a = link(`spot spot-${id}`, href);
    a.style.cssText = at(id);
    a.setAttribute("aria-label", names[id]);
    const disc = el("span", "spot-disc");
    disc.append(miniScene(id === "memory" ? "memory-rechnen" : id, "spot-mini"));
    const g = grown[id];
    if (g?.total) disc.append(petals(g.total, g.learned));
    if (g?.done) {
      a.classList.add("done");
      const k = el("span", "spot-keepsake");
      k.append(figure(KEEPSAKES[id]));
      disc.append(k);
    } else if (g?.fresh) disc.append(el("span", "spot-sparkle", "✨"));
    if (way?.tip?.place === id && !way.asleep) a.classList.add("tip");
    // Today's play time is up (engine/spielzeit.js): the places sleep until tomorrow.
    if (way?.asleep) {
      a.classList.add("asleep");
      a.setAttribute("aria-disabled", "true");
      a.addEventListener("click", (e) => e.preventDefault());
    }
    a.append(disc, el("span", "spot-name", names[id]));
    a.addEventListener("click", () => sound.tap());
    if (id === (SPOTS[last] ? last : "teich")) a.append(owlOf("spot-owl"));
    box.append(a);
  }
  return box;
}
