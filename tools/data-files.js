// The two data files other sites read: /season/v2.json, every food and ring
// with its verdict and date line for all 52 weeks, and /fish/v1.json, every
// fish with its second verdict. Each is checked against the schema published
// beside it (season/v2.schema.json, fish/v1.schema.json) before it is
// written. Helen Triages keeps a copy of both.
//
// Made from the data, never the bake, so a file changes only when the data
// does. The lines are worked out for one fixed year, each from the middle of
// its week: the site's own may name a neighbouring part of a month in or
// just before a leap year.
//
// usage: node tools/data-files.js [<site dir>]   writes both (default _site)
//        node tools/data-files.js --check        checks both, writes nothing
"use strict";
const fs = require("fs");
const path = require("path");
const V = require("../assets/verdict.js");
const { loadYaml } = require("./yaml.js");
const { shownFoods } = require("./shown.js");
const { validate } = require("./schema-check.js");

const ROOT = path.resolve(__dirname, "..");
const YEAR = 2026; // followed by another common year, so no line meets a 29 February
const config = loadYaml(path.join(ROOT, "_config.yml"));
const SITE = config.url + config.baseurl;

function slugOf(name) {
  return name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
function bySlug(a, b) { return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0; }

// What both files say of any food, a never-food included.
function about(food) {
  return { slug: food.slug, name: food.name, said: V.foodSaid(food), aliases: food.aliases || [], url: `${SITE}/${food.slug}/` };
}

// A food's colours or a ring's: small text has its own where the base colour
// is too close to the background. A ring with no colour has its food's.
function colourOf(item, food) {
  const from = item.colour ? item : food;
  return { base: from.colour, on_dark: from.text_on_shed || from.colour, on_light: from.text_on_custard || from.colour };
}

function whyOf(r) { return r.store ? "storage" : r.glass ? "glasshouse" : "past_best"; }

// 52 answers, one a week, as runs of the same answer.
function runsOf(answers) {
  const runs = [];
  answers.forEach((r, i) => {
    const week = i + 1, line = V.dateLine(r, YEAR, V.midOfToday(week, YEAR));
    const why = r.verdict === "YES-ISH" ? whyOf(r) : undefined;
    const last = runs[runs.length - 1];
    if (last && last.verdict === r.verdict && last.why === why && last.line === line) last.to = week;
    else runs.push(Object.assign({ from: week, to: week, verdict: r.verdict }, why && { why }, { line }));
  });
  return runs;
}

// A food with one unnamed ring is that ring, and lists none. Beside others,
// an unnamed ring goes by the food's own name.
function ringsOf(food, weeks) {
  if (food.varieties.length === 1 && !food.varieties[0].name) return [];
  return food.varieties.map((v, i) => ({
    slug: slugOf(v.name || food.name),
    name: V.varietySaid(food, v),
    said: V.varietySaid(food, v, true),
    kind: v.ring === "region" ? "place" : "type",
    colour: colourOf(v, food),
    weeks: runsOf(weeks.map((fv) => fv.varieties[i]))
  }));
}

function seasonFile(foods, never) {
  const shown = foods.map((f) => {
    const weeks = Array.from({ length: 52 }, (_, i) => V.foodVerdict(f, i + 1));
    return Object.assign(about(f), { colour: colourOf(f, f), weeks: runsOf(weeks.map((fv) => fv.whole)), rings: ringsOf(f, weeks) });
  });
  const not = never.map((n) => Object.assign(about(n), { weeks: [{ from: 1, to: 52, verdict: "NEVER", line: n.line }], rings: [] }));
  return { version: 2, foods: shown.concat(not).sort(bySlug) };
}

function fishFile(rated, foods) {
  const food = Object.fromEntries(foods.map((f) => [f.slug, f]));
  return {
    version: 1,
    fish: rated.map((s) => Object.assign(about(food[s.slug]), {
      group: V.fishGroup(s),
      word: s.word,
      lines: s.lines.map((l) => ({ state: l.state, strong: l.strong || "", text: l.text || "" })),
      edition: s.as_of
    })).sort(bySlug)
  };
}

// What the schema cannot say of a season file: each list of weeks covers the
// year once, `why` is on YES-ISH alone, only a never-food has no colour, and
// no food or ring is there twice.
function seasonProblems(file) {
  const out = [];
  const twice = (list, where) => list.forEach((x, i) => { if (list.findIndex((y) => y.slug === x.slug) !== i) out.push(`${where}${x.slug}: there twice`); });
  const weeks = (runs, where) => {
    let next = 1;
    for (const r of runs) {
      if (r.from !== next || r.to < r.from) out.push(`${where}: weeks ${r.from} to ${r.to} do not follow week ${next - 1}`);
      if (("why" in r) !== (r.verdict === "YES-ISH")) out.push(`${where}: week ${r.from} is ${r.verdict} ${"why" in r ? "with" : "without"} a why`);
      next = r.to + 1;
    }
    if (next !== 53) out.push(`${where}: the weeks end at ${next - 1}`);
  };
  twice(file.foods, "");
  for (const f of file.foods) {
    weeks(f.weeks, f.slug);
    twice(f.rings, f.slug + "/");
    f.rings.forEach((r) => weeks(r.weeks, `${f.slug}/${r.slug}`));
    if (("colour" in f) === (f.weeks[0].verdict === "NEVER")) out.push(`${f.slug}: only a never-food has no colour`);
  }
  return out;
}

// Both files with their paths in the site, their schemas and any problems.
function build() {
  const data = (name) => loadYaml(path.join(ROOT, "_data", name));
  const foods = shownFoods(data("foods.yml"));
  const files = [
    { at: "season/v2.json", data: seasonFile(foods, data("never.yml")), more: seasonProblems },
    { at: "fish/v1.json", data: fishFile(data("sustainability.yml"), foods), more: () => [] }
  ];
  return files.map(({ at, data: file, more }) => {
    const schema = at.replace(".json", ".schema.json");
    const broken = validate(JSON.parse(fs.readFileSync(path.join(ROOT, schema), "utf8")), file);
    return { at, schema, data: file, problems: broken.length ? broken : more(file) };
  });
}

// JSON a person can compare: anything holding only plain values is one line.
function text(value, indent = "") {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  const list = Array.isArray(value), keys = Object.keys(value), deeper = indent + " ";
  const flat = keys.every((k) => value[k] === null || typeof value[k] !== "object");
  const parts = keys.map((k) => (list ? "" : JSON.stringify(k) + ": ") + text(value[k], deeper));
  const [open, close] = list ? "[]" : "{}";
  if (flat) return list ? open + parts.join(", ") + close : `${open} ${parts.join(", ")} ${close}`;
  return `${open}\n${deeper}${parts.join(",\n" + deeper)}\n${indent}${close}`;
}

if (require.main === module) {
  const arg = process.argv[2] || "_site";
  const files = build();
  for (const { at, schema, problems } of files) {
    if (!problems.length) continue;
    console.error(`data-files.js: ${at} breaks its contract, ${schema}:`);
    problems.slice(0, 50).forEach((p) => console.error("  " + p));
    process.exitCode = 1;
  }
  if (!process.exitCode) {
    for (const { at, data } of files) {
      const body = text(data) + "\n", n = (data.foods || data.fish).length;
      if (arg !== "--check") {
        fs.mkdirSync(path.join(arg, path.dirname(at)), { recursive: true });
        fs.writeFileSync(path.join(arg, at), body);
      }
      console.log(`${arg === "--check" ? "valid" : "wrote"} ${at}: ${n} entries, ${Math.round(Buffer.byteLength(body) / 1024)} KB`);
    }
  }
}

module.exports = { seasonFile, fishFile, seasonProblems, build, text, YEAR };
