// The picnic (#/picknick): the pond's run (teich.js) with everyday things, asked for 29.11. as a simpler setting
// for the same sequence of events. Two plates, biscuits, a bowl, a biscuit tin and a napkin. It shares the pond's
// progress, questions and catalogue; only what the child sees, hears and is told changes. A preview beside the
// pond: not on the map yet.

import { render as teich } from "./teich.js";

export const render = (root, route) => teich(root, route, "picknick");
