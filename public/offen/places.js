// The places of the open Tal and their portals. Design rule (28.11.): every place has a direct link to exactly
// two other places, and beside each portal stands a small picture of the place it leads to (next to the portal
// to the pond, a little pond). The links go both ways, so the places form a ring the child can walk around.
// tools/check-offen.mjs checks both rules.

export const PLACES = [
  // The ring follows the old paths of the Tal, so related places stand side by side (decided 28.11.):
  // Teich, Wiese, Hasenhaus, Waldrand, Hütte, Hügel, Werkstatt, Garten, Bach, Spielplatz, and back to the pond. The sky became
  // part of the meadow (#/himmel leads there), the burrow part of the pond (#/bau leads there), the nests part of
  // the edge of the wood (#/nester leads there), the puddle part of the hill (#/pfuetze leads there). The garden (ways and directions) stands beside the hill (where is it). The hut (chance and
  // data: marbles out of a glass, a column picture of them) stands beside the edge of the wood (sorting, with the nests).
  { id: "teich", links: ["spielplatz", "wiese"] },
  { id: "wiese", links: ["teich", "hasenhaus"] },
  // The hare's house (time: the day and the week) stands beside the meadow (first and then).
  { id: "hasenhaus", links: ["wiese", "waldrand"] },
  // The apple tree stood between the hare's house and the beads until 29.11.; its sharing went to the picnic.
  { id: "waldrand", links: ["hasenhaus", "huette"] },
  { id: "huette", links: ["waldrand", "huegel"] },
  { id: "huegel", links: ["huette", "werkstatt"] },
  // The workshop (solids, the same picture, copying, symmetry) stands beside the hill (looking closely).
  { id: "werkstatt", links: ["huegel", "garten"] },
  { id: "garten", links: ["werkstatt", "bach"] },
  { id: "bach", links: ["garten", "spielplatz"] },
  // The playground (amounts at a glance) stands beside the pond (counting).
  { id: "spielplatz", links: ["bach", "teich"] },
];

/** The memory world (memory/): four tables in a ring, the same rule. */
export const MEMORY_PLACES = [
  { id: "memory-zahlen", links: ["memory-original", "memory-formen"] },
  { id: "memory-formen", links: ["memory-zahlen", "memory-rechnen"] },
  { id: "memory-rechnen", links: ["memory-formen", "memory-original"] },
  { id: "memory-original", links: ["memory-rechnen", "memory-zahlen"] },
];

/** Every place of every world, by id. A portal leads only within its own world. */
export const placeById = Object.fromEntries([...PLACES, ...MEMORY_PLACES].map((p) => [p.id, p]));
