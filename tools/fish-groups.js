// Each fish's group and the state of each of its ratings, as JSON on
// standard output: {"<slug>": {"group": "yes-if", "states": ["best", ...]}},
// states in the order of its ratings. Reads sustainability entries as a
// JSON list on standard input. tools/check-foods.py runs this (the
// grouping rule lives in assets/verdict.js, which Python cannot run).
//
// usage: node tools/fish-groups.js < entries.json
"use strict";
const fs = require("fs");
const V = require("../assets/verdict.js");

const out = {};
for (const entry of JSON.parse(fs.readFileSync(0, "utf8"))) {
  out[entry.slug] = { group: V.fishGroup(entry), states: entry.ratings.map(V.ratingState) };
}
process.stdout.write(JSON.stringify(out));
