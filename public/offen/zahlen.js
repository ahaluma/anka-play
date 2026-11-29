// The number keys of the preschool places (asked for 29.11.): not all the numbers, but five fixed places. The game
// decides which numbers stand on them for a question: a stretch of the numbers that fit, always with the right
// answer in it, placed by chance so the right one is not always in the same place. Fewer, if fewer numbers fit.

export const SLOTS = 5;

/** The numbers for one question, in order: `truth` is always among them, all within from..top. */
export function numbersFor(truth, from, top, rnd = Math.random) {
  const n = Math.min(SLOTS, top - from + 1);
  const lo = Math.max(from, truth - (n - 1));
  const hi = Math.min(truth, top - (n - 1));
  const start = lo + Math.floor(rnd() * (hi - lo + 1));
  return Array.from({ length: n }, (_, i) => start + i);
}

/** The second try after a miss (29.11.): of the numbers `shown`, two stay, the right one and one more that the
 *  child has not tapped yet, the nearest to the right one (of two as near, one by chance, so the right one is
 *  not always the bigger). In the order of `shown`, so each keeps its key. */
export function secondTry(shown, truth, picked, rnd = Math.random) {
  const left = shown.filter((n) => n !== truth && n !== picked);
  if (!left.length) return [truth];
  const near = Math.min(...left.map((n) => Math.abs(n - truth)));
  const best = left.filter((n) => Math.abs(n - truth) === near);
  const other = best[Math.floor(rnd() * best.length)];
  return shown.filter((n) => n === truth || n === other);
}
