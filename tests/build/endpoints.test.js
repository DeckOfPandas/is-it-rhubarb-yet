// The built endpoints: search.json and foods.json parse and carry what
// the scripts read; the two data files other sites read are there with
// their schemas; a fish's page and its JSON carry its second verdict
// and no other food's do; the calendar feeds are well formed as RFC 5545
// asks, every line CRLF-ended and at most 75 octets, every event complete
// and its UID unique. Run after a build (tools/build.sh folds the feeds).
//
// usage: node --test tests/build/endpoints.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { LIMIT } = require("../../tools/fold-ics.js");
const { loadYaml } = require("../../tools/yaml.js");
const { shownFoods, isHidden, DATA_ONLY } = require("../../tools/shown.js");
const V = require("../../assets/verdict.js");

const ROOT = path.resolve(__dirname, "..", "..");
const SITE = path.join(ROOT, "_site");
const data = loadYaml(path.join(ROOT, "_data", "foods.yml"));
const foods = shownFoods(data);
const never = loadYaml(path.join(ROOT, "_data", "never.yml"));
const rated = Object.fromEntries(loadYaml(path.join(ROOT, "_data", "sustainability.yml")).map((s) => [s.slug, s]));

function read(rel) {
  const file = path.join(SITE, rel);
  assert.ok(fs.existsSync(file), `${rel} is not in _site: run sh tools/build.sh first`);
  return fs.readFileSync(file, "utf8");
}

test("search.json parses, one entry per food and never-food, with what the scripts read", () => {
  const items = JSON.parse(read("search.json"));
  assert.equal(items.length, foods.length + never.length);
  for (const it of items) {
    for (const key of ["slug", "name", "verdict", "terms", "names"]) assert.ok(key in it, `${it.slug}: no ${key}`);
    assert.ok(Array.isArray(it.terms) && it.terms.length > 0, `${it.slug}: no terms`);
    assert.equal(it.terms[0], it.name, `${it.slug}: the first term is its name`);
    assert.ok(Array.isArray(it.names), `${it.slug}: names is a list`);
    if (it.never) assert.equal(it.verdict, "NEVER");
    else assert.ok(typeof it.colour === "string" && /^#[0-9a-f]{6}$/i.test(it.colour), `${it.slug}: colour ${it.colour}`);
  }
  const slugs = items.map((it) => it.slug);
  assert.equal(new Set(slugs).size, slugs.length, "every slug once");
});

test("foods.json parses and is the data as the site shows it, one entry per food", () => {
  const items = JSON.parse(read("foods.json"));
  assert.equal(items.length, foods.length);
  assert.deepEqual(items, foods, "foods.json is tools/shown.js's view of foods.yml");
  for (const f of items) {
    for (const key of ["slug", "name", "group", "colour", "varieties"]) assert.ok(key in f, `${f.slug}: no ${key}`);
    assert.ok(f.varieties.length > 0, `${f.slug}: no rings`);
    for (const v of f.varieties) assert.ok(Array.isArray(v.weeks), `${f.slug}/${v.name}: no weeks`);
  }
});

test("nothing hidden or data-only reaches a published file", () => {
  // The JSON carries none of the data-only keys, each at its own level. A
  // fish's own file has a `sustainability` of its own, its second verdict
  // from sustainability.yml, never the research's.
  const own = data.map((f) => JSON.parse(read(path.join("foods", f.slug + ".json"))));
  own.filter((f) => rated[f.slug]).forEach((f) => {
    assert.deepEqual(Object.keys(f.sustainability), ["group", "word", "lines", "edition"], f.slug);
    delete f.sustainability;
  });
  const json = JSON.parse(read("foods.json")).concat(own);
  for (const f of json) {
    DATA_ONLY.food.forEach((k) => assert.ok(!(k in f), `${f.slug}: "${k}" is published`));
    for (const v of f.varieties) DATA_ONLY.ring.forEach((k) => assert.ok(!(k in v), `${f.slug}/${v.name}: "${k}" is published`));
  }
  // A hidden ring is in no ring list, no dial and no feed. The ring list's
  // names and the dial's ring titles are the page's only ring names.
  const hidden = data.flatMap((f) => f.varieties.filter(isHidden).map((v) => [f, v]));
  assert.ok(hidden.length > 0, "the data has hidden rings to look for");
  for (const [f, v] of hidden) {
    const page = read(path.join(f.slug, "index.html"));
    const names = [...page.matchAll(/class="line-name">([^<]*)</g), ...page.matchAll(/<title>([^<]*)<\/title>\s*<circle/g)]
      .map((m) => m[1].replace(/&amp;/g, "&"));
    const shownNames = foods.find((x) => x.slug === f.slug).varieties.map((x) => x.name || f.name);
    if (!shownNames.includes(v.name)) assert.ok(!names.includes(v.name), `${f.slug}: hidden ring ${v.name} is on its page`);
    const label = V.varietyLabel(v);
    if (label) assert.ok(!read(path.join("remind", f.slug + ".ics")).includes(`(${label})`), `${f.slug}: hidden ring ${v.name} is in its feed`);
  }
  // Meat's buy lines wait for their design.
  for (const f of data.filter((x) => x.group === "meat" && x.buy)) {
    assert.ok(!read(path.join(f.slug, "index.html")).includes('class="buy"'), `${f.slug}: its buy line is shown`);
  }
});

test("each food and never-food has its own JSON, its data plus the bake's answer", () => {
  const baked = JSON.parse(fs.readFileSync(path.join(ROOT, "_data", "baked.json"), "utf8"));
  const all = JSON.parse(read("foods.json"));
  for (const f of all) {
    const one = JSON.parse(read(path.join("foods", f.slug + ".json")));
    const added = { asOf: undefined, sustainability: undefined };
    assert.deepEqual(Object.assign({}, one, added), Object.assign({}, f, added), `${f.slug}: its own data`);
    assert.equal(one.asOf.date, baked.asof, `${f.slug}: the as-of date`);
    assert.equal(one.asOf.verdict, baked.foods[f.slug].verdict, `${f.slug}: the baked verdict`);
    assert.equal(one.asOf.line, baked.foods[f.slug].line, `${f.slug}: the baked line`);
    assert.equal(one.asOf.rings.length, f.varieties.length, `${f.slug}: a line per ring`);
  }
  for (const n of never) {
    const one = JSON.parse(read(path.join("foods", n.slug + ".json")));
    assert.equal(one.never, true, n.slug);
    assert.equal(one.asOf.verdict, "NEVER", n.slug);
    assert.equal(one.asOf.line, n.line, n.slug);
  }
  const rhubarb = JSON.parse(read(path.join("foods", "rhubarb.json")));
  assert.ok(rhubarb.asOf.rings.some((r) => r.name === "Forced" && r.line), "rhubarb's forced ring has its own line");
});

test("a fish's own JSON has its second verdict, and no other endpoint does", () => {
  const baked = JSON.parse(fs.readFileSync(path.join(ROOT, "_data", "baked.json"), "utf8"));
  for (const f of foods) {
    const one = JSON.parse(read(path.join("foods", f.slug + ".json")));
    const s = rated[f.slug];
    assert.deepEqual(one.sustainability,
      s && { group: baked.foods[f.slug].sustainability.group, word: s.word, lines: s.lines, edition: s.as_of }, f.slug);
  }
  for (const rel of ["foods.json", "search.json"]) {
    assert.ok(JSON.parse(read(rel)).every((f) => !("sustainability" in f)), `${rel} leaves it out`);
  }
});

// The words of a built page's HTML, tags gone and spaces closed up.
function words(html) { return html.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim(); }
function between(html, from, to) {
  const a = html.indexOf(from);
  return a < 0 ? null : html.slice(a, html.indexOf(to, a));
}
function edition(asOf) { return new Date(asOf + "-01T12:00:00Z").toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }); }
const STATE_WORDS = { best: "Best Choice", ok: "OK", avoid: "Avoid" };

test("a fish's page asks and answers the second question, and no other page does", () => {
  const baked = JSON.parse(fs.readFileSync(path.join(ROOT, "_data", "baked.json"), "utf8"));
  for (const f of foods) {
    const html = read(path.join(f.slug, "index.html"));
    const s = rated[f.slug];
    const block = between(html, '<section class="second"', "</section>");
    if (!s) {
      assert.equal(block, null, f.slug);
      assert.ok(!/fish-mark|ring-rating|the guide’s rating/.test(html), `${f.slug}: nothing of a fish's`);
      continue;
    }
    assert.ok(html.indexOf('id="date-line"') < html.indexOf('class="second"') && html.indexOf('class="second"') < html.indexOf('id="quote"'), `${f.slug}: under the date line, over the quotation`);
    assert.equal(words(between(block, '<p class="second-ask"', "</p>")), baked.foods[f.slug].sustainability.ask, f.slug);
    assert.equal(words(between(block, '<h2 class="second-word"', "</h2>")), s.word + (s.word === "Yes if" ? "" : "."), f.slug);
    const lines = block.split("<li").slice(1);
    assert.equal(lines.length, s.lines.length, f.slug);
    s.lines.forEach((l, i) => {
      const said = (l.strong || "") + (l.text && l.strong && !l.text.startsWith(",") ? " " : "") + (l.text || "") + ".";
      assert.equal(words("<li" + lines[i].split("</li>")[0]), said, f.slug);
      assert.ok(lines[i].includes("fish-" + l.state), `${f.slug}: the ${l.state} symbol`);
      // A symbol whose line does not name its rating says it to a screen reader.
      const named = l.state === "none" || l.strong === STATE_WORDS[l.state];
      assert.equal(lines[i].includes(`aria-label="${STATE_WORDS[l.state]}"`), !named, `${f.slug}: ${l.strong}`);
    });
    const credit = between(block, '<p class="second-credit"', "</p>");
    assert.equal(words(credit), (s.word === "Yes if" ? "Best Choice in the " : "") + "Good Fish Guide, " + edition(s.as_of), f.slug);
    assert.ok(credit.includes(`href="${s.pages[0] || "https://www.mcsuk.org/goodfishguide/"}"`), `${f.slug}: linked`);
    assert.ok(!html.includes('class="buy"'), `${f.slug}: no counter note`);
  }
});

test("each coast in a fish's ring list has its ratings, each symbol over its words", () => {
  for (const f of foods.filter((x) => x.group === "fish")) {
    const html = read(path.join(f.slug, "index.html"));
    if (f.varieties.length < 2) { assert.ok(!html.includes("ring-list"), f.slug); continue; }
    assert.ok(html.includes("From the outside in, with the guide’s rating for each:"), f.slug);
    const rows = between(html, '<ol class="ring-list', "</ol>").split("<li").slice(1);
    for (const row of rows) {
      const v = f.varieties[+/data-ring="(\d+)"/.exec(row)[1]];
      const shown = rated[f.slug].coasts[v.name];
      assert.deepEqual((row.match(/<svg[^>]*fish-(best|ok|avoid)/g) || []).map((m) => m.split("fish-").pop()), shown, `${f.slug}/${v.name}`);
      assert.ok(words(row.slice(row.indexOf(">") + 1)).endsWith(shown.map((st) => STATE_WORDS[st]).join(" ")), `${f.slug}/${v.name}`);
    }
  }
});

test("the files other sites read are built, each beside the schema it matches", () => {
  const { validate } = require("../../tools/schema-check.js");
  for (const at of ["season/v2", "fish/v1"]) {
    assert.deepEqual(validate(JSON.parse(read(at + ".schema.json")), JSON.parse(read(at + ".json"))), [], at);
  }
  // This week's verdict there is the page's own.
  const baked = JSON.parse(fs.readFileSync(path.join(ROOT, "_data", "baked.json"), "utf8"));
  for (const f of JSON.parse(read("season/v2.json")).foods) {
    const run = f.weeks.find((r) => r.from <= baked.week && baked.week <= r.to);
    assert.equal(run.verdict, baked.foods[f.slug] ? baked.foods[f.slug].verdict : "NEVER", f.slug);
    assert.ok(fs.existsSync(path.join(SITE, f.slug, "index.html")), `${f.slug}: its page`);
  }
});

// Unfold a feed's lines: a line starting with a space continues the one
// before.
function unfold(text) {
  const out = [];
  for (const line of text.split("\r\n")) {
    if (line === "") continue;
    if (line[0] === " " && out.length) out[out.length - 1] += line.slice(1);
    else out.push(line);
  }
  return out;
}

function checkFeed(rel, expectEvents) {
  const text = read(rel);
  assert.ok(!/[^\r]\n/.test(text) && !/^\n/.test(text), `${rel}: a line ends in LF alone`);
  assert.ok(text.endsWith("\r\n"), `${rel}: the last line is unterminated`);
  for (const line of text.split("\r\n")) {
    assert.ok(Buffer.byteLength(line) <= LIMIT, `${rel}: a line of ${Buffer.byteLength(line)} octets: ${line.slice(0, 40)}`);
  }
  const lines = unfold(text);
  assert.equal(lines[0], "BEGIN:VCALENDAR", rel);
  assert.equal(lines[lines.length - 1], "END:VCALENDAR", rel);
  assert.ok(lines.includes("VERSION:2.0"), `${rel}: no VERSION`);
  assert.ok(lines.some((l) => l.startsWith("PRODID:")), `${rel}: no PRODID`);
  const events = [];
  let open = null;
  for (const l of lines) {
    if (l === "BEGIN:VEVENT") { assert.equal(open, null, `${rel}: an event inside an event`); open = {}; }
    else if (l === "END:VEVENT") { assert.ok(open, `${rel}: END:VEVENT with no BEGIN`); events.push(open); open = null; }
    else if (open) { const at = l.indexOf(":"); open[l.slice(0, at).split(";")[0]] = l.slice(at + 1); }
  }
  assert.equal(open, null, `${rel}: an event left open`);
  for (const e of events) {
    for (const key of ["UID", "DTSTAMP", "DTSTART", "DTEND", "RRULE", "SUMMARY", "DESCRIPTION"]) assert.ok(key in e, `${rel}: an event with no ${key}: ${JSON.stringify(e)}`);
    assert.match(e.DTSTART, /^\d{8}$/, `${rel}: DTSTART ${e.DTSTART}`);
    assert.match(e.DTEND, /^\d{8}$/, `${rel}: DTEND ${e.DTEND}`);
    assert.equal(e.RRULE, "FREQ=YEARLY");
    assert.match(e.UID, /^[a-z0-9-]+@is-it-rhubarb-yet$/, `${rel}: UID ${e.UID}`);
    assert.match(e.SUMMARY, /^In season: /);
    assert.ok(!/\d/.test(e.DESCRIPTION.replace(/https?:\S+/, "")), `${rel}: a number in the description: ${e.DESCRIPTION}`);
  }
  const uids = events.map((e) => e.UID);
  assert.equal(new Set(uids).size, uids.length, `${rel}: a UID twice`);
  if (expectEvents !== undefined) assert.equal(events.length, expectEvents, rel);
  return events;
}

test("season-starts.ics is a well-formed feed with every lead ring's season starts", () => {
  const events = checkFeed("season-starts.ics");
  assert.ok(events.length > 150, `${events.length} events`);
  const slugs = new Set(events.map((e) => e.UID.split("@")[0].replace(/-\d+$/, "")));
  assert.ok(slugs.has("rhubarb-forced"));
  assert.ok(!events.some((e) => e.UID.startsWith("wild-salmon")), "a food that cannot be sold has no event");
});

test("each food's own feed is well formed and holds its share of the whole feed", () => {
  const whole = checkFeed("season-starts.ics");
  const byFood = {};
  for (const e of whole) {
    const food = e.SUMMARY.replace(/^In season: /, "").replace(/ \(.*\)$/, "");
    byFood[food] = (byFood[food] || 0) + 1;
  }
  for (const slug of ["rhubarb", "apples", "cod", "asparagus", "tomatoes", "lamb"]) {
    const f = foods.find((x) => x.slug === slug);
    const events = checkFeed(path.join("remind", slug + ".ics"), byFood[f.name]);
    assert.ok(events.length > 0, slug);
    assert.ok(read(path.join("remind", slug + ".ics")).includes("X-WR-CALNAME:" + f.name + " season"), slug + " is named");
  }
  const unsold = read(path.join("remind", "wild-salmon.ics"));
  assert.ok(!unsold.includes("BEGIN:VEVENT"), "a food that cannot be sold has an empty feed");
});

// Every dashed arc of every food's dial: its start and length in weeks, and
// its stroke's width where it has its own.
function arcsOf(slug) {
  const svg = fs.readFileSync(path.join(SITE, "wheel", slug + ".svg"), "utf8");
  return Array.from(svg.matchAll(/<circle class="arc (\w+)"[^>]*pathLength="(\d+)"[^>]*>/g)).map(([tag, state, units]) => {
    const week = +units / 52, get = (name) => (tag.match(new RegExp(` ${name}="([^"]*)"`)) || [])[1];
    return { state, start: -parseFloat(get("stroke-dashoffset")) / week, length: parseFloat(get("stroke-dasharray")) / week, width: get("stroke-width") && +get("stroke-width") };
  });
}

test("no dial's arc starts or ends where a circle's quarters meet, which Chromium draws with a tooth", () => {
  const wrong = [];
  for (const f of foods) for (const a of arcsOf(f.slug)) for (const at of [a.start, a.start + a.length]) {
    const off = Math.abs(at / 13 - Math.round(at / 13)) * 13;
    if (off < 0.005) wrong.push(`${f.slug}: a ${a.state} arc meets week ${at}`);
  }
  assert.deepEqual(wrong, []);
});

test("a dial draws weeks past their best as a line narrower than the ring, and never as storage", () => {
  for (const slug of ["mussels", "langoustines", "sage"]) {
    const ring = +fs.readFileSync(path.join(SITE, "wheel", slug + ".svg"), "utf8").match(/class="ring"[^>]*stroke-width="([\d.]+)"/)[1];
    const arcs = arcsOf(slug), landed = arcs.filter((a) => a.state === "landed");
    assert.ok(landed.length, slug);
    landed.forEach((a) => assert.ok(Math.abs(a.width / ring - 0.4) < 0.01, `${slug}: ${a.width} of ${ring}`));
    assert.equal(arcs.filter((a) => a.state === "store" || a.state === "fade").length, 0, slug);
  }
});
