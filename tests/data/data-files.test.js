// The two data files other sites read (tools/data-files.js): their shape on
// small made-up foods, the real data against the published schemas, and what
// the schema check catches and refuses. Needs no build.
//
// usage: node --test tests/data/data-files.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const V = require("../../assets/verdict.js");
const { loadYaml } = require("../../tools/yaml.js");
const { shownFoods } = require("../../tools/shown.js");
const { seasonFile, fishFile, seasonProblems, build, text, YEAR } = require("../../tools/data-files.js");
const { validate } = require("../../tools/schema-check.js");

const ROOT = path.resolve(__dirname, "..", "..");
const read = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
const data = (name) => loadYaml(path.join(ROOT, "_data", name));
const foods = shownFoods(data("foods.yml")), never = data("never.yml"), rated = data("sustainability.yml");
const [season, fish] = build();
const entry = Object.fromEntries(season.data.foods.map((f) => [f.slug, f]));
const inWeek = (runs, w) => runs.find((r) => r.from <= w && w <= r.to);

function food(varieties, extra) {
  return Object.assign({ name: "Tests", slug: "tests", group: "veg", colour: "#111111", varieties }, extra);
}
const one = (f) => seasonFile([f], []).foods[0];

test("the real data makes two valid files, every food, never-food and fish once and in order", () => {
  assert.deepEqual(season.problems, []);
  assert.deepEqual(fish.problems, []);
  const order = (list) => [...list].sort();
  const slugs = season.data.foods.map((f) => f.slug), fishes = fish.data.fish.map((f) => f.slug);
  assert.deepEqual(slugs, order([...foods, ...never].map((f) => f.slug)));
  assert.deepEqual(fishes, order(foods.filter((f) => f.group === "fish").map((f) => f.slug)));
});

test("every food and ring has the verdict module's verdict and line in every week", () => {
  for (const f of foods) {
    const e = entry[f.slug];
    const alone = f.varieties.length === 1 && !f.varieties[0].name;
    assert.equal(e.rings.length, alone ? 0 : f.varieties.length, `${f.slug}: every ring`);
    for (let w = 1; w <= 52; w++) {
      const fv = V.foodVerdict(f, w), today = V.midOfToday(w, YEAR);
      [[fv.whole, e.weeks], ...e.rings.map((r, i) => [fv.varieties[i], r.weeks])].forEach(([r, runs], i) => {
        const run = inWeek(runs, w);
        assert.equal(run.verdict, r.verdict, `${f.slug} ${i} week ${w}`);
        assert.equal(run.line, V.dateLine(r, YEAR, today), `${f.slug} ${i} week ${w}`);
      });
    }
  }
});

test("weeks of one answer share a run, and the year is covered once", () => {
  const e = one(food([{ name: "", weeks: [[1, 52, "in"]] }]));
  assert.deepEqual(e.weeks, [{ from: 1, to: 52, verdict: "YES", line: "All year." }]);
  assert.deepEqual(e.rings, []);
  for (const f of season.data.foods) for (const { weeks } of [f, ...f.rings]) {
    weeks.slice(1).forEach((r, i) => assert.notDeepEqual([r.verdict, r.why, r.line], [weeks[i].verdict, weeks[i].why, weeks[i].line], f.slug));
  }
});

test("YES-ISH says why: storage, a glasshouse, or past its best", () => {
  const why = (f, w) => inWeek(one(f).weeks, w).why;
  assert.equal(why(food([{ name: "", weeks: [[1, 10, "store"], [40, 52, "in"]] }]), 5), "storage");
  assert.equal(why(food([{ name: "Outdoor", weeks: [[30, 40, "in"]] }, { name: "Glasshouse", ring: "method", method: "glasshouse", weeks: [[10, 29, "in"]] }]), 12), "glasshouse");
  assert.equal(why(food([{ name: "", weeks: [[1, 30, "landed"], [31, 52, "in"]] }], { group: "fish" }), 5), "past_best");
  assert.equal(why(food([{ name: "", weeks: [[1, 10, "store"], [40, 52, "in"]] }]), 45), undefined);
});

test("rings have names that stand alone, a kind and a colour", () => {
  const e = one(food([
    { name: "", weeks: [[20, 30, "in"]] },
    { name: "Early", weeks: [[10, 19, "in"]], colour: "#222222", text_on_shed: "#333333" },
    { name: "South West", ring: "region", weeks: [[20, 30, "in"]] }
  ], { text_on_custard: "#444444" }));
  const own = { base: "#111111", on_dark: "#111111", on_light: "#444444" };
  assert.deepEqual(e.colour, own);
  assert.deepEqual(e.rings.map((r) => [r.slug, r.name, r.said, r.kind, r.colour]), [
    ["tests", "Tests", "tests", "type", own],
    ["early", "Early tests", "early tests", "type", { base: "#222222", on_dark: "#333333", on_light: "#222222" }],
    ["south-west", "Tests (South West)", "tests (South West)", "place", own]
  ]);
});

test("mutton is a ring of lamb, with its own weeks and colour", () => {
  const mutton = entry.lamb.rings.find((r) => r.slug === "mutton");
  assert.equal(mutton.name, "Mutton");
  assert.equal(mutton.kind, "type");
  assert.notEqual(mutton.colour.base, entry.lamb.colour.base);
});

test("a never-food is NEVER all year with its own line, and has no colour", () => {
  const e = seasonFile([], [{ name: "Brazil nuts", said: "Brazil nuts", slug: "brazil-nuts", aliases: ["brazils"], line: "No." }]).foods[0];
  assert.deepEqual(e, {
    slug: "brazil-nuts", name: "Brazil nuts", said: "Brazil nuts", aliases: ["brazils"],
    url: "https://deckofpandas.github.io/is-it-rhubarb-yet/brazil-nuts/",
    weeks: [{ from: 1, to: 52, verdict: "NEVER", line: "No." }], rings: []
  });
});

test("a fish has its group, word, edition and every line as the data has them", () => {
  const file = fishFile(rated, foods);
  for (const s of rated) {
    const f = file.fish.find((x) => x.slug === s.slug);
    assert.deepEqual([f.group, f.word, f.edition], [V.fishGroup(s), s.word, s.as_of], s.slug);
    assert.deepEqual(f.lines, s.lines.map((l) => ({ state: l.state, strong: l.strong || "", text: l.text || "" })), s.slug);
  }
});

test("the files are the same in any time zone", () => {
  const was = process.env.TZ, here = JSON.stringify(build());
  try {
    for (const zone of ["Pacific/Auckland", "America/Los_Angeles", "UTC"]) {
      process.env.TZ = zone;
      assert.equal(JSON.stringify(build()), here, zone);
    }
  } finally {
    if (was === undefined) delete process.env.TZ; else process.env.TZ = was;
  }
});

test("a file is written one plain entry to a line, and reads back the same", () => {
  assert.equal(text({ a: 1, b: [], c: [{ d: "x", e: null }] }), '{\n "a": 1,\n "b": [],\n "c": [\n  { "d": "x", "e": null }\n ]\n}');
  for (const f of [season, fish]) assert.deepEqual(JSON.parse(text(f.data)), f.data);
});

// The smallest file each schema accepts, for breaking one way at a time.
const colour = { base: "#111111", on_dark: "#111111", on_light: "#111111" };
const run = { from: 1, to: 52, verdict: "YES", line: "All year." };
const good = { slug: "a", name: "A", said: "a", aliases: [], url: "https://x.test/a/", colour, weeks: [run], rings: [] };
const withFood = (change) => ({ version: 2, foods: [Object.assign({}, good, change)] });

test("the schema check catches a wrong season file", () => {
  const schema = read(season.schema);
  assert.deepEqual(validate(schema, withFood({})), []);
  const { name, ...nameless } = good;
  for (const [file, message] of [
    [{ version: 1, foods: [good] }, /must be 2/],
    [{ version: 2, foods: [nameless] }, /missing "name"/],
    [{ version: 2, foods: [] }, /fewer than 1/],
    [withFood({ extra: 1 }), /"extra" is not in the schema/],
    [withFood({ slug: "Not A Slug" }), /does not match/],
    [withFood({ aliases: "a" }), /must be array, is string/],
    [withFood({ colour: { ...colour, base: "red" } }), /does not match/],
    [withFood({ weeks: [{ ...run, verdict: "MAYBE" }] }), /is not one of/],
    [withFood({ weeks: [{ ...run, from: 0 }] }), /less than 1/],
    [withFood({ weeks: [{ ...run, to: 53 }] }), /more than 52/],
    [withFood({ weeks: [{ ...run, line: "All year" }] }), /does not match/],
    [withFood({ rings: [{ slug: "b", name: "B", said: "b", kind: "coast", colour, weeks: [run] }] }), /is not one of/]
  ]) {
    const problems = validate(schema, file);
    assert.ok(problems.some((p) => message.test(p)), `${message}: ${problems}`);
  }
});

test("the week check catches a gap, an overlap, a short year, a lost why, a lost colour and a food there twice", () => {
  const at = (from, to, more) => Object.assign({}, run, { from, to }, more);
  const { colour: _, ...plain } = good;
  assert.deepEqual(seasonProblems(withFood({})), []);
  for (const [file, message] of [
    [withFood({ weeks: [at(1, 10), at(12, 52)] }), /weeks 12 to 52 do not follow week 10/],
    [withFood({ weeks: [at(1, 10), at(10, 52)] }), /do not follow week 10/],
    [withFood({ weeks: [at(1, 51)] }), /the weeks end at 51/],
    [withFood({ weeks: [at(1, 52, { verdict: "YES-ISH" })] }), /without a why/],
    [withFood({ weeks: [at(1, 52, { why: "storage" })] }), /with a why/],
    [{ version: 2, foods: [plain] }, /no colour/],
    [{ version: 2, foods: [good, good] }, /there twice/]
  ]) {
    const problems = seasonProblems(file);
    assert.ok(problems.some((p) => message.test(p)), `${message}: ${problems}`);
  }
});

test("the schema check catches a wrong fish file", () => {
  const schema = read(fish.schema);
  const cod = { slug: "cod", name: "Cod", said: "cod", aliases: [], url: "https://x.test/cod/", group: "avoid", word: "Avoid", lines: [{ state: "avoid", strong: "Avoid", text: "" }], edition: "2026-10" };
  const file = (change) => ({ version: 1, fish: [Object.assign({}, cod, change)] });
  assert.deepEqual(validate(schema, file({})), []);
  for (const [change, message] of [
    [{ group: "maybe" }, /is not one of/],
    [{ edition: "October 2026" }, /does not match/],
    [{ lines: [] }, /fewer than 1/],
    [{ lines: [{ state: "best", text: "x" }] }, /missing "strong"/]
  ]) {
    const problems = validate(schema, file(change));
    assert.ok(problems.some((p) => message.test(p)), `${message}: ${problems}`);
  }
});

test("the schema check refuses a keyword it does not handle and a $ref that leads nowhere", () => {
  const nested = { type: "object", properties: { a: { type: "string", format: "date" } } };
  assert.match(validate(nested, { a: "x" }).join("\n"), /"format" is not supported/);
  assert.match(validate({ $defs: { x: { oneOf: [] } } }, {}).join("\n"), /"oneOf" is not supported/);
  assert.match(validate({ $ref: "#/$defs/gone" }, {}).join("\n"), /no such \$ref/);
});
