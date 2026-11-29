// The one page: shows the screen of the route. Each screen is a module in engine/ui/ with
// render(root, route) -> optional cleanup function.

import { parse } from "./router.js";
import { load } from "./app.js";
import { voice } from "./ui/voice.js";
import { store } from "./store.js";

const root = document.getElementById("app");
const screens = {
  home: () => import("./ui/home.js"),
  teich: () => import("../offen/teich.js"),
  apfelbaum: () => import("../offen/apfelbaum.js"),
  wiese: () => import("../offen/wiese.js"),
  hasenhaus: () => import("../offen/hasenhaus.js"),
  waldrand: () => import("../offen/waldrand.js"),
  huette: () => import("../offen/huette.js"),
  huegel: () => import("../offen/huegel.js"),
  werkstatt: () => import("../offen/werkstatt.js"),
  garten: () => import("../offen/garten.js"),
  bach: () => import("../offen/bach.js"),
  spielplatz: () => import("../offen/spielplatz.js"),
  memory: () => import("../memory/memory.js"),
  eltern: () => import("../eltern/eltern.js"),
};

// Layout trial (29.11., UX review for small hands): "?layout=a" or "?layout=b" in the address switches the keys of
// the places to a trial layout (offen/offen.css, "Layout trial"); "?layout=" switches back. Kept on this device.
{
  const asked = new URLSearchParams(location.search).get("layout");
  if (asked !== null) store.set("layoutTrial", /^[ab]$/.test(asked) ? asked : "");
  const lay = store.get("layoutTrial", "");
  if (lay) {
    document.documentElement.dataset.layout = lay;
    const turn = document.createElement("div");
    turn.className = "turn-back";
    turn.setAttribute("aria-hidden", "true");
    turn.innerHTML = `<svg viewBox="0 0 150 150"><path d="M118 40 A58 58 0 1 1 40 26" fill="none" stroke="#f0b232" stroke-width="9" stroke-linecap="round"/><path d="M28 14 L46 24 L30 38 Z" fill="#f0b232"/><g class="phone"><rect x="47" y="25" width="56" height="100" rx="12" fill="#fff" stroke="#1f2340" stroke-width="6"/><rect x="56" y="38" width="38" height="68" rx="4" fill="#dcedf3"/><circle cx="75" cy="115" r="4" fill="#1f2340"/></g></svg>`;
    document.body.append(turn);
  }
}

let cleanup = null;
let shown = 0;

async function show() {
  const route = parse();
  // The map on Home puts the child's owl beside the place played last (offen/karte.js).
  if (route.screen === "memory") store.set("lastPlace", "memory");
  else if (!["home", "eltern"].includes(route.screen)) store.set("lastPlace", route.screen);
  const mine = ++shown;
  voice.clear();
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
show();

// Works without a connection after the first visit (sw.js). Network first, so a change still shows at once.
// (The modules wait for their texts, so the page may have loaded already.)
if ("serviceWorker" in navigator) {
  const register = () => navigator.serviceWorker.register("/sw.js").catch(() => {});
  if (document.readyState === "complete") register();
  else addEventListener("load", register);
}
