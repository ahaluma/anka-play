// The places of the open Tal and their portals. Design rule (28.11.): every place has a direct link to exactly
// two other places, and beside each portal stands a small picture of the place it leads to (next to the portal
// to the pond, a little pond). The links go both ways, so the places form a ring the child can walk around.
// tools/check-offen.mjs checks both rules.

export const PLACES = [
  // Four places since 29.11. (decided: every maths skill meant for preschool children at one of them; the hopscotch,
  // the beads, the hill, the stream, the hare's house and the workshop left the map, their skills move into these
  // four). The ring goes round the memory table in the middle of the map.
  { id: "teich", links: ["wippe", "perlen"] },
  // The bead string since 30.11., between the picnic and the playground.
  { id: "perlen", links: ["teich", "spielplatz"] },
  { id: "spielplatz", links: ["perlen", "tierhaus"] },
  // The animal house since 30.11., between the playground and the hut.
  { id: "tierhaus", links: ["spielplatz", "huette"] },
  // The building blocks since 30.11. (the plan "Orte nach Fragenkatalog": many small places with an easy setup).
  { id: "huette", links: ["tierhaus", "malbrett"] },
  // The drawing boards since 30.11., between the hut and the owl's room.
  { id: "malbrett", links: ["huette", "zimmer"] },
  // The owl's room since 30.11., between the drawing boards and the building blocks.
  { id: "zimmer", links: ["malbrett", "bauklotz"] },
  { id: "bauklotz", links: ["zimmer", "rampe"] },
  // The ramp since 30.11., between the building blocks and the garden.
  { id: "rampe", links: ["bauklotz", "garten"] },
  { id: "garten", links: ["rampe", "bach"] },
  // The sticks by the stream since 30.11., between the garden and the picnic.
  { id: "bach", links: ["garten", "wippe"] },
  // The seesaw since 30.11., between the stream and the picnic.
  { id: "wippe", links: ["bach", "teich"] },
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
