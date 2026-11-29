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
import { store } from "../store.js";
import { valid } from "../../offen/skills.js";
import * as Weg from "../../offen/weg.js";
import { figure, mountFigures } from "../../offen/figures.js";
import { speak } from "./voice.js";
import * as spielzeit from "../spielzeit.js";
import { today } from "../profiles.js";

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
  // The child's way (offen/weg.js): what grew on the map, the keepsakes, and the owl's tip where to go next.
  const tipBox = el("div", "weg-tip");
  const treasures = el("div", "weg-schaetze");
  doors.append(treasures);
  mapBox.before(tipBox);
  mountFigures();
  const drawMap = () => {
    const rec = valid(store.get(`offen:${state.kid?.id ?? "guest"}`, null));
    const growth = Weg.growth(rec);
    const tip = Weg.tip(rec, store.get("lastPlace", null));
    const asleep = spielzeit.isUp(state.kid);
    mapBox.replaceChildren(karte({ ...X.places, memory: T.home.memory }, T.home.whereTo, (cls) => owl(state.kid?.hat ?? null, cls), { growth, tip, asleep }));
    drawTip(asleep ? null : tip, growth, asleep, rec.stars > 0);
    drawTreasures(growth);
  };

  /** The owl's tip above the map: a tap on it goes there. Said aloud once per tip, when the voice reads. */
  function drawTip(tip, growth, asleep, playedBefore) {
    tipBox.replaceChildren();
    let text = asleep ? X.zeit.sleeping : tip ? X.weg[tip.why](X.weg.at[tip.place]) : growth.every((g) => g.done) ? X.weg.alles : "";
    // The first time on Home on a new day, after playing before: the owl is glad the child is back.
    const day = `weg:day:${state.kid?.id ?? "guest"}`;
    if (!asleep && playedBefore && store.get(day, null) !== today()) text = `${X.zeit.morning} ${text}`;
    if (playedBefore) store.set(day, today());
    tipBox.hidden = !text;
    if (!text) return;
    const box = tip ? link("weg-tip-in", `#/${tip.place}`) : el("div", "weg-tip-in" + (asleep ? " asleep" : ""));
    box.append(owl(state.kid?.hat ?? null, "weg-tip-owl"), el("span", "weg-tip-text", text));
    if (tip) box.addEventListener("click", () => sound.tap());
    tipBox.append(box);
    const said = `weg:tip:${state.kid?.id ?? "guest"}`;
    if (profiles.readAloud(state.kid, "vorschule") && store.get(said, null) !== text) {
      store.set(said, text);
      speak(text);
    }
  }

  /** The keepsakes: one place for each place of the Tal, filled once it is done. */
  function drawTreasures(growth) {
    treasures.replaceChildren(el("span", "weg-schaetze-title", X.weg.schaetze));
    const row = el("div", "weg-schaetze-row");
    for (const g of growth) {
      const slot = el("span", "weg-schatz" + (g.done ? " on" : ""));
      slot.setAttribute("aria-label", X.places[g.id]);
      if (g.done) slot.append(figure(Weg.KEEPSAKES[g.id]));
      row.append(slot);
    }
    treasures.append(row);
  }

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
