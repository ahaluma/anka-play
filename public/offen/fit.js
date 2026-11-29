// One screen, no scrolling (asked for 29.11., important for the preschool places): everything above and below the
// scene has a fixed size, so the scene is the one part that may give way. When the keys under it would end below
// the screen, the scene is zoomed down just as far as needed (never below MIN). Every part keeps its place; only the
// picture gets smaller.

const MIN = 0.45;
const MARGIN = 10;

/** Keeps `scene` small enough that `last` (the keys) ends on the screen. Returns a function that stops it. */
export function fitScene(scene, last) {
  let z = 1;
  let queued = false;
  let started = false;
  const apply = () => {
    queued = false;
    if (!scene.isConnected) return;
    const h = scene.getBoundingClientRect().height / z; // the scene's own height, unzoomed
    if (!h) return;
    const bottom = last.getBoundingClientRect().bottom + scrollY;
    const rest = bottom - h * z; // everything from the top of the page to the keys, without the scene
    const want = Math.max(MIN, Math.min(1, (innerHeight - MARGIN - rest) / h));
    if (Math.abs(want - z) < 0.01) return;
    z = want;
    scene.style.zoom = z === 1 ? "" : String(z);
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
  addEventListener("resize", later);
  later();
  started = true;
  return stop;
}
