// One screen, no scrolling (asked for 29.11., important for the preschool places). From the top: the instruction
// box, the scene, and at the bottom of the screen the slot and the keys. Everything but the scene has a fixed
// size, so the scene takes the room between: it stretches to fill it (more room for the play field), and when its
// picture is too tall for it, the picture is zoomed down just as far as needed (never below MIN). Every part keeps
// its place.

const MIN = 0.45;

/** Lets `scene` fill the room above `below` (slot and keys), zoomed down if needed. Returns a function that stops it. */
export function fitScene(scene, below) {
  scene.classList.add("fits");
  let z = 1;
  let queued = false;
  let started = false;
  const apply = () => {
    queued = false;
    if (!scene.isConnected) return;
    // The picture's own height: measured unzoomed and unstretched, for a moment.
    scene.style.zoom = "";
    scene.style.flex = "none";
    const h = scene.getBoundingClientRect().height;
    scene.style.flex = "";
    if (!h) return void (scene.style.zoom = z === 1 ? "" : String(z));
    const board = scene.parentElement;
    const app = board.parentElement;
    const gap = parseFloat(getComputedStyle(board).rowGap) || 0;
    const pad = parseFloat(getComputedStyle(app).paddingBottom) || 0;
    const top = scene.getBoundingClientRect().top + scrollY;
    const room = innerHeight - top - gap - below.getBoundingClientRect().height - pad;
    z = Math.max(MIN, Math.min(1, room / h));
    scene.style.zoom = z > 0.99 ? "" : String(z);
    // Some pictures do not shrink quite in step with the zoom (borders, rows of a fixed size): if the keys still
    // stick out below the screen, zoom down by what is missing.
    for (let i = 0; i < 4; i++) {
      const over = below.getBoundingClientRect().bottom + scrollY + pad - innerHeight;
      if (over < 0.5 || z <= MIN) break;
      const now = scene.getBoundingClientRect().height;
      z = Math.max(MIN, z * ((now - over - 1) / now));
      scene.style.zoom = String(z);
    }
  };
  const later = () => {
    if (!scene.isConnected && started) return stop();
    if (queued) return;
    queued = true;
    requestAnimationFrame(apply);
  };
  const ro = new ResizeObserver(later);
  const stop = () => {
    ro.disconnect();
    removeEventListener("resize", later);
  };
  ro.observe(scene);
  ro.observe(below);
  addEventListener("resize", later);
  later();
  started = true;
  return stop;
}

/** The instruction box at the top: one box, three lines high, for everything said: the question of the task, and
 *  under it what the owl says now ("Richtig!", counting, ...). It keeps its size, empty or full. */
export function anweisung(question, caption) {
  const box = document.createElement("div");
  box.className = "anweisung card";
  box.append(question, caption);
  return box;
}

/** Keys for small hands (29.11.): a tap on a faded key, or beside the keys, makes the keys that can be pressed now hop once,
 *  so a small child sees where to tap instead of thinking the game is broken. */
export function hintOnIdle(keys) {
  keys.addEventListener("pointerdown", (e) => {
    const t = e.target.closest?.("button");
    if (t && !t.disabled) return;
    const live = [...keys.querySelectorAll("button:not(:disabled)")];
    live.forEach((b) => {
      b.classList.remove("hop");
      void b.offsetWidth;
      b.classList.add("hop");
    });
  });
}
