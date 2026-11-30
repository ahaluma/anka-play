// The GameRuns of the open Tal. A run is one sequence of questions at a place: an ordered list of positions,
// and for each position the questions of the catalogue (questions.js) that fit there. The owl (owl.js) picks a
// question per position, or skips the position; a run does not have to fill every position.
//
//   start      how the frogs come onto the pads (owl.js placement): free, a given number, shared fairly
//   positions  in order; `most` = how many questions of this position at most in one run
//   min, max   questions per run (start not counted): long sequences, but not overdone

export const RUNS = {
  teich: {
    place: "teich",
    start: ["frei", "legen", "verteilen"],
    positions: [
      { id: "merken", questions: ["maske"], most: 1 },
      { id: "zaehlen", questions: ["wie-viele", "eule-zaehlt"], most: 2 },
      { id: "zusammen", questions: ["zusammen"], most: 1 },
      { id: "vergleichen", questions: ["gleich-viele", "zeig-mehr", "zeig-weniger", "mehr-sagt"], most: 3 },
      // Making both plates the same comes before one more or one fewer: the owl puts a biscuit on or eats one, so
      // afterwards the number is odd and could not be shared fairly any more (found in the review, 29.11.).
      { id: "gerecht", questions: ["mach-gerecht"], most: 1 },
      // Into the tin before one more or one fewer, too: with five or ten biscuits on both plates the friends of 5
      // and 10 can be asked, and a biscuit put on or eaten would change that number (review, 29.11.).
      { id: "verstecken", questions: ["im-bau"], most: 1 },
      // One more or one fewer, in a new order each run, so "one fewer" comes as often as "one more".
      { id: "veraendern", questions: ["einer-dazu", "einer-weg", "vorher-dazu"], most: 1, shuffle: true },
    ],
    min: 3,
    max: 6,
    // Too many questions: the first positions stay (counting comes early, while the child has just seen the frogs).
    cut: "first",
  },
};
