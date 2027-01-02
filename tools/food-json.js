// One JSON file per food and never-food, /foods/<slug>.json: the food's
// own data as the site shows it (tools/shown.js), plus what the build day's bake says
// about it (the verdict, the date line, its season in months, each
// ring's own line) and the day that was true for. A fish's file also has
// its second verdict, from sustainability.yml. A never-food reads NEVER
// with its line. Written into the built site after Jekyll, from
// the data and _data/baked.json, so the verdict is the bake's and never
// recomputed; tools/build.sh and the deploy run it. The Source data page
// says what the fields mean.
//
// usage: node tools/food-json.js [<site dir>]   (default _site)
"use strict";
const fs = require("fs");
const path = require("path");
const { loadYaml } = require("./yaml.js");
const { shownFoods } = require("./shown.js");

const ROOT = path.resolve(__dirname, "..");
const DATA = path.join(ROOT, "_data");

// The file for one food: its data, a fish's second verdict under
// `sustainability` (`s` is its entry), then the bake's answer under `asOf`.
function foodFile(food, baked, s) {
  const b = baked.foods[food.slug] || {};
  const out = Object.assign({}, food);
  if (s) out.sustainability = { group: b.sustainability.group, word: s.word, lines: s.lines, edition: s.as_of };
  out.asOf = {
    date: baked.asof,
    week: baked.week,
    verdict: b.verdict || null,
    line: b.line || "",
    season: b.season === undefined ? null : b.season,
    rings: (b.rings || []).map((i) => ({ index: i, name: (food.varieties || [])[i] ? (food.varieties[i].name || "") : "", line: (b.ringLines || [])[i] || "" }))
  };
  return out;
}

function writeAll(dir) {
  const foods = shownFoods(loadYaml(path.join(DATA, "foods.yml")));
  const never = fs.existsSync(path.join(DATA, "never.yml")) ? loadYaml(path.join(DATA, "never.yml")) : [];
  const rated = Object.fromEntries(loadYaml(path.join(DATA, "sustainability.yml")).map((s) => [s.slug, s]));
  const baked = JSON.parse(fs.readFileSync(path.join(DATA, "baked.json"), "utf8"));
  const out = path.join(dir, "foods");
  fs.mkdirSync(out, { recursive: true });
  let n = 0;
  for (const food of foods) {
    fs.writeFileSync(path.join(out, food.slug + ".json"), JSON.stringify(foodFile(food, baked, rated[food.slug]), null, 1) + "\n");
    n++;
  }
  for (const item of never) {
    const file = Object.assign({ never: true }, item, { asOf: { date: baked.asof, week: baked.week, verdict: "NEVER", line: item.line, season: null, rings: [] } });
    fs.writeFileSync(path.join(out, item.slug + ".json"), JSON.stringify(file, null, 1) + "\n");
    n++;
  }
  return n;
}

if (require.main === module) {
  const dir = process.argv[2] || "_site";
  if (!fs.existsSync(path.join(DATA, "baked.json"))) {
    console.error("food-json.js: no _data/baked.json: run node tools/bake.js first");
    process.exit(1);
  }
  const n = writeAll(dir);
  console.log("wrote " + n + " food files into " + path.join(dir, "foods"));
}

module.exports = { foodFile, writeAll };
