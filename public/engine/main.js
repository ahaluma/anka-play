// The one page: shows the screen of the route. Each screen is a module in engine/ui/ with
// render(root, route) -> optional cleanup function.

import { parse } from "./router.js";
import { load } from "./app.js";
import { voice } from "./ui/voice.js";
import { store } from "./store.js";
import { state } from "./app.js";
import * as spielzeit from "./spielzeit.js";
import { href, go } from "./router.js";

const root = document.getElementById("app");
const screens = {
  home: () => import("./ui/home.js"),
  teich: () => import("../offen/teich.js"),
  huette: () => import("../offen/huette.js"),
  garten: () => import("../offen/garten.js"),
  spielplatz: () => import("../offen/spielplatz.js"),
  bauklotz: () => import("../offen/bauklotz.js"),
  bach: () => import("../offen/bach.js"),
  tierhaus: () => import("../offen/tierhaus.js"),
  perlen: () => import("../offen/perlen.js"),
  zimmer: () => import("../offen/zimmer.js"),
  malbrett: () => import("../offen/malbrett.js"),
  rampe: () => import("../offen/rampe.js"),
  wippe: () => import("../offen/wippe.js"),
  memory: () => import("../memory/memory.js"),
  eltern: () => import("../eltern/eltern.js"),
};

// A small phone turned sideways at a place shows a phone that turns itself upright (offen/offen.css, "Keys for small
// hands"): the keys do not fit there.
{
  const turn = document.createElement("div");
  turn.className = "turn-back";
  turn.setAttribute("aria-hidden", "true");
  turn.innerHTML = `<svg viewBox="0 0 150 150"><path d="M118 40 A58 58 0 1 1 40 26" fill="none" stroke="#f0b232" stroke-width="9" stroke-linecap="round"/><path d="M28 14 L46 24 L30 38 Z" fill="#f0b232"/><g class="phone"><rect x="47" y="25" width="56" height="100" rx="12" fill="#fff" stroke="#1f2340" stroke-width="6"/><rect x="56" y="38" width="38" height="68" rx="4" fill="#dcedf3"/><circle cx="75" cy="115" r="4" fill="#1f2340"/></g></svg>`;
  document.body.append(turn);
}

let cleanup = null;
let shown = 0;

/** The screens where play time counts (engine/spielzeit.js): every place and the memory world. */
const PLAYING = (screen) => !["home", "eltern"].includes(screen);

async function show() {
  const route = parse();
  // Play time is up for today: the map sleeps, the places wait until tomorrow (or extra time from the parents).
  load();
  if (PLAYING(route.screen) && spielzeit.isUp(state.kid)) return go(href.home());
  // The map on Home puts the child's owl beside the place played last (offen/karte.js).
  if (route.screen === "memory") store.set("lastPlace", "memory");
  else if (!["home", "eltern"].includes(route.screen)) store.set("lastPlace", route.screen);
  const mine = ++shown;
  voice.clear();
  // Cards of the child's way (offen/meilenstein.js) belong to the screen that showed them.
  document.querySelectorAll(".weg-gift, .weg-bloom, .weg-round").forEach((e) => e.remove());
  cleanup?.();
  cleanup = null;
  load();
  const mod = await screens[route.screen]();
  if (mine !== shown) return;
  root.replaceChildren();
  document.body.dataset.screen = route.screen;
  document.body.style.backgroundImage = "";
  delete document.body.dataset.look;
  document.body.classList.remove("in-round");
  window.scrollTo(0, 0);
  cleanup = (await mod.render(root, route)) ?? null;
}

window.addEventListener("hashchange", show);

// Count the play time: every few seconds while a place is open and the page is in front.
const TICK = 5000;
setInterval(() => {
  if (document.visibilityState === "visible" && PLAYING(document.body.dataset.screen ?? "home")) spielzeit.tick(state.kid, TICK);
}, TICK);
show();

// Works without a connection after the first visit (sw.js). Network first, so a change still shows at once.
// (The modules wait for their texts, so the page may have loaded already.)
if ("serviceWorker" in navigator) {
  // With a connection, the worker refreshes its offline copies of all files (sw.js "refresh").
  const refresh = () => navigator.onLine && navigator.serviceWorker.ready.then((r) => r.active?.postMessage("refresh"));
  const register = () => navigator.serviceWorker.register("/sw.js").then(refresh).catch(() => {});
  if (document.readyState === "complete") register();
  else addEventListener("load", register);
}
