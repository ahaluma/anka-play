// The apple tree of the open Tal (#/apfelbaum). In the first round of a visit the child taps the bare crown and
// apples grow, one per tap, until the tree is full: nothing to get wrong; in later rounds they grow by themselves
// (29.11.: no play time that does not help learning).
// "Wie viele Äpfel hängen auf dem Baum?" comes first, every round while counting is practised, then about every
// third round. Then the child picks as many as the owl says (or the wind shakes them down, announced first), then:
// "Wie viele hängen noch?" One more falls in the wind: "Wie viele sind jetzt im Korb?" Once sharing fairly is
// sicher at the pond, hares come (announced) and the picked apples are shared: "Gib jedem Hasen gleich viele!",
// later with a rest: "Wie viele bleiben übrig?". Very easy at first: two or three apples, pick one. The world
// (apfel.js) changes only through events; the screen draws its state.

import { textsIn, num } from "../engine/i18n.js";
import { el, button, wait } from "../engine/ui/parts.js";
import { voice } from "../engine/ui/voice.js";
import { sound } from "../engine/ui/sound.js";
import * as A from "./apfel.js";
import { figure } from "./figures.js";
import { setup, w } from "./scene.js";

export async function render(root) {
  const X = await textsIn(new URL("./lang/", import.meta.url));
  const Y = X.apfel;
  const S = setup(root, { place: "apfelbaum", X, title: Y.title });
  const { rec, count, scene, askNumber, askStimmt, done, onward, countAlong } = S;

  const world = A.create();
  const send = (e) => world.send(e);
  const crown = el("div", "apfel-crown");
  const treeSign = el("span", "offen-sign", "?");
  const tree = el("div", "apfel-tree");
  tree.append(el("span", "apfel-trunk"), crown, treeSign);
  const ground = el("div", "apfel-ground");
  const basket = el("div", "apfel-basket");
  basket.setAttribute("aria-label", Y.basket);
  const hares = el("div", "apfel-hares");
  ground.append(basket, hares);
  scene.append(tree, ground);

  let mode = "wait"; // wait | grow | pick | share
  const apple = (cls, label, onTap) => {
    const b = onTap ? button(`apfel-apple ${cls}`, label) : el("span", `apfel-apple ${cls}`);
    b.append(figure("apple"));
    if (onTap)
      b.addEventListener("click", () => {
        if (document.body.classList.contains("listening")) return;
        onTap();
      });
    return b;
  };
  const tapped = (e) => () => {
    if (send(e)) {
      sound.tap();
      draw();
    }
  };

  // Growing: every tap on the crown lets one apple grow, until the owl's number is reached. The crown bobs while
  // it waits for taps, so no words are needed.
  // Pale apple buds show how many still grow, so the child sees that tapping goes on and when it is done.
  let onGrow = null;
  let growTo = 0;
  let firstRound = true;
  crown.addEventListener("click", () => {
    if (mode !== "grow" || document.body.classList.contains("listening")) return;
    onGrow?.();
  });

  function draw() {
    const s = world.state;
    crown.classList.toggle("offer", mode === "grow");
    crown.replaceChildren();
    for (let i = 0; i < s.tree; i++) crown.append(apple("on-tree", Y.apple, mode === "pick" ? tapped({ type: "pflueck" }) : null));
    if (mode === "grow") for (let i = s.tree; i < growTo; i++) crown.append(apple(`bud${i === s.tree ? " next" : ""}`, Y.apple, null));
    basket.replaceChildren(el("span", "apfel-basket-bowl"));
    const inBasket = el("div", "apfel-pile");
    for (let i = 0; i < s.basket; i++) inBasket.append(apple("", Y.apple, mode === "pick" ? tapped({ type: "zurueck" }) : null));
    basket.append(inBasket);
    hares.replaceChildren();
    s.hares.forEach((h, i) => {
      const box = mode === "share" ? button("apfel-hare", Y.hare) : el("div", "apfel-hare");
      if (mode === "share")
        box.addEventListener("click", (e) => {
          if (document.body.classList.contains("listening")) return;
          if (e.target.closest(".apfel-apple")) return;
          tapped({ type: "gib", to: i })();
        });
      box.classList.toggle("tappable", mode === "share");
      const face = el("span", "apfel-hare-face");
      face.append(figure("hare"));
      const pile = el("div", "apfel-pile");
      for (let k = 0; k < h; k++) pile.append(apple("", Y.apple, mode === "share" ? tapped({ type: "nimm", from: i }) : null));
      box.append(face, pile);
      hares.append(box);
    });
    hares.hidden = !s.hares.length;
  }

  const step = async () => {
    sound.tap();
    draw();
    await wait(550);
  };

  /** "Pflück vier Äpfel." The child picks, then Fertig; on a miss the owl puts it right. */
  async function pickApples(p) {
    mode = "pick";
    draw();
    await voice.ask(Y.pick(p.pick, w(p.pick)), true, true);
    await done();
    mode = "wait";
    draw();
    const right = world.state.basket === p.pick;
    right ? sound.right() : sound.wrong();
    count("legen", right);
    await voice.tell(S.said(right));
    if (!right) {
      while (world.state.basket !== p.pick) {
        send({ type: world.state.basket > p.pick ? "zurueck" : "pflueck" });
        await step();
      }
    }
  }

  async function event() {
    voice.newTask();
    const p = A.plan(rec);
    treeSign.textContent = "?";
    treeSign.classList.remove("known");
    scene.classList.remove("bye");
    // The bare tree: the child taps, the apples grow. No question, no wrong answer; a short instruction says what
    // to do (asked for 28.11.: the bobbing alone did not carry it).
    send({ type: "leer" });
    growTo = p.n;
    if (firstRound) {
      // The first round of a visit: the child taps, the apples grow (nothing to get wrong).
      mode = "grow";
      draw();
      // Said at each bare tree, once (28.11.: once per new start, not per tap).
      const asked = voice.ask(Y.grow, true, true);
      await new Promise((resolve) => {
        onGrow = () => {
          if (world.state.tree >= p.n || !send({ type: "wachs" })) return;
          sound.tap();
          draw();
          crown.querySelectorAll(".on-tree")[world.state.tree - 1]?.classList.add("pop");
          if (world.state.tree >= p.n) asked.then(resolve);
        };
      });
    } else {
      // Later rounds: the apples grow by themselves, quickly (the main goal: no play time that does not help
      // learning, 29.11.).
      mode = "wait";
      while (world.state.tree < p.n && send({ type: "wachs" })) {
        sound.tap();
        draw();
        crown.querySelectorAll(".on-tree")[world.state.tree - 1]?.classList.add("pop");
        await wait(180);
      }
    }
    firstRound = false;
    onGrow = null;
    voice.newTask();
    mode = "wait";
    draw();
    await wait(400);

    // The GameRun of the tree (apfel.js RUN), planned by the one owl of every place: each step is a question of
    // the catalogue, or a scene step (the wind). Answers are read from the world as it is now.
    const pile = () => [...basket.querySelectorAll(".apfel-apple")];
    const countAt = async (node, text, skill, k, nodes, top) => {
      voice.newTask();
      node.classList.add("asked");
      if (!(await askNumber(text, skill, k, top))) await countAlong(nodes());
      node.classList.remove("asked");
    };
    const fallOne = async () => {
      send({ type: "pflueck" });
      sound.tap();
      draw();
      basket.querySelector(".apfel-pile")?.lastChild?.classList.add("fall");
      treeSign.textContent = num(world.state.tree);
    };
    const STEP = {
      "am-baum": async ({ skill, p: q }) => {
        const k = world.state.tree;
        crown.classList.add("asked");
        const ok = q.sagt === null ? await askNumber(Y.first, skill, k) : await askStimmt(Y.sagt(q.sagt, w(q.sagt)), skill, q.sagt === k);
        if (!ok || (q.sagt !== null && q.sagt !== k)) await countAlong([...crown.children]);
        crown.classList.remove("asked");
        treeSign.textContent = num(k);
        treeSign.classList.add("known");
        await wait(500);
        treeSign.textContent = "?";
        treeSign.classList.remove("known");
      },
      pflueck: ({ p: q }) => pickApples({ pick: q.k }),
      // The apples fall into the basket by themselves, one after the other (announced first, 28.11.).
      wind: async ({ p: q }) => {
        await voice.tell(Y.wind);
        for (let i = 0; i < q.k; i++) {
          await fallOne();
          await wait(400);
        }
      },
      "im-korb": ({ skill }) => countAt(basket, Y.inBasket, skill, world.state.basket, pile),
      noch: async ({ skill }) => {
        await countAt(crown, Y.left, skill, world.state.tree, () => [...crown.children]);
        treeSign.textContent = num(world.state.tree);
        treeSign.classList.add("known");
      },
      // One more apple falls (announced): "Wie viele Äpfel sind jetzt im Korb?"
      "einer-faellt": async ({ skill }) => {
        await voice.tell(Y.wind);
        await fallOne();
        await wait(700);
        await countAt(basket, Y.basketNow, skill, world.state.basket, pile);
      },
      // Hares come: "Gib jedem Hasen gleich viele!"
      teilen: async ({ skill, p: sh }) => {
        await voice.tell(Y.hares(sh.hares));
        send({ type: "hasen", n: sh.hares });
        draw();
        await wait(700);
        if (!skill) {
          // Sharing is gemeistert: the owl shares, one apple to each hare in turn (a scene step, no question).
          for (let i = 0; world.state.basket >= world.state.hares.length; i = (i + 1) % world.state.hares.length) {
            send({ type: "gib", to: i });
            await step();
          }
          return;
        }
        mode = "share";
        draw();
        await voice.ask(Y.share, true, true);
        if (sh.rest) await voice.ask(Y.shareRest, true);
        await done();
        mode = "wait";
        draw();
        const fair = A.fair(world.state);
        fair ? sound.right() : sound.wrong();
        count("teilen", fair);
        await voice.tell(S.said(fair));
        if (fair) return;
        // The owl shares again, one apple to each hare in turn.
        for (let i = 0; i < world.state.hares.length; i++)
          while (world.state.hares[i] > 0) {
            send({ type: "nimm", from: i });
            await step();
          }
        let i = 0;
        while (world.state.basket >= world.state.hares.length) {
          send({ type: "gib", to: i });
          i = (i + 1) % world.state.hares.length;
          await step();
        }
      },
      rest: ({ skill }) => countAt(basket, Y.rest, skill, world.state.basket, pile, Math.max(3, world.state.basket)),
      jeder: ({ skill }) => countAt(hares, Y.each, skill, world.state.hares[0], () => [...hares.firstChild.querySelectorAll(".apfel-apple")]),
    };
    for (const st of p.steps) {
      voice.newTask();
      await STEP[st.q.id](st);
    }
    treeSign.textContent = num(world.state.tree);
    treeSign.classList.add("known");

    voice.newTask();
    scene.classList.add("bye");
    await wait(700);
    await onward();
    return event();
  }

  event().catch(() => {});
  return () => {
    voice.clear();
    document.querySelectorAll(".offen-fly").forEach((g) => g.remove());
  };
}
