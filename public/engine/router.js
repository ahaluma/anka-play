// The routes after "#", one page for everything:
//
//   #/            Home: who plays, the doors to the pond and the memory world (engine/ui/home.js)
//   #/eltern      for parents: what each child can, the children, the language, backup, privacy (eltern/eltern.js);
//                 #/eltern?kind=<id> shows that child's progress ("guest": the guest's)
//   #/teich       the picnic (offen/teich.js; the pond until 29.11., its id and the child's progress stay "teich");
//                 #/picknick leads there too
//   #/apfelbaum   leads to the picnic (the apple tree left the map on 29.11.; its sharing is the picnic's)
//   #/huette, #/garten, #/spielplatz   the other places (offen/<id>.js); #/bau, the burrow that became part of
//                 the pond, leads to #/teich. The six places that left the map on 29.11. (wiese, hasenhaus, waldrand,
//                 huegel, werkstatt, bach, and their old names himmel, nester, pfuetze) lead Home; since the building
//                 site (#/baustelle, 29.11.) took over their space, shapes and sizes, huegel, werkstatt, bach and
//                 pfuetze lead there.
//   #/memory-zahlen  the memory world: tables zahlen, formen, rechnen (memory/memory.js)
// Every place links to two others of its world (offen/places.js).

/** The places of the open Tal, each its own screen (offen/places.js links them in a ring). */
// Five places since 29.11. (the building site came with the plan "Orte nach Fragenkatalog"): every maths skill
// meant for preschool children is learned at one of them.
export const TAL = ["teich", "huette", "garten", "spielplatz", "baustelle"];

export function parse(hash = location.hash) {
  const [path, query = ""] = hash.replace(/^#\/?/, "").split("?");
  const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  const q = Object.fromEntries(new URLSearchParams(query));
  if (TAL.includes(parts[0])) return { screen: parts[0], q };
  if (parts[0] === "picknick") return { screen: "teich", q };
  // The apple tree left the map on 29.11.; its sharing is the picnic's now.
  if (parts[0] === "apfelbaum") return { screen: "teich", q };
  if (parts[0] === "eltern") return { screen: "eltern", q };
  if (parts[0] === "bau") return { screen: "teich", q };
  if (["huegel", "werkstatt", "bach", "pfuetze"].includes(parts[0])) return { screen: "baustelle", q };
  const mem = /^memory-(zahlen|formen|rechnen|original)$/.exec(parts[0] ?? "");
  if (mem) return { screen: "memory", table: mem[1], q };
  return { screen: "home", q };
}

export const go = (hash) => {
  if (location.hash === hash) window.dispatchEvent(new HashChangeEvent("hashchange"));
  else location.hash = hash;
};

export const href = {
  home: () => "#/",
  teich: () => "#/teich",
  memory: (table = "zahlen") => `#/memory-${table}`,
  parents: (kid) => (kid ? `#/eltern?kind=${encodeURIComponent(kid)}` : "#/eltern"),
};
