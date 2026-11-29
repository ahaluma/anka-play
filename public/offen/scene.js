// The frame every new place of the open Tal shares (wiese.js, huette.js, ...): the top bar with the stars, the
// question and caption, the board and the answers below it. No portals at the bottom any more (asked for 29.11., to
// save room): the way to another place is the map on Home, the house at the top left.
// Every answer has a fixed place (asked for 29.11., first at the pond): under the scene a slot of fixed height for
// the place's picture cards and own controls, and under it the keys, always there: the place's numbers (if it asks
// numbers) and ✗ (no), ↻ (again), ✓ (yes, or done), the round arrow between ✗ and ✓ as a buffer. A step only makes the keys it needs active; the others stay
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
import { fitScene, anweisung, hintOnIdle } from "./fit.js";
import { SLOTS, numbersFor, secondTry } from "./zahlen.js";
import { tracker, bedtime } from "./meilenstein.js";

export const w = (n) => helpers.w(n);
export const W = (n) => helpers.big(helpers.w(n));
export const topFor = (n) => (n <= 5 ? 5 : 10);

/** The places that ask numbers: they get five fixed number keys (zahlen.js). */
const NUMBERS = new Set(["spielplatz", "wiese"]);
/** Places without picture cards or own controls under the scene: no slot. */
const NO_SLOT = new Set(["bach"]);

export function setup(root, { place, X, title }) {
  const key = `offen:${state.kid?.id ?? "guest"}`;
  const rec = S.valid(store.get(key, null));
  const save = () => store.set(key, rec);
  voice.aloud = profiles.readAloud(state.kid, "vorschule");
  mountFigures();
  sound.place(place); // the place's own sound on arrival (engine/ui/sound.js MOTIFS)

  const starBox = el("span", "offen-stars");
  const starNum = el("b", "", num(rec.stars));
  starBox.append(figure("star"), starNum);
  starBox.setAttribute("aria-label", X.stars);
  root.append(topbar({ back: { href: href.home(), label: T.labels.home, kid: true }, middle: el("h1", "title", title), extra: [starBox] }));
  const question = el("p", "question keep");
  question.hidden = true;
  const caption = el("p", "caption");
  caption.setAttribute("aria-live", "polite");
  const board = el("div", "board offen");
  const scene = el("div", `offen-scene scene-${place} card`);
  const below = el("div", "offen-below fixed");
  const slot = el("div", `offen-slot slot-${place}`);
  if (!NO_SLOT.has(place)) below.append(slot);
  board.append(scene, below);
  root.append(anweisung(question, caption), board);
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


  // What was learned in a round, and what the owl says after an answer (meilenstein.js).
  const track = tracker(rec, X);
  const said = (right, word) => track.said(right, word);
  const count = (skill, right) => {
    track.count(skill, right, () => S.answer(rec, skill, right));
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
  const numKeys = NUMBERS.has(place) ? Array.from({ length: SLOTS }, () => button("btn num-btn key")) : [];
  /** A number key shows `n` (dots up to ten, unless plain), or nothing while no number is asked. */
  const label = (b, n, plain) => {
    b.replaceChildren();
    if (n === null) return b.setAttribute("aria-label", "");
    b.setAttribute("aria-label", w(n));
    b.append(el("b", "", num(n)));
    if (n <= 10 && !plain) b.append(dots(n));
  };
  numKeys.forEach((b) => label(b, null));
  const noKey = signButton("btn word-btn key key-no", X.no, "no");
  const okKey = signButton("btn ok key key-ok", X.yes, "ok");
  const nextKey = signButton("btn go key key-next", X.next, "next");
  noKey.dataset.item = "nein";
  okKey.dataset.item = "ja";
  const keys = el("div", `answers offen-keys${numKeys.length ? " with-numbers" : ""}`);
  keys.append(...numKeys, noKey, okKey, nextKey);
  below.append(keys);
  hintOnIdle(keys);
  fitScene(scene, below);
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

  /** The five number keys show numbers from..top around `truth` (zahlen.js); resolves with the one tapped. */
  const choose = async (shown, plain, keep = shown) => {
    numKeys.forEach((b, i) => label(b, i < shown.length && keep.includes(shown[i]) ? shown[i] : null, plain));
    const b = await press(numKeys.filter((_, i) => keep.includes(shown[i])));
    return { value: shown[numKeys.indexOf(b)], node: b };
  };

  /**
   * Ask a number; counts the first answer for the skill. After a miss a second try (29.11.): only two keys stay,
   * the right number and the nearest other; it does not count for the skill (skills.js sees only the first
   * answer), but a child who finds it hears the praise. Returns whether the number was found, so the caller
   * only shows it (counts along) when it was not.
   */
  async function askNumber(text, skill, truth, top = topFor(truth), from = 0, plain = false) {
    await voice.ask(text, true, true);
    const shown = numbersFor(truth, from, top);
    const first = await choose(shown, plain);
    let right = first.value === truth;
    count(skill, right);
    if (right) {
      sound.right();
      await voice.tell(said(true));
    } else {
      sound.wrong();
      shake(first.node);
      const two = secondTry(shown, truth, first.value);
      if (two.length > 1) {
        await voice.tell(X.again);
        const next = await choose(shown, plain, two);
        right = next.value === truth;
        if (right) sound.right();
        else (sound.wrong(), shake(next.node));
      }
      await voice.tell(right ? said(true) : said(false, w(truth)));
    }
    numKeys.forEach((b) => label(b, null));
    return right;
  }

  /** Waits for a tap on one of `nodes`; resolves with it. */
  const tapOne = (nodes) =>
    new Promise((resolve) => {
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

  /**
   * Ask by tapping: one of `nodes` (things in the scene, or picture cards below it) is the answer. Counts the
   * first tap for the skill. After a miss among three or more, a second try (29.11.): only the right one and one
   * other can still be tapped; it does not count for the skill. If that misses too, the right one lights up for a
   * moment. Returns whether the right one was found.
   */
  async function askTap(text, skill, nodes, isRight) {
    await voice.ask(text, true, true);
    const node = await tapOne(nodes);
    let right = isRight(node);
    count(skill, right);
    if (right) {
      sound.right();
      await voice.tell(said(true));
      return true;
    }
    sound.wrong();
    shake(node);
    const others = nodes.filter((n) => n !== node && !isRight(n));
    const show = nodes.filter((n) => isRight(n));
    if (show.length && others.length) {
      const other = others[Math.floor(Math.random() * others.length)];
      const two = nodes.filter((n) => isRight(n) || n === other);
      const out = nodes.filter((n) => !two.includes(n));
      out.forEach((n) => n.classList.add("out"));
      await voice.tell(X.again);
      const next = await tapOne(two);
      out.forEach((n) => n.classList.remove("out"));
      right = isRight(next);
      if (right) {
        sound.right();
        await voice.tell(said(true));
        return true;
      }
      sound.wrong();
      shake(next);
    }
    // "Noch nicht. Schau mal, hier.": the right one lights up while the owl says it.
    show.forEach((n) => n.classList.add("answer"));
    await Promise.all([voice.tell(show.length ? X.wrongLook : X.wrong), wait(1100)]);
    show.forEach((n) => n.classList.remove("answer"));
    return false;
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
    await roundEnd();
    await press([nextKey]);
  };
  /** The end of a round: what was learned in it is shown (a flower, a keepsake), and when today's play time is
   *  up the owl says goodbye (then it never resolves: the child is on the way Home). Places that go on by
   *  themselves without the ↻ key (garden, hut) call it between their rounds. */
  const roundEnd = async () => {
    sound.place(place);
    await track.play(scene);
    if (await bedtime(X)) await new Promise(() => {});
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

  return { rec, count, said, roundEnd, scene, below: slot, caption, yesNo, askNumber, askTap, cards, tapTimes, done, onward, countAlong, signButton, askStimmt };
}
