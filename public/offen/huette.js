// The hut of the open Tal (#/huette): chance and data, as a loop. The world is simulated in huette-welt.js; this
// screen only draws it and plays its events. Marbles roll into a ball machine (seen, not said), "Dreh am Automaten!",
// the child taps the machine and one comes out by chance; it goes into the basket of its colour and piles up
// there as a column (free, cannot be wrong). After a draw, often one question: can this colour come, does it come for sure,
// which colour comes more likely, in which basket lie the most. The next draw shows what the machine
// does. Once one colour is left the round ends (maybe one last question), machine and baskets empty, new marbles.

import { textsIn } from "../engine/i18n.js";
import { el, button, wait, shake } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as Welt from "./huette-welt.js";
import { setup } from "./scene.js";

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.huette;
  const S = setup(root, { place: "huette", X, title: Y.title });
  const { rec, scene, below, askTap } = S;

  const row = el("div", "hu-row");
  // A ball machine (29.11., was a glass): every ball is seen in the round globe, but the child cannot choose. Tap
  // it, the crank turns, one ball rolls out of the chute. The class stays hu-glas, the world still says glas.
  const glas = button("hu-glas", Y.jar);
  const globe = el("span", "hu-globe");
  const pile = el("span", "hu-pile");
  const base = el("span", "hu-base");
  const kurbel = el("span", "hu-kurbel");
  const schacht = el("span", "hu-schacht");
  const frage = el("span", "hu-frage"); // the asked colour: a ball with a question mark beside the machine
  globe.append(pile);
  base.append(kurbel, schacht);
  glas.append(globe, base);
  const brett = el("div", "hu-brett");
  brett.setAttribute("aria-label", Y.board);
  const cols = {};
  for (const f of Welt.FARBEN) {
    const c = button(`hu-col c-${f}`, Y.basket(f));
    c.dataset.f = f;
    cols[f] = c;
    brett.append(c);
  }
  const glasBox = el("div", "hu-glasbox");
  glasBox.append(frage, glas);
  row.append(glasBox, brett);
  scene.append(row);

  const world = Welt.create();
  const ball = (f, cls = "") => {
    const b = el("span", `hu-ball b-${f} ${cls}`.trim());
    b.setAttribute("aria-label", Y.ball(f));
    return b;
  };

  /** Send one event to the world and show it. Every change on the screen comes through here. */
  async function act(e) {
    if (!world.send(e)) return false;
    if (e.type === "einfuellen") {
      // The marbles roll in one by one, in a mixed order.
      const order = Welt.FARBEN.flatMap((f) => Array(e.kugeln[f] ?? 0).fill(f)).sort(() => Math.random() - 0.5);
      for (const f of order) {
        pile.append(ball(f, "in"));
        sound.tap();
        await wait(260);
      }
      await wait(400);
    } else if (e.type === "ziehen") {
      // The crank turns, the balls jiggle, one leaves the globe and rolls out of the chute, then into its basket.
      kurbel.classList.add("turn");
      globe.classList.add("shake");
      sound.tap();
      await wait(420);
      kurbel.classList.remove("turn");
      globe.classList.remove("shake");
      const out = [...pile.children].filter((b) => b.classList.contains(`b-${e.farbe}`)).at(-1);
      out?.classList.add("out");
      await wait(250);
      out?.remove();
      const rolling = ball(e.farbe, "rolls");
      schacht.append(rolling);
      sound.tap();
      await wait(450);
      rolling.remove();
      cols[e.farbe].append(ball(e.farbe, "lands"));
      sound.tap();
      await wait(450);
    } else if (e.type === "leeren") {
      scene.querySelectorAll(".hu-glas .hu-ball, .hu-brett .hu-ball").forEach((b) => b.classList.add("away"));
      await wait(500);
      scene.querySelectorAll(".hu-glas .hu-ball, .hu-brett .hu-ball").forEach((b) => b.remove());
    }
    return true;
  }

  /** The child's draw: tap the machine. Free, cannot be wrong. "Dreh am Automaten!" only at the first
   *  draw of a round; after that the nodding machine says it (28.11.: the same sentence every time is monotonous).
   *  The machine takes the tap even while the owl still says it (29.11.: a child taps as soon as it hears "Dreh",
   *  and a tap that does nothing reads as a broken machine); nothing else on the board can be tapped then. */
  function pull(say) {
    glas.classList.add("offer");
    if (say) voice.ask(Y.draw, true, true);
    return new Promise((resolve) => {
      const f = async () => {
        glas.removeEventListener("click", f);
        glas.classList.remove("offer");
        await act(Welt.draw(world.state));
        resolve();
      };
      glas.addEventListener("click", f);
    });
  }

  /** One question on the world as it is now. */
  async function question(st) {
    voice.newTask();
    if (st.form === "janein") {
      frage.replaceChildren(ball(st.p.farbe, "q"));
      frage.classList.add("on");
      const nodes = S.yesNo();
      await askTap(st.id === "kann" ? Y.kann(st.p.farbe) : Y.sicher(st.p.farbe), st.skill, nodes, (b) => b.dataset.item === st.answer);
      frage.classList.remove("on");
      frage.replaceChildren();
    } else if (st.form === "farbe") {
      // A marble of each colour in the machine, no words.
      const box = el("div", "answers hu-picks");
      const nodes = st.options.map((f) => {
        const b = button("btn hu-pick", Y.ball(f));
        b.dataset.f = f;
        b.append(ball(f));
        box.append(b);
        return b;
      });
      below.replaceChildren(box);
      await askTap(Y.eher, st.skill, nodes, (b) => b.dataset.f === st.answer);
    } else await askTap(Y.meiste, st.skill, Object.values(cols), (b) => b.dataset.f === st.answer);
    below.replaceChildren();
    await wait(300);
  }

  async function round() {
    voice.newTask();
    await act(Welt.pour(rec));
    let asked = 0;
    for (const st of Welt.ask(rec, world.state, "anfang")) asked++, await question(st);
    // Draw while two colours or more are in the machine; with one colour left nothing is left to chance.
    for (let first = true; Welt.open(world.state); first = false) {
      await pull(first);
      await wait(250);
      for (const st of Welt.ask(rec, world.state, "zug")) asked++, await question(st);
    }
    // A round never ends without a question: the draws were for something.
    for (const st of Welt.ask(rec, world.state, "ende", Math.random, Date.now(), !asked)) await question(st);
    voice.newTask();
    await wait(500);
    await act({ type: "leeren" });
    await wait(300);
    await S.roundEnd();
    return round();
  }

  round().catch(() => {});
  return () => {
    voice.clear();
    document.querySelectorAll(".offen-fly").forEach((g) => g.remove());
  };
}
