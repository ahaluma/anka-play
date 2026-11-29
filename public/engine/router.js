// The routes after "#", one page for everything:
//
//   #/            Home: who plays, the doors to the pond and the memory world (engine/ui/home.js)
//   #/eltern      for parents: what each child can, the children, the language, backup, privacy (eltern/eltern.js);
//                 #/eltern?kind=<id> shows that child's progress ("guest": the guest's)
//   #/teich       the picnic (offen/teich.js; the pond until 29.11., its id and the child's progress stay "teich");
//                 #/picknick leads there too
//   #/apfelbaum   leads to the picnic (the apple tree left the map on 29.11.; its sharing is the picnic's)
//   #/wiese, #/hasenhaus, #/waldrand, #/huette, #/huegel, #/werkstatt, #/garten, #/bach, #/spielplatz   the newer places (offen/<id>.js);
//                 #/himmel, the sky that became part of the meadow, leads to #/wiese; #/bau, the burrow that
//                 became part of the pond, to #/teich; #/nester to #/waldrand;
//                 #/pfuetze to #/huegel
//   #/memory-zahlen  the memory world: tables zahlen, formen, rechnen (memory/memory.js)
// Every place links to two others of its world (offen/places.js).

/** The places of the open Tal, each its own screen (offen/places.js links them in a ring). */
export const TAL = ["teich", "wiese", "hasenhaus", "waldrand", "huette", "huegel", "werkstatt", "garten", "bach", "spielplatz"];

export function parse(hash = location.hash) {
  const [path, query = ""] = hash.replace(/^#\/?/, "").split("?");
  const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  const q = Object.fromEntries(new URLSearchParams(query));
  if (TAL.includes(parts[0])) return { screen: parts[0], q };
  if (parts[0] === "picknick") return { screen: "teich", q };
  // The apple tree left the map on 29.11.; its sharing is the picnic's now.
  if (parts[0] === "apfelbaum") return { screen: "teich", q };
  if (parts[0] === "eltern") return { screen: "eltern", q };
  if (parts[0] === "himmel") return { screen: "wiese", q };
  if (parts[0] === "bau") return { screen: "teich", q };
  if (parts[0] === "nester") return { screen: "waldrand", q };
  if (parts[0] === "pfuetze") return { screen: "huegel", q };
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
