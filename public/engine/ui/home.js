// Home, the child's start: who plays (each child taps their owl), and the map: the open meadow with every place on
// it (offen/karte.js), the memory table in its middle. Nothing here is for grown-ups but one small button at the bottom: held down for a moment, it opens the
// parents' page (eltern/eltern.js), where children are added and changed, the language is chosen and the
// privacy policy is. A tap alone only shows how to open it, so a small child does not wander in.
// A guest (no child chosen) plays with the owl without a hat.

import { shared as T, num, textsIn } from "../i18n.js";
import * as profiles from "../profiles.js";
import { state, load } from "../app.js";
import { href, go } from "../router.js";
import { el, button, link } from "./parts.js";
import { sound } from "./sound.js";
import { voice } from "./voice.js";
import { owl } from "./owl.js";
import { karte } from "../../offen/karte.js";

/** How long the parents' button is held down before the page opens. */
export const HOLD_MS = 1500;

export async function render(root) {
  const X = await textsIn(new URL("../../offen/lang/", import.meta.url));
  const top = el("div", "topbar");
  top.append(el("h1", "logo", T.app));

  // Who plays: only when there are children (the parents add them on their page).
  const who = el("section", "who-plays card");
  who.append(el("h2", "", T.home.whoPlays));
  const kids = el("div", "kids");
  who.append(kids);

  // The map: the open meadow with the places on it, the child's owl beside the place played last.
  const doors = el("section", "doors");
  doors.append(el("h2", "", T.home.whereTo));
  const mapBox = el("div", "karte-box");
  doors.append(mapBox);
  const drawMap = () => mapBox.replaceChildren(karte({ ...X.places, memory: T.home.memory }, T.home.whereTo, (cls) => owl(state.kid?.hat ?? null, cls)));

  root.append(top, who, doors, parentsButton());

  function drawKids() {
    kids.replaceChildren();
    const all = profiles.all();
    who.hidden = !all.length;
    const current = profiles.current();
    const tile = (face, name, sub, on, onTap) => {
      const b = button("kid" + (on ? " on" : ""), name);
      b.append(face, el("span", "kid-name", name));
      if (sub) b.append(el("small", "", sub));
      b.addEventListener("click", onTap);
      kids.append(b);
    };
    for (const k of all) {
      tile(owl(k.hat, "kid-animal"), k.name || "", T.home.years(num(profiles.age(k))), current?.id === k.id, () => pick(k.id));
    }
    tile(owl(null, "kid-animal"), T.home.guest, "", !current, () => pick(null));
    drawMap();
  }

  function pick(id) {
    sound.tap();
    profiles.choose(id);
    load();
    drawKids();
  }

  drawKids();
  voice.aloud = profiles.readAloud(state.kid);
}

/** The way to the parents' page: hold it down for HOLD_MS; it fills up while held. A tap only shows the hint. A
 *  click from the keyboard (no pointer) opens it at once: whoever uses a keyboard is not a small child. */
function parentsButton() {
  const box = el("div", "home-foot");
  const b = button("btn parents-btn", T.home.parentsLabel);
  b.append(el("span", "parents-fill"), el("span", "parents-text", T.home.parents));
  const hint = el("p", "parents-hint", T.home.parentsHold);
  hint.hidden = true;
  hint.setAttribute("aria-live", "polite");
  let timer = null;
  const stop = () => {
    clearTimeout(timer);
    timer = null;
    b.classList.remove("holding");
  };
  b.addEventListener("pointerdown", (e) => {
    if (e.button > 0) return;
    b.setPointerCapture?.(e.pointerId);
    b.classList.add("holding");
    timer = setTimeout(() => {
      timer = null;
      b.classList.remove("holding");
      go(href.parents());
    }, HOLD_MS);
  });
  b.addEventListener("pointerup", () => {
    if (timer) hint.hidden = false;
    stop();
  });
  b.addEventListener("pointercancel", stop);
  b.addEventListener("contextmenu", (e) => e.preventDefault());
  b.addEventListener("click", (e) => {
    if (e.detail === 0) go(href.parents());
  });
  box.append(b, hint);
  return box;
}
