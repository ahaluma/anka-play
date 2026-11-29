// The frame every new place of the open Tal shares (apfelbaum.js, wiese.js, ...): the top bar with the stars, the
// question and caption, the board and the answers below it. No portals at the bottom any more (asked for 29.11., to
// save room): the way to another place is the map on Home, the house at the top left.
// Every answer has a fixed place (asked for 29.11., first at the pond): under the scene a slot of fixed height for
// the place's picture cards and own controls, and under it the keys, always there: the place's numbers (if it asks
// numbers) and ✗ (no), ✓ (yes, or done), → (next). A step only makes the keys it needs active; the others stay
// where they are, faded. So nothing on the screen moves when a question changes. The
// skill record is the same at every place (key "offen:<child>"), so a skill learnt at the pond counts at the tree
// too. What the child can is shown to the parents on their own page (eltern/eltern.js), never on a place.

import { state } from "../engine/app.js";
import { store } from "../engine/store.js";
import * as profiles from "../engine/profiles.js";
import { shared as T, num, helpers } from "../engine/i18n.js";
import { href } from "../engine/router.js";
import { el, button, dots, wait, shake } from "../engine/ui/parts.js";
import { topbar } from "../engine/ui/topbar.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as S from "./skills.js";
import { mountFigures, figure } from "./figures.js";
import { fitScene } from "./fit.js";

export const w = (n) => helpers.w(n);
export const W = (n) => helpers.big(helpers.w(n));
export const topFor = (n) => (n <= 5 ? 5 : 10);

/** The numbers each place asks, as [first, how many]: fixed keys under its slot. Places not listed ask none. */
const NUMBERS = { apfelbaum: [0, 11], spielplatz: [1, 10], wiese: [1, 10] };
/** Places without picture cards or own controls under the scene: no slot. */
const NO_SLOT = new Set(["apfelbaum", "bach"]);

export function setup(root, { place, X, title }) {
  const key = `offen:${state.kid?.id ?? "guest"}`;
  const rec = S.valid(store.get(key, null));
  const save = () => store.set(key, rec);
  voice.aloud = profiles.readAloud(state.kid, "vorschule");
  mountFigures();

  const starBox = el("span", "offen-stars");
  const starNum = el("b", "", num(rec.stars));
  starBox.append(figure("star"), starNum);
  starBox.setAttribute("aria-label", X.stars);
  root.append(topbar({ back: { href: href.home(), label: T.labels.home, kid: true }, middle: el("h1", "title", title), extra: [starBox] }));
  const question = el("p", "question card keep"); // its place stays while it is empty (offen.css)
  question.hidden = true;
  const caption = el("p", "caption");
  caption.setAttribute("aria-live", "polite");
  const board = el("div", "board offen");
  const scene = el("div", `offen-scene scene-${place} card`);
  const below = el("div", "offen-below fixed");
  const slot = el("div", `offen-slot slot-${place}`);
  if (!NO_SLOT.has(place)) below.append(slot);
  board.append(scene, below);
  // What is said lies over the top of the scene, so it takes no row of its own (one screen, no scrolling).
  board.prepend(caption);
  root.append(question, board);
  voice.mount({ caption, question });

  function flyStar(total) {
    const from = scene.getBoundingClientRect();
    const to = starBox.getBoundingClientRect();
    const star = el("span", "offen-fly");
    star.append(figure("star"));
    star.setAttribute("aria-hidden", "true");
    const x0 = from.left + from.width / 2 - 30;
    const y0 = from.top + from.height / 2 - 30;
    star.style.transform = `translate(${x0}px, ${y0}px) scale(0.2)`;
    document.body.append(star);
    const land = () => {
      star.remove();
      starNum.textContent = num(total);
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return land();
    requestAnimationFrame(() => {
      star.style.transform = `translate(${x0}px, ${y0}px) scale(1.4)`;
      setTimeout(() => {
        star.classList.add("going");
        star.style.transform = `translate(${to.left + 4}px, ${to.top - 6}px) scale(0.55)`;
      }, 380);
    });
    setTimeout(land, 1250);
  }


  const count = (skill, right) => {
    S.answer(rec, skill, right);
    save();
    if (right) flyStar(rec.stars);
    else starNum.textContent = num(rec.stars);
  };

  const signButton = (cls, label, sign) => {
    const b = button(cls, label);
    b.append(figure(sign, "btn-sign"));
    return b;
  };

  // ---- The fixed keys.
  const [first, many] = NUMBERS[place] ?? [0, 0];
  const numKeys = Array.from({ length: many }, () => button("btn num-btn key"));
  const label = (b, n, plain) => {
    b.setAttribute("aria-label", w(n));
    b.replaceChildren(el("b", "", num(n)));
    if (n <= 10 && !plain) b.append(dots(n));
  };
  numKeys.forEach((b, i) => label(b, first + i, place === "wiese"));
  const noKey = signButton("btn word-btn key key-no", X.no, "no");
  const okKey = signButton("btn ok key key-ok", X.yes, "ok");
  const nextKey = signButton("btn go key key-next", X.next, "next");
  noKey.dataset.item = "nein";
  okKey.dataset.item = "ja";
  const keys = el("div", `answers offen-keys${many ? " with-numbers" : ""}`);
  keys.append(...numKeys, noKey, okKey, nextKey);
  below.append(keys);
  fitScene(scene, keys);
  const allKeys = [...numKeys, noKey, okKey, nextKey];
  const idle = () => allKeys.forEach((b) => (b.disabled = true));
  idle();
  /** Makes `nodes` (keys) active until one is tapped; resolves with it. */
  const press = (nodes) =>
    new Promise((resolve) => {
      idle();
      const offs = nodes.map((b) => {
        b.disabled = false;
        const f = () => {
          if (document.body.classList.contains("listening")) return;
          offs.forEach((off) => off());
          idle();
          resolve(b);
        };
        b.addEventListener("click", f);
        return () => b.removeEventListener("click", f);
      });
    });
  /** ✓ and ✗ as the answers of a yes/no question (for askTap); their data-item is "ja" / "nein". */
  const yesNo = () => {
    okKey.setAttribute("aria-label", X.yes);
    return [okKey, noKey];
  };

  /** The number keys from..top active. When the place's keys do not reach that far (the meadow's 11 to 20),
   *  the keys show from.. for this question and their own numbers again afterwards. */
  const choose = async (top, from = 0, plain = false) => {
    const shift = from < first || top >= first + many ? from - first : 0;
    if (shift) numKeys.forEach((b, i) => label(b, first + shift + i, plain));
    const active = numKeys.filter((_, i) => first + shift + i >= from && first + shift + i <= top);
    const b = await press(active);
    if (shift) numKeys.forEach((k, i) => label(k, first + i, place === "wiese"));
    return { value: first + shift + numKeys.indexOf(b), node: b };
  };

  /** Ask a number; counts the answer for the skill. Returns whether it was right. */
  async function askNumber(text, skill, truth, top = topFor(truth), from = 0, plain = false) {
    await voice.ask(text, true, true);
    const { value, node } = await choose(top, from, plain);
    const right = value === truth;
    if (right) sound.right();
    else {
      sound.wrong();
      shake(node);
    }
    count(skill, right);
    await voice.tell(right ? X.right : X.wrong);
    return right;
  }

  /**
   * Ask by tapping: one of `nodes` (things in the scene, or picture cards below it) is the answer. Counts the
   * first tap for the skill. On a miss the right one lights up for a moment. Returns whether it was right.
   */
  async function askTap(text, skill, nodes, isRight) {
    await voice.ask(text, true, true);
    const node = await new Promise((resolve) => {
      const offs = nodes.map((n) => {
        const f = (e) => {
          e.stopPropagation();
          if (document.body.classList.contains("listening")) return;
          offs.forEach((off) => off());
          resolve(n);
        };
        n.classList.add("choosable");
        if (allKeys.includes(n)) n.disabled = false;
        n.addEventListener("click", f);
        return () => {
          n.removeEventListener("click", f);
          n.classList.remove("choosable");
          if (allKeys.includes(n)) n.disabled = true;
        };
      });
    });
    const right = isRight(node);
    if (right) sound.right();
    else {
      sound.wrong();
      shake(node);
    }
    count(skill, right);
    await voice.tell(right ? X.right : X.wrong);
    if (!right) {
      const show = nodes.filter((n) => isRight(n));
      show.forEach((n) => n.classList.add("answer"));
      await wait(1100);
      show.forEach((n) => n.classList.remove("answer"));
    }
    return right;
  }

  /** Picture cards below the scene to choose from (askTap); `make(item)` draws one card's picture. */
  const cards = (items, make, label) => {
    const box = el("div", "answers tal-cards");
    const nodes = items.map((it) => {
      const b = button("btn tal-card", label(it));
      b.append(make(it));
      b.dataset.item = typeof it === "string" ? it : JSON.stringify(it);
      box.append(b);
      return b;
    });
    slot.replaceChildren(box);
    return nodes;
  };

  /** A free first action: tap `target` `n` times (pale buds in `buds` show how many still come). */
  const tapTimes = async (text, target, n, onTap) => {
    target.classList.add("offer");
    await voice.ask(text, true, true);
    await new Promise((resolve) => {
      let k = 0;
      const f = (e) => {
        if (document.body.classList.contains("listening")) return;
        sound.tap();
        onTap(k++, e);
        if (k >= n) {
          target.removeEventListener("click", f);
          target.classList.remove("offer");
          resolve();
        }
      };
      target.addEventListener("click", f);
    });
    voice.newTask();
  };

  /** Fertig: the ✓ key; resolves when tapped. */
  const done = async () => {
    okKey.setAttribute("aria-label", X.done);
    await press([okKey]);
  };

  /** Weiter: the → key; resolves when tapped. */
  const onward = async () => {
    await press([nextKey]);
  };

  /** The owl counts along: each node lights up with its number. */
  async function countAlong(nodes, pause = 500) {
    for (let i = 0; i < nodes.length; i++) {
      nodes[i].classList.add("counted");
      nodes[i].dataset.n = num(i + 1);
      await Promise.all([voice.tell(W(i + 1)), wait(pause)]);
    }
  }

  /** "Die Eule sagt: … Stimmt das?" Ja or Nein; `truth` says whether the owl is right. */
  const askStimmt = (claim, skill, truth) => askTap(X.eule(claim), skill, yesNo(), (b) => (b.dataset.item === "ja") === truth);

  return { rec, count, scene, below: slot, caption, yesNo, askNumber, askTap, cards, tapTimes, done, onward, countAlong, signButton, askStimmt };
}
