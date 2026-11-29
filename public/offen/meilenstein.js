// What the owl says after an answer, and the moments when something was learned (asked for 29.11.). Shared by the
// pond (teich.js) and every place in the shared frame (scene.js).
//
//   - every round ends the same way at every place: the stars it earned pop up (+3), briefly;
//   - the cards below wait only a few seconds after the owl has spoken, and a tap goes on at once (29.11.: as
//     little play time as possible until everything is learned);
//   - praise changes, so it does not wear off; after two or more misses in a row a right answer praises keeping
//     at it; a miss is "Noch nicht.", with the right number named where there is one;
//   - when a skill becomes sicher for the first time, the end of the round shows it: a flower grows over the
//     scene and flies to the house (the map, where it now blooms beside the place);
//   - when that was the last skill of a place, the place gives the child its keepsake (weg.js KEEPSAKES), which
//     stays on Home; when it was the last place of all, every keepsake comes together (the end of the Tal);
//   - when today's play time is up (engine/spielzeit.js), the owl says goodbye at the end of the round and the
//     child goes back to the map, which sleeps until tomorrow.

import { el, button, wait } from "../engine/ui/parts.js";
import { num } from "../engine/i18n.js";
import { sound, celebrate } from "../engine/ui/sound.js";
import { voice } from "../engine/ui/voice.js";
import { figure } from "./figures.js";
import * as Weg from "./weg.js";
import { state } from "../engine/app.js";
import * as spielzeit from "../engine/spielzeit.js";
import { owl } from "../engine/ui/owl.js";
import { href, go } from "../engine/router.js";

export const pick = (list) => (Array.isArray(list) ? list[Math.floor(Math.random() * list.length)] : list);

/** Counts answers like skills.js answer(), and remembers what just became sicher and how the child was doing. */
export function tracker(rec, X) {
  const due = [];
  let finaleDue = false;
  let missesBefore = 0;
  let earned = 0; // stars of this round
  return {
    /** Call around S.answer: `answer` is that call. */
    count(skill, right, answer) {
      const was = !!rec.skills[skill]?.wasSure;
      missesBefore = rec.wrongRow;
      const allBefore = Weg.allMastered(rec);
      answer();
      if (!allBefore && Weg.allMastered(rec)) finaleDue = true;
      if (right) earned++;
      if (!was && rec.skills[skill]?.wasSure && !due.includes(skill)) due.push(skill);
    },
    /** The sentence after an answer. `word`: the right number as a word, when a number was asked. */
    said(right, word = null) {
      if (right) return pick(missesBefore >= 2 ? X.effort : X.praise);
      return word != null && X.wrongIs ? X.wrongIs(word) : X.wrong;
    },
    /** At the end of a round: show what was learned in it. */
    async play(scene) {
      const stars = earned;
      earned = 0;
      const end = finaleDue;
      finaleDue = false;
      if (!due.length && !end) return roundStars(scene, stars);
      if (due.length) {
        const skills = due.splice(0);
        const places = [...new Set(skills.flatMap((k) => Weg.doneWith(rec, k)))];
        await bloom(scene, X);
        for (const p of places) await gift(p, X);
      }
      // The last week's check passed: every skill gemeistert, every keepsake together, and the owl lets the child
      // go (review, 29.11.: before, this came when everything was only sicher once).
      if (end) await finale(X);
    },
  };
}

/** The same short end of a round at every place: the stars it earned pop up over the scene. */
async function roundStars(scene, n) {
  if (!n) return;
  const r = scene.getBoundingClientRect();
  const b = el("span", "weg-round");
  b.append(figure("star"), el("b", "", `+${num(n)}`));
  b.setAttribute("aria-hidden", "true");
  b.style.left = `${r.left + r.width / 2}px`;
  b.style.top = `${r.top + r.height / 2}px`;
  document.body.append(b);
  sound.tap();
  await wait(600);
  b.remove();
}

/** A flower grows over the scene, then flies to the house in the top bar. */
async function bloom(scene, X) {
  voice.newTask();
  sound.right();
  celebrate(30);
  const from = scene.getBoundingClientRect();
  const home = document.querySelector(".topbar .who, .topbar .icon-btn");
  const f = el("span", "weg-bloom");
  f.append(figure("blume"));
  f.setAttribute("aria-hidden", "true");
  const x0 = from.left + from.width / 2 - 45;
  const y0 = from.top + from.height / 2 - 45;
  f.style.transform = `translate(${x0}px, ${y0}px) scale(0.2)`;
  document.body.append(f);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  requestAnimationFrame(() => (f.style.transform = `translate(${x0}px, ${y0}px) scale(1.5)`));
  await voice.tell(pick(X.weg.learned));
  await wait(400);
  if (home && !still) {
    const to = home.getBoundingClientRect();
    f.classList.add("going");
    f.style.transform = `translate(${to.left + to.width / 2 - 45}px, ${to.top + to.height / 2 - 45}px) scale(0.3)`;
    await wait(800);
  }
  f.remove();
}

/** The keepsake of a place: a card over everything, until tapped (or after a while). */
async function gift(place, X) {
  voice.newTask();
  sound.applause?.();
  celebrate(70);
  const card = button("weg-gift", X.weg.weiter);
  const disc = el("span", "weg-gift-disc");
  disc.append(figure(Weg.KEEPSAKES[place]));
  const text = X.weg.placeDone(X.weg.at[place]);
  card.append(disc, el("span", "weg-gift-text", text), el("span", "weg-gift-go", X.weg.weiter));
  document.body.append(card);
  card.focus?.();
  const tapped = new Promise((resolve) => card.addEventListener("click", resolve, { once: true }));
  await voice.tell(text);
  await Promise.race([tapped, wait(4000)]);
  card.remove();
}

/** Everything is learned: all keepsakes in a ring, "Du kannst jetzt alles, was die Eule weiß." */
async function finale(X) {
  voice.newTask();
  sound.applause?.();
  celebrate(120);
  const card = button("weg-gift weg-finale", X.weg.weiter);
  const ring = el("span", "weg-finale-ring");
  for (const k of Object.values(Weg.KEEPSAKES)) {
    const s = el("span", "weg-schatz on");
    s.append(figure(k));
    ring.append(s);
  }
  ring.append(owl(state.kid?.hat ?? null, "weg-finale-owl"));
  card.append(ring, el("span", "weg-gift-text", X.weg.finale), el("span", "weg-gift-go", X.weg.weiter));
  document.body.append(card);
  const tapped = new Promise((resolve) => card.addEventListener("click", resolve, { once: true }));
  await voice.tell(X.weg.finale);
  await Promise.race([tapped, wait(6000)]);
  card.remove();
}

/** At the end of a round: when today's play time is up, the owl says goodbye and the child goes Home. Returns
 *  whether it did. `X`: the texts of offen/lang. */
export async function bedtime(X) {
  if (!spielzeit.isUp(state.kid)) return false;
  voice.newTask();
  const card = button("weg-gift weg-bye", X.zeit.home);
  const disc = el("span", "weg-gift-disc weg-bye-disc");
  disc.append(owl(state.kid?.hat ?? null, "weg-bye-owl"), el("span", "weg-bye-z", "z z z"));
  card.append(disc, el("span", "weg-gift-text", X.zeit.bye), el("span", "weg-gift-go", X.zeit.home));
  document.body.append(card);
  const tapped = new Promise((resolve) => card.addEventListener("click", resolve, { once: true }));
  await voice.tell(X.zeit.bye);
  await Promise.race([tapped, wait(9000)]);
  card.remove();
  go(href.home());
  return true;
}
