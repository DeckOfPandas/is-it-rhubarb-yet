// The verdict rules, checked against real foods for the cases in the
// scope document and against made-up varieties for the edges. A case
// pinned to a real food on a real day reads fixture-foods.yml, the data
// frozen as it was when the case was written, so new data cannot move
// it; the checks that hold for every food run on that and on the data the
// site shows today (tools/shown.js).
// Run: node --test tests/verdict/verdict.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const V = require("../../assets/verdict.js");
const { loadYaml } = require("../../tools/yaml.js");
const { shownFoods } = require("../../tools/shown.js");

const DATA = path.join(__dirname, "..", "..", "_data");
const foods = loadYaml(path.join(__dirname, "fixture-foods.yml"));
const live = shownFoods(loadYaml(path.join(DATA, "foods.yml")));
const groups = loadYaml(path.join(DATA, "groups.yml"));
const bySlug = Object.fromEntries(foods.map((f) => [f.slug, f]));
const DATASETS = [["fixture", foods], ["live", live]];

// Sunday 18 October 2026 is in week 42.
const TODAY = new Date(2026, 9, 18, 12);
const WEEK = 42;
const YEAR = 2026;

function iso(d) {
  const p = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}
function verdictOf(slug, week = WEEK) { return V.foodVerdict(bySlug[slug], week); }
function on(y, m, d) { return new Date(y, m - 1, d, 12); }
// The phrase for a one-variety food on a given day.
function say(weeks, today) {
  const v = { name: "", weeks };
  return V.phrase(V.varietyVerdict(v, V.weekOf(today)), today.getFullYear(), today);
}

test("the week grid", () => {
  assert.equal(V.weekOf(new Date(2026, 0, 1)), 1);
  assert.equal(V.weekOf(new Date(2026, 0, 7)), 1);
  assert.equal(V.weekOf(new Date(2026, 0, 8)), 2);
  assert.equal(V.weekOf(TODAY), 42);
  assert.equal(V.weekOf(new Date(2026, 11, 31)), 52);
  assert.equal(V.weekOf(new Date(2026, 11, 24)), 52);
  assert.equal(V.weekOf(new Date(2026, 11, 23)), 51);
  assert.equal(iso(V.startOfWeek(44, 2026)), "2026-10-29");
  assert.equal(iso(V.endOfWeek(43, 2026)), "2026-10-28");
  assert.equal(iso(V.endOfWeek(52, 2026)), "2026-12-31");
  assert.equal(iso(V.midOfWeek({ week: 18, years: 0 }, 2026)), "2026-05-03", "week 18 starts 30 April and reads as May");
});

test("every food and every variety has a verdict and a date phrase in every week", () => {
  const OK = new Set(["YES", "JUST", "YES-ISH", "NEARLY", "NO"]);
  const missing = [];
  for (const f of foods.concat(live)) {
    for (let w = 1; w <= 52; w++) {
      const today = V.midOfToday(w, YEAR);
      const fv = V.foodVerdict(f, w);
      if (!OK.has(fv.verdict)) missing.push(`${f.slug} week ${w}: verdict ${fv.verdict}`);
      if (!V.phrase(fv.whole, YEAR, today)) missing.push(`${f.slug} week ${w}: no phrase for the whole food`);
      for (const r of fv.varieties) {
        if (!OK.has(r.verdict)) missing.push(`${f.slug}/${r.name} week ${w}: verdict ${r.verdict}`);
        if (!V.phrase(r, YEAR, today)) missing.push(`${f.slug}/${r.name} week ${w}: no phrase`);
      }
    }
  }
  assert.deepEqual(missing, []);
});

test("no food or ring says undefined, null or NaN in any week", () => {
  const wrong = [];
  for (const f of foods) {
    for (let w = 1; w <= 52; w++) {
      const today = V.midOfToday(w, YEAR);
      const fv = V.foodVerdict(f, w);
      for (const r of [fv.whole, ...fv.varieties]) {
        const line = V.dateLine(r, YEAR, today);
        if (/undefined|null|NaN/.test(line)) wrong.push(`${f.slug}${r === fv.whole ? "" : "/" + r.name} week ${w}: ${line}`);
      }
    }
  }
  assert.deepEqual(wrong, []);
});

test("coasts that cover the year between them, none alone, say All year and name none", () => {
  const coast = (name, ...weeks) => ({ name, ring: "region", weeks });
  const food = { name: "T", slug: "t", colour: "#000000", varieties: [
    coast("South East", [1, 30, "in"]), coast("South West", [25, 52, "in"])] };
  for (const w of [1, 27, 52]) assert.equal(V.dateLine(V.foodVerdict(food, w).whole, YEAR, V.midOfToday(w, YEAR)), "All year.");
  assert.equal(V.dateLine(verdictOf("mackerel").whole, YEAR, TODAY), "All year.");
});

test("leap years: the grid is by day of year, week 52 takes nine days", () => {
  assert.equal(V.weekOf(new Date(2028, 11, 31)), 52);
  assert.equal(V.weekOf(new Date(2028, 11, 23)), 52);
  assert.equal(V.weekOf(new Date(2028, 11, 22)), 51);
  assert.equal(iso(V.startOfWeek(14, 2028)), "2028-04-01");
  assert.equal(iso(V.startOfWeek(14, 2027)), "2027-04-02");
  assert.equal(iso(V.endOfWeek(52, 2028)), "2028-12-31");
});

test("today is the UK's day: late on 1 July UTC is already 2 July in London, late on 1 January is not", () => {
  const summer = V.ukToday(new Date(Date.UTC(2026, 6, 1, 23, 30)));
  assert.deepEqual([summer.getFullYear(), summer.getMonth(), summer.getDate(), summer.getHours()], [2026, 6, 2, 12]);
  const winter = V.ukToday(new Date(Date.UTC(2026, 0, 1, 23, 30)));
  assert.deepEqual([winter.getMonth(), winter.getDate()], [0, 1]);
  const dawn = V.ukToday(new Date(Date.UTC(2026, 6, 2, 0, 30)));
  assert.equal(dawn.getDate(), 2);
});

test("a clock change does not move the week", () => {
  // British Summer Time ends on 25 October 2026; local midnight after it is
  // an hour "short" of a whole number of days since 1 January.
  assert.equal(V.dayOfYear(new Date(2026, 9, 26)), 299);
  assert.equal(V.weekOf(new Date(2026, 9, 26, 0, 0, 0)), 43);
});

// Each ring's own phrase, by name, in the ring list's order.
function ringLines(slug, week = WEEK, today = TODAY) {
  const fv = verdictOf(slug, week);
  return V.ringOrder(bySlug[slug]).map((i) => [fv.varieties[i].name, V.phrase(fv.varieties[i], YEAR, today)]);
}

test("rhubarb is NEARLY: forced rhubarb from 29 October, eleven days off", () => {
  const fv = verdictOf("rhubarb");
  assert.equal(fv.verdict, "NEARLY");
  assert.equal(iso(V.startDate(fv.whole.from, YEAR)), "2026-10-29");
  assert.equal(V.dateLine(fv.whole, YEAR, TODAY), "A week or two away.");
  assert.deepEqual(ringLines("rhubarb"), [["Forced", "A week or two away"], ["Outdoor", "First ones in April, in earnest in May"]],
    "outdoor rhubarb is about from week 14 and in from week 18, which starts on 30 April but whose middle is 3 May");
});

test("celery is JUST: a hard stop after week 43, ten days off", () => {
  const fv = verdictOf("celery");
  assert.equal(fv.verdict, "JUST");
  assert.equal(fv.whole.hardStop, true);
  assert.equal(iso(V.endDate(fv.whole.until, YEAR)), "2026-10-28");
  assert.equal(V.dateLine(fv.whole, YEAR, TODAY), "A week or two left.");
  assert.equal(verdictOf("celery", 41).verdict, "YES", "two full weeks left is still YES");
  assert.equal(verdictOf("celery", 43).verdict, "JUST", "the last week is JUST");
});

test("potatoes are YES until late December, then from storage; new potatoes are back in May", () => {
  const fv = verdictOf("potatoes");
  assert.equal(fv.verdict, "YES");
  assert.equal(iso(V.endDate(fv.whole.until, YEAR)), "2026-12-31");
  assert.match(V.dateLine(fv.whole, YEAR, TODAY), /^Until late December, then available from storage until /);
  assert.deepEqual(ringLines("potatoes"), [["Maincrop", "Until late December"], ["New", "First ones in May, in earnest in June"]]);
});

test("a variety is named as a type or a cultivar, in a list and in a sentence", () => {
  const v = (slug, name) => bySlug[slug].varieties.find((x) => x.name === name);
  assert.equal(V.varietyLabel(v("rhubarb", "Forced")), "forced");
  assert.equal(V.varietyLabel(v("cabbage", "Winter white")), "winter white");
  assert.equal(V.varietyLabel(v("venison", "Red & fallow")), "red & fallow");
  assert.equal(V.varietyLabel(v("cod", "South West")), "South West", "a coast keeps its capitals");
  assert.equal(V.varietyLabel(v("apples", "Cox")), "Cox");
  assert.equal(V.varietyLabel(v("apples", "Golden Delicious")), "Golden Delicious");
  assert.equal(V.varietyLabel({ name: "", weeks: [] }), "");
  assert.equal(V.varietySaid(bySlug.rhubarb, v("rhubarb", "Forced")), "Forced rhubarb");
  assert.equal(V.varietySaid(bySlug.rhubarb, v("rhubarb", "Forced"), true), "forced rhubarb");
  assert.equal(V.varietySaid(bySlug.apples, v("apples", "Cox")), "Cox apples");
  assert.equal(V.varietySaid(bySlug.apples, v("apples", "Cox"), true), "Cox apples", "a cultivar is never lower-cased");
  assert.equal(V.foodSaid(bySlug.apples), "apples");
  assert.equal(V.foodSaid(bySlug["john-dory"]), "John Dory", "a proper noun keeps its capitals mid-sentence");
  assert.equal(V.varietySaid(bySlug["john-dory"], v("john-dory", "South West"), true), "John Dory (South West)");
  assert.equal(V.foodSaid(bySlug["dover-sole"]), "Dover sole");
  assert.equal(V.foodSaid(bySlug["runner-french-beans"]), "runner & French beans");
  assert.equal(V.varietySaid(bySlug.lamb, v("lamb", "New-season")), "New-season lamb", "said wins");
  assert.equal(V.varietySaid(bySlug.lamb, v("lamb", "New-season"), true), "new-season lamb");
  assert.equal(V.varietySaid(bySlug.venison, v("venison", "Roe"), true), "roe deer");
  assert.equal(V.varietySaid(bySlug.cabbage, v("cabbage", "Savoy"), true), "savoy cabbage");
  ["apples", "pears"].forEach((slug) => bySlug[slug].varieties.forEach((x) => assert.equal(x.cultivar, true, slug + " " + x.name)));
});

test("a season in months: each fresh run by the months its weeks are mostly in", () => {
  assert.equal(V.seasonWords(bySlug.raspberries.varieties, YEAR), "May to October");
  assert.equal(V.seasonWords(bySlug.cod.varieties, YEAR), "all year");
  assert.equal(V.seasonWords(bySlug.rhubarb.varieties, YEAR), "May to July and November to March", "the wrap is one run, listed after the first gap");
  assert.equal(V.seasonWords(bySlug.cucumber.varieties, YEAR), "April to September", "a glasshouse ring is held, not fresh, so it is left out");
  assert.equal(V.seasonWords([{ name: "", weeks: [[1, 13, "in"]] }], YEAR), "January to March", "week 13 ends on 1 April but is mostly March");
  assert.equal(V.seasonWords([{ name: "", weeks: [[10, 20, "avail"]] }], YEAR), "", "nothing ever in");
});

test("a glasshouse ring's just-about tail does not carry the whole food", () => {
  // Cucumber: outdoor just about to week 43, glasshouse in to 43 and
  // just about to 48. The whole food ends with the fresh food, and
  // never says "then glasshouse-grown" past where the glasshouse row's
  // own line ends.
  const fv = verdictOf("cucumber", 43);
  const line = V.dateLine(fv.whole, YEAR, new Date(2026, 9, 22, 12));
  assert.equal(line, "Tailing off, a few days left.");
  const glass = fv.varieties.find((r) => r.name === "Glasshouse");
  assert.equal(V.phrase(glass, YEAR, new Date(2026, 9, 22, 12)), "A few days left, then tailing off until late November");
});

test("a two-part arrival is grouped by when it is in in earnest", () => {
  const t = (slug) => V.timing(verdictOf(slug).whole, YEAR, TODAY);
  assert.deepEqual(t("jerusalem-artichokes"), { when: "A week or two away", aside: "a few about now", days: 11 });
  assert.equal(t("celery").when, "A week or two left");
  assert.equal(t("celery").aside, "");
  const turkey = t("turkey");
  assert.match(turkey.aside, /^first ones /);
  assert.ok(!/first ones|in earnest/i.test(turkey.when), turkey.when);
});

test("Jerusalem artichokes are NEARLY from a just-about week", () => {
  const fv = verdictOf("jerusalem-artichokes");
  assert.equal(fv.verdict, "NEARLY");
  assert.equal(fv.whole.state, "avail");
  assert.equal(iso(V.startDate(fv.whole.from, YEAR)), "2026-10-29");
  assert.equal(V.dateLine(fv.whole, YEAR, TODAY), "A few about now, in earnest in a week or two.");
});

test("basil is JUST: a just-about tail to 28 October", () => {
  const fv = verdictOf("basil");
  assert.equal(fv.verdict, "JUST");
  assert.equal(fv.whole.tail, true);
  assert.equal(iso(V.endDate(fv.whole.until, YEAR)), "2026-10-28");
  assert.equal(V.dateLine(fv.whole, YEAR, TODAY), "Tailing off, a week or two left.");
});

test("asparagus is NO: first ones in April, in earnest in May", () => {
  const fv = verdictOf("asparagus");
  assert.equal(fv.verdict, "NO");
  assert.equal(iso(V.startDate(fv.whole.from, YEAR)), "2027-04-02");
  assert.equal(iso(V.startDate(fv.whole.inFrom, YEAR)), "2027-04-30");
  assert.equal(V.dateLine(fv.whole, YEAR, TODAY), "First ones in April, in earnest in May.");
});

test("cultivated mushrooms are YES all year", () => {
  const fv = verdictOf("mushrooms-cultivated");
  assert.equal(fv.verdict, "YES");
  assert.equal(fv.whole.allYear, true);
  assert.equal(V.dateLine(fv.whole, YEAR, TODAY), "All year.");
});

test("celeriac: in season until late January, then from storage; YES-ISH in May", () => {
  const fv = verdictOf("celeriac");
  assert.equal(fv.verdict, "YES");
  assert.equal(V.dateLine(fv.whole, YEAR, TODAY), "Until late January, then available from storage until late August.");
  const may = verdictOf("celeriac", 20);
  assert.equal(may.verdict, "YES-ISH", "storage alone is YES-ISH");
  assert.equal(may.whole.store, true);
  assert.equal(V.dateLine(may.whole, YEAR, V.midOfToday(20, YEAR)), "Available from storage until late August.");
  assert.equal(may.whole.since, 52, "never just arrived from storage");
});

test("apples answer for the whole food: fresh until late November, then storage", () => {
  const fv = verdictOf("apples");
  assert.equal(fv.verdict, "YES");
  assert.equal(V.dateLine(fv.whole, YEAR, TODAY), "Until late November, then available from storage until late July.");
  assert.equal(verdictOf("apples", 20).verdict, "YES-ISH");
  const july = V.midOfToday(30, YEAR);
  assert.equal(V.dateLine(verdictOf("apples", 30).whole, YEAR, july),
    "Available from storage, a few days left. Fresh a few days away.", "fresh within NEARLY's threshold is named");
});

test("the combined timeline takes each week's best state across the rings", () => {
  const food = {
    name: "T", slug: "t", colour: "#000000",
    varieties: [
      { name: "A", weeks: [[10, 20, "in"], [21, 30, "store"]] },
      { name: "B", weeks: [[15, 25, "avail"], [40, 45, "in"]] },
      { name: "Glasshouse", ring: "method", method: "glasshouse", weeks: [[1, 52, "in"]] }
    ]
  };
  const t = V.timelineOf(food).timeline;
  assert.equal(t[12], "in", "in beats glass");
  assert.equal(t[22], "avail", "avail beats store");
  assert.equal(t[27], "glass", "a glasshouse ring counts as glass, not in, and glass beats store");
  assert.equal(t[42], "in");
  assert.equal(t[50], "glass");
  assert.equal(V.timelineOf({ name: "U", varieties: [{ name: "", weeks: [[5, 8, "store"]] }] }).timeline[6], "store");
});

test("verdict order: YES > JUST > YES-ISH > NEARLY > NO", () => {
  assert.ok(V.RANK.YES > V.RANK.JUST);
  assert.ok(V.RANK.JUST > V.RANK["YES-ISH"]);
  assert.ok(V.RANK["YES-ISH"] > V.RANK.NEARLY);
  assert.ok(V.RANK.NEARLY > V.RANK.NO);
  // Fresh beats storage: a fresh week over storage is never YES-ISH.
  const both = { name: "T", slug: "t", colour: "#000000", varieties: [
    { name: "A", weeks: [[10, 20, "store"]] }, { name: "B", weeks: [[12, 14, "in"]] }] };
  assert.equal(V.foodVerdict(both, 12).verdict, "YES");
  // YES-ISH beats NEARLY: storage while fresh food is coming in.
  const coming = { name: "T", slug: "t", colour: "#000000", varieties: [
    { name: "A", weeks: [[10, 20, "store"]] }, { name: "B", weeks: [[12, 13, "avail"], [14, 30, "in"]] }] };
  assert.equal(V.foodVerdict(coming, 12).verdict, "YES-ISH");
  assert.equal(V.foodVerdict(coming, 11).verdict, "YES-ISH");
});

test("every food, every week: the order holds and the words for a held week are right", () => {
  const wrong = [];
  for (const [set, f] of DATASETS.flatMap(([set, fs]) => fs.map((f) => [set, f]))) {
    if (f.unsold) continue;
    const t = V.timelineOf(f);
    for (let w = 1; w <= 52; w++) {
      const today = V.midOfToday(w, YEAR);
      const fv = V.foodVerdict(f, w), line = V.dateLine(fv.whole, YEAR, today);
      const s = t.timeline[w], at = `${set} ${f.slug} week ${w}`;
      if (s === "in" && !["YES", "JUST"].includes(fv.verdict)) wrong.push(`${at}: in season but ${fv.verdict}`);
      if (["store", "glass", "landed"].includes(s) && fv.verdict !== "YES-ISH") wrong.push(`${at}: held alone but ${fv.verdict}`);
      if (s === "" && !["NEARLY", "NO"].includes(fv.verdict)) wrong.push(`${at}: nothing but ${fv.verdict}`);
      if (fv.verdict === "YES-ISH" && !(s === "landed" ? (f.group === "fish" ? /^Landed\b.*\b[Bb]est / : /^Around now, best /) : /^(Available from storage|Under glass)/).test(line)) wrong.push(`${at}: ${line}`);
      if ((f.group === "fish" ? /\baround\b/i : /\blanded\b/i).test(line)) wrong.push(`${at}: the other kind's word: ${line}`);
      if (/from store\b/.test(line)) wrong.push(`${at}: says "from store": ${line}`);
      if (/, then /.test(line) && !/, then (available from storage|under glass|tailing off|a few about the rest of the year|(landed|around), but past the best\.$)/.test(line)) wrong.push(`${at}: ${line}`);
      if (/\d/.test(line)) wrong.push(`${at}: a number in ${line}`);
      // A tail names the end of its run, never one a year off.
      const r = fv.whole;
      if (/tailing off until/.test(line) && r.spanUntil && r.spanUntil.years === 1 && r.spanUntil.week === V.prevWeek(w)) wrong.push(`${at}: a tail round the year: ${line}`);
      for (const ring of fv.varieties) {
        const p = V.phrase(ring, YEAR, today);
        if (/tailing off until/.test(p) && ring.spanUntil && ring.spanUntil.years === 1 && ring.spanUntil.week === V.prevWeek(w)) wrong.push(`${at} / ${ring.name}: a tail round the year: ${p}`);
      }
    }
  }
  assert.deepEqual(wrong, []);
});

test("a fresh span round the whole year: the tail and the just-about line name no end", () => {
  // In season weeks 1-8, just about the rest of the year (a fish landed all
  // year, best in winter), and just about all year with no season at all.
  const tail = [[1, 8, "in"], [9, 52, "avail"]];
  assert.equal(say(tail, V.midOfToday(6, YEAR)), "Two or three weeks left, then a few about the rest of the year");
  assert.equal(say(tail, V.midOfToday(20, YEAR)), "A few about now, in earnest in January");
  const always = [[1, 52, "avail"]];
  const r = V.varietyVerdict({ name: "", weeks: always }, 20);
  assert.equal(r.verdict, V.C.ISOLATED_AVAIL);
  assert.equal(r.allYear, true);
  assert.equal(say(always, V.midOfToday(20, YEAR)), "A few about all year");
  assert.equal(V.daysTo(r, YEAR, V.midOfToday(20, YEAR)), null, "no boundary to sort by");
  assert.equal(V.timing(r, YEAR, V.midOfToday(20, YEAR)).when, "A few about all year");
});

test("a ring that goes into storage says so, as the whole food does", () => {
  const bramley = { name: "", weeks: [[1, 30, "store"], [31, 39, "in"], [40, 52, "store"]] };
  assert.equal(say(bramley.weeks, V.midOfToday(37, YEAR)), "Two or three weeks left, then available from storage until late July");
  assert.equal(say(bramley.weeks, V.midOfToday(32, YEAR)), "Until late September", "a far end is said alone, as before");
});

test("JUST runs across overlapping rings: one ring ending is not the food ending", () => {
  const food = { name: "T", slug: "t", colour: "#000000", varieties: [
    { name: "A", weeks: [[10, 20, "in"]] }, { name: "B", weeks: [[15, 30, "in"]] }] };
  assert.equal(V.varietyVerdict(food.varieties[0], 20).verdict, "JUST", "ring A on its own ends");
  assert.equal(V.foodVerdict(food, 20).verdict, "YES", "B carries the food on");
  assert.equal(V.foodVerdict(food, 30).verdict, "JUST");
  const stored = { name: "T", slug: "t", colour: "#000000", varieties: [{ name: "", weeks: [[10, 20, "in"], [21, 40, "store"]] }] };
  const r = V.foodVerdict(stored, 20).whole;
  assert.equal(r.verdict, "JUST", "storage to follow does not stop a hard stop");
  assert.equal(V.dateLine(r, YEAR, V.midOfToday(20, YEAR)), "A few days left, then available from storage until early October.");
});

test("glasshouse: YES-ISH alone, for now when outdoor follows", () => {
  const fv = verdictOf("pak-choi");
  assert.equal(fv.verdict, "YES-ISH");
  assert.equal(V.dateLine(fv.whole, YEAR, TODAY), "Under glass for now. Outdoor from early July.");
  const food = { name: "T", slug: "t", colour: "#000000", varieties: [
    { name: "Glasshouse", ring: "method", method: "glasshouse", weeks: [[1, 47, "in"]] }, { name: "Outdoor", weeks: [[20, 40, "in"]] }] };
  assert.equal(V.dateLine(V.foodVerdict(food, WEEK).whole, YEAR, TODAY), "Under glass until late November.");
});

// A food's line in week `w`, asked in the middle of it: a fish's words or a
// plant's, by its group.
function lineIn(group, weeks, w) {
  const fv = V.foodVerdict({ name: "T", slug: "t", group, colour: "#000000", varieties: [{ name: "", weeks }] }, w);
  return fv.verdict + " " + V.dateLine(fv.whole, 2027, V.midOfToday(w, 2027));
}

test("on sale but not at its best: YES-ISH, a fish landed and a plant around", () => {
  const winter = [[1, 13, "in"], [14, 39, "landed"], [40, 52, "in"]];
  assert.equal(lineIn("fish", winter, 20), "YES-ISH Landed now, best from early October.");
  assert.equal(lineIn("herbs", winter, 20), "YES-ISH Around now, best from early October.");
  assert.equal(lineIn("fish", winter, 38), "YES-ISH Landed now, best in a week or two.", "near, the distance is said");
  // Landings that stop before the best weeks say so.
  const gap = [[1, 8, "in"], [9, 13, "landed"], [23, 30, "landed"], [31, 52, "in"]];
  assert.equal(lineIn("fish", gap, 9), "YES-ISH Landed until late March. Best from early August.");
  assert.equal(lineIn("fish", gap, 13), "YES-ISH Landed, a few days left. Best from early August.");
  assert.equal(lineIn("fish", gap, 25), "YES-ISH Landed now, best from early August.");
  assert.equal(lineIn("fish", gap, 16), "NO Landed from early June, best from early August.");
  assert.equal(lineIn("fish", gap, 21), "NEARLY Landed in a week or two, best from early August.");
  assert.equal(lineIn("fish", [[18, 19, "landed"], [20, 30, "in"]], 16), "NEARLY Landed in a week or two, best in two or three weeks.");
  assert.equal(lineIn("fish", [[18, 18, "landed"], [19, 30, "in"]], 15), "NEARLY Landed in two or three weeks.", "the same words are not said twice");
  assert.equal(lineIn("fish", [[18, 22, "in"], [30, 35, "landed"]], 26), "NO Landed in two or three weeks, best from early May.", "best after a second gap");
  const soon = V.foodVerdict({ name: "T", slug: "t", group: "fish", varieties: [{ name: "", weeks: gap }] }, 21).whole;
  assert.equal(V.timing(soon, 2027, V.midOfToday(21, 2027)).aside, "landed in a week or two", "Now says it beside the fish");
  assert.equal(lineIn("fish", [[1, 52, "landed"]], 20), "YES-ISH Landed all year.", "no best weeks to name");
});

test("a good season ending says what follows only in its last four weeks", () => {
  const winter = [[1, 13, "in"], [14, 39, "landed"], [40, 52, "in"]];
  assert.equal(lineIn("fish", winter, 9), "YES Until late March.");
  assert.equal(lineIn("fish", winter, 10), "YES Two or three weeks left, then landed, but past the best.");
  assert.equal(lineIn("fish", winter, 13), "JUST A few days left, then landed, but past the best.");
  assert.equal(lineIn("herbs", winter, 13), "JUST A few days left, then around, but past the best.");
  const coast = V.foodVerdict({ name: "T", slug: "t", group: "fish", varieties: [{ name: "", weeks: winter }] }, 13).varieties[0];
  assert.equal(V.phrase(coast, 2027, V.midOfToday(13, 2027)), "A few days left, then landed, but past the best", "a coast says it as the fish does");
});

test("landed weeks rank below fresh ones and above a glasshouse and storage", () => {
  const ring = (weeks, more) => ({ name: "", weeks, ...more });
  const food = { name: "T", slug: "t", group: "herbs", varieties: [
    ring([[1, 52, "landed"]]), ring([[10, 12, "avail"], [13, 20, "in"]]), ring([[1, 30, "in"]], { ring: "method", method: "glasshouse" }), ring([[25, 52, "store"]])] };
  const t = V.timelineOf(food).timeline;
  assert.deepEqual([t[5], t[11], t[15], t[28], t[40]], ["landed", "avail", "in", "landed", "landed"]);
  assert.equal(V.foodVerdict(food, 11).verdict, "YES-ISH", "it beats NEARLY while the season comes in");
});

// The longest run of one verdict, round the year end.
function longestRun(f, verdict) {
  let best = 0, n = 0;
  for (let w = 1; w <= 104; w++) { n = V.foodVerdict(f, (w - 1) % 52 + 1).verdict === verdict ? n + 1 : 0; best = Math.max(best, Math.min(n, 52)); }
  return best;
}
const weeksOf = (f, verdict) => Array.from({ length: 52 }, (_, i) => i + 1).filter((w) => V.foodVerdict(f, w).verdict === verdict);

test("twenty-one fish are YES-ISH for some of the year, and none is NEARLY for more than three weeks running", () => {
  const fish = live.filter((f) => f.group === "fish");
  assert.equal(fish.filter((f) => weeksOf(f, "YES-ISH").length).length, 21);
  assert.deepEqual(fish.filter((f) => longestRun(f, "NEARLY") > V.C.NEARLY_WEEKS).map((f) => f.slug), []);
  assert.deepEqual(weeksOf(live.find((f) => f.slug === "langoustines"), "YES-ISH"), Array.from({ length: 31 }, (_, i) => i + 9));
  fish.forEach((f) => f.varieties.forEach((v) => assert.ok(!v.weeks.some((r) => r[2] === "avail"), f.slug + " " + v.name + " is landed, never just about")));
});

test("ten plants are YES-ISH when they are past their best; nettles, parsnips and the three coming in are not", () => {
  const plants = live.filter((f) => f.group !== "fish" && f.varieties.some((v) => v.weeks.some((r) => r[2] === "landed")));
  assert.deepEqual(plants.map((f) => f.slug).sort(), ["chicory-radicchio", "dandelion", "kale", "rosemary", "sage", "sea-beet", "spring-greens", "tea", "thyme", "wood-sorrel"]);
  plants.forEach((f) => {
    assert.ok(weeksOf(f, "YES-ISH").length, f.slug);
    assert.deepEqual(weeksOf(f, "NEARLY").concat(weeksOf(f, "NO")), [], f.slug + " is on sale all year");
  });
  for (const slug of ["nettles", "parsnips", "blackberries", "field-mushrooms", "coriander", "marjoram-oregano"]) {
    const f = live.find((x) => x.slug === slug);
    assert.ok(f, slug);
    assert.ok(longestRun(f, "NEARLY") >= 9 && !weeksOf(f, "YES-ISH").length, slug + " still says NEARLY");
  }
});

test("mussels in May and langoustines in July, as the page says them", () => {
  const say = (slug, m, d) => { const today = on(2027, m, d), fv = V.foodVerdict(live.find((f) => f.slug === slug), V.weekOf(today)); return fv.verdict + " " + V.dateLine(fv.whole, 2027, today); };
  assert.equal(say("mussels", 5, 15), "YES-ISH Landed now, best from early October.");
  assert.equal(say("langoustines", 7, 15), "YES-ISH Landed now, best from early October.");
});

test("a fish answers for all its coasts together", () => {
  const fv = verdictOf("cod");
  assert.equal(fv.verdict, "YES");
  assert.equal(V.dateLine(fv.whole, YEAR, TODAY), "All year, from the North East and South East.", "cod is landed somewhere all year, and the line says where");
  assert.equal(verdictOf("haddock").whole.allYear, true, "an all-year coast makes the fish all year");
  assert.equal(V.dateLine(verdictOf("oysters").whole, YEAR, TODAY), "All year.", "a variety in all year (rock oysters) makes the food's all year its own");
  assert.equal(V.dateLine(verdictOf("salmon-farmed").whole, YEAR, TODAY), "All year.", "every ring all year names none");
  const relay = { name: "T", slug: "t", colour: "#000000", varieties: [
    { name: "North East", ring: "region", weeks: [[1, 30, "in"]] }, { name: "South East", ring: "region", weeks: [[20, 52, "in"]] }] };
  assert.equal(V.dateLine(V.foodVerdict(relay, WEEK).whole, YEAR, TODAY), "All year.", "a year no one coast covers alone (mackerel) names none");
  assert.equal(V.dateLine(verdictOf("mackerel").whole, YEAR, TODAY), "All year.");
  const sw = fv.varieties.find((r) => r.name === "South West");
  assert.equal(V.phrase(sw, YEAR, TODAY), "A week or two left", "its Cornish ring still has its own season, to week 43");
});

test("sea bass is out of season on every coast while boats may not fish for it, weeks 6 to 12", () => {
  const bass = live.find((f) => f.slug === "sea-bass");
  for (let w = 1; w <= 52; w++) {
    const closed = w >= 6 && w <= 12;
    for (const v of bass.varieties) assert.equal(V.stateAt(v, w) === "", closed, v.name + ", week " + w);
  }
  const say = (m, d) => {
    const today = on(2027, m, d), fv = V.foodVerdict(bass, V.weekOf(today));
    return fv.verdict + " " + V.dateLine(fv.whole, 2027, today);
  };
  assert.equal(say(1, 1), "YES Until early February.");
  assert.equal(say(2, 4), "JUST A few days left.", "weeks 5 and 13 each hold an open day, so they count as open");
  assert.equal(say(2, 5), "NO From late March.");
  assert.equal(say(3, 26), "YES Until early February.");
});

test("rings run from the longest season to the shortest, ties in data order", () => {
  const food = { name: "T", varieties: [
    { name: "A", weeks: [[1, 10, "in"]] }, { name: "B", weeks: [[1, 20, "in"], [21, 30, "store"]] },
    { name: "C", weeks: [[5, 14, "avail"]] }, { name: "D", weeks: [[1, 52, "in"]] }] };
  assert.deepEqual(V.ringOrder(food), [3, 1, 0, 2]);
  assert.deepEqual(ringLines("lettuce").slice(0, 2).map((l) => l[0]), ["Glasshouse", "Little gem"]);
  for (const f of foods.concat(live)) {
    const order = V.ringOrder(f);
    assert.deepEqual(order.slice().sort((a, b) => a - b), f.varieties.map((_, i) => i), f.slug + ": every ring once");
  }
});

test("wild salmon cannot be sold: always NO, its line says why", () => {
  for (const w of [1, 26, 42]) {
    const fv = verdictOf("wild-salmon", w);
    assert.equal(fv.verdict, "NO");
    assert.equal(V.dateLine(fv.whole, YEAR, TODAY), "It cannot be sold in England, Wales or Scotland.");
  }
});

test("a tail to week 48 is JUST until late November: the week ends on 2 December but its middle is 29 November", () => {
  const food = { name: "T", slug: "t", colour: "#000000", varieties: [{ name: "", weeks: [[27, 35, "in"], [36, 48, "avail"]] }] };
  const fv = V.foodVerdict(food, WEEK);
  assert.equal(fv.verdict, "JUST");
  assert.equal(iso(V.endDate(fv.whole.until, YEAR)), "2026-12-02");
  assert.equal(V.dateLine(fv.whole, YEAR, TODAY), "Tailing off until late November.", "a tail is tailing off, not a last fortnight");
  // Tomatoes themselves: the outdoor crop's tail ends in October and the
  // glasshouse ring carries November.
  const t = verdictOf("tomatoes");
  assert.equal(t.verdict, "JUST");
  assert.equal(V.dateLine(t.whole, YEAR, TODAY), "Tailing off, a week or two left, then under glass until late November.");
});

test("a soft end says so once it is near: days left, then tailing off", () => {
  // In season to week 43, just about to week 48: a YES that becomes a
  // tail JUST, which the sentence admits in its last weeks only.
  const soft = [[23, 43, "in"], [44, 48, "avail"]];
  assert.equal(say(soft, on(2026, 9, 10)), "Until late October", "far off, as before");
  assert.equal(say(soft, on(2026, 10, 18)), "A week or two left, then tailing off until late November");
  assert.equal(say(soft, on(2026, 10, 25)), "A few days left, then tailing off until late November");
  assert.equal(say(soft, on(2026, 11, 5)), "Tailing off, two or three weeks left", "the tail itself");
  assert.equal(say(soft, on(2026, 11, 28)), "Tailing off, a few days left");
  assert.equal(say([[23, 43, "in"]], on(2026, 10, 25)), "A few days left", "a hard stop is the JUST line");
});

test("coming in: the phrase coarsens with distance and never names a day", () => {
  const forced = [[44, 52, "in"]];
  assert.equal(say(forced, on(2026, 10, 24)), "A few days away");
  assert.equal(say(forced, on(2026, 10, 18)), "A week or two away");
  assert.equal(say(forced, on(2026, 10, 4)), "Two or three weeks away");
  assert.equal(say(forced, on(2026, 9, 10)), "From early November", "mid-week is 1 November");
  assert.equal(say([[47, 52, "in"]], on(2026, 10, 1)), "From late November", "week 47 starts 19 November, its middle is the 22nd");
  assert.equal(say(forced, on(2026, 6, 1)), "Back in November");
  assert.equal(say([[40, 41, "in"]], on(2026, 10, 18)), "Back next October", "the same month next year");
  assert.equal(say([[18, 22, "avail"], [23, 39, "in"]], on(2026, 10, 18)), "First ones in May, in earnest in June");
  assert.equal(say([[40, 43, "avail"], [44, 52, "in"]], on(2026, 9, 29)), "First ones in a few days, in earnest from early November");
});

test("going out: a few days, a week or two, two or three weeks, then the month", () => {
  const toOct = [[1, 43, "in"]];
  assert.equal(say(toOct, on(2026, 10, 25)), "A few days left");
  assert.equal(say(toOct, on(2026, 10, 18)), "A week or two left");
  assert.equal(say(toOct, on(2026, 10, 4)), "Two or three weeks left");
  assert.equal(say([[1, 48, "in"]], on(2026, 10, 18)), "Until late November");
  assert.equal(say([[1, 52, "in"]], on(2026, 10, 18)), "All year");
  assert.equal(say([[36, 52, "in"]], on(2026, 10, 18)), "Until late December", "week 52 reads from its middle, 27 December");
});

test("the wrap: forced rhubarb in week 52 is YES until April", () => {
  const fv = verdictOf("rhubarb", 52);
  assert.equal(fv.verdict, "YES");
  assert.deepEqual(fv.whole.until, { week: 13, years: 1 });
  assert.equal(iso(V.endDate(fv.whole.until, YEAR)), "2027-04-01");
  assert.equal(V.dateLine(fv.whole, YEAR, on(2026, 12, 27)), "Until late March.");
  assert.equal(V.foodVerdict(bySlug.rhubarb, 2).whole.since, 10, "weeks since the run began count back over the year end");
});

test("thresholds: NEARLY within three weeks, NO before that", () => {
  assert.equal(verdictOf("rhubarb", 41).verdict, "NEARLY");
  assert.equal(verdictOf("rhubarb", 40).verdict, "NO");
  assert.equal(V.C.NEARLY_WEEKS, 3);
  assert.equal(V.C.JUST_WEEKS, 2);
});

test("isolated just-about weeks take the configured verdict (Cornish scallops as they were)", () => {
  const v = { name: "", weeks: [[14, 22, "avail"], [27, 35, "avail"], [36, 43, "in"], [44, 48, "avail"]] };
  assert.equal(V.varietyVerdict(v, 18).verdict, V.C.ISOLATED_AVAIL);
  assert.equal(V.varietyVerdict(v, 18).isolated, true);
  assert.equal(V.varietyVerdict(v, 30).verdict, "NEARLY");
  assert.equal(V.varietyVerdict(v, 45).verdict, "JUST");
  assert.equal(V.varietyVerdict(v, 45).tail, true);
});

test("a variety that is only ever just about", () => {
  const v = { name: "", weeks: [[10, 14, "avail"]] };
  assert.equal(V.varietyVerdict(v, 12).verdict, V.C.ISOLATED_AVAIL);
  const before = V.varietyVerdict(v, 8);
  assert.equal(before.verdict, "NEARLY");
  assert.deepEqual(before.from, { week: 10, years: 0 });
  assert.equal(before.inFrom, null);
  assert.equal(V.dateLine(before, 2026, V.midOfToday(8, 2026)), "A week or two away.");
  const after = V.varietyVerdict(v, 20);
  assert.equal(after.verdict, "NO");
  assert.deepEqual(after.from, { week: 10, years: 1 });
});

test("the whole food is NEARLY when its soonest ring is", () => {
  const food = {
    name: "T", slug: "t", colour: "#000000",
    varieties: [
      { name: "A", weeks: [[20, 25, "in"]] },
      { name: "B", weeks: [[44, 48, "in"]] },
      { name: "C", weeks: [[46, 50, "in"]] }
    ]
  };
  const fv = V.foodVerdict(food, 42);
  assert.equal(fv.verdict, "NEARLY");
  assert.deepEqual(fv.whole.from, { week: 44, years: 0 });
});

test("calendar dates, for the as-of line and the week range only", () => {
  assert.equal(V.fmtDate(new Date(2026, 9, 29)), "29th October");
  assert.equal(V.fmtDate(new Date(2026, 3, 2)), "2nd April");
  assert.equal(V.fmtDate(new Date(2026, 10, 21)), "21st November");
  assert.equal(V.fmtDateYear(TODAY), "18th October 2026");
  assert.equal(V.fmtRange(42, 2026), "15th–21st October");
  assert.equal(V.fmtRange(5, 2026), "29th January – 4th February");
  assert.equal(V.fmtRange(52, 2026), "24th–31st December");
  assert.equal(V.fmtRange(1, 2027), "1st–7th January");
  assert.equal(V.dateHtml("15th–21st October"), "15<sup>th</sup>–21<sup>st</sup> October");
  assert.equal(V.dateHtml("22nd October 2026"), "22<sup>nd</sup> October 2026");
  assert.deepEqual(V.datePieces("3rd May"), [["3", false], ["rd", true], [" May", false]]);
  assert.equal(V.dateHtml("Late October"), "Late October", "no number, nothing raised");
  const ords = [1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 31].map((n) => n + V.ordinal(n));
  assert.deepEqual(ords, ["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "23rd", "31st"]);
});

test("the weekly digest for week 42: its lists, by kind, by time left", () => {
  const now = V.nowLists(foods, groups, WEEK, YEAR, TODAY);
  const slugs = (list) => V.flatten(list).map((i) => i.slug);
  assert.ok(slugs(now.onway).includes("rhubarb"));
  assert.ok(slugs(now.onway).includes("jerusalem-artichokes"));
  assert.ok(slugs(now.last).includes("celery"));
  assert.ok(slugs(now.last).includes("basil"));
  assert.ok(slugs(now.last).includes("tomatoes"));
  const stillVeg = now.still.find((k) => k.kind === "veg");
  assert.ok(stillVeg.items.map((i) => i.slug).includes("celeriac"));
  assert.ok(!slugs(now.arrived).includes("celeriac"), "all-year foods never just arrived");
  V.flatten(now.arrived).forEach((i) => assert.ok(i.since < V.C.NEW_WEEKS));
  // A food that is YES every week is in All year, and in no other list.
  assert.ok(slugs(now.allyear).includes("mushrooms-cultivated"));
  assert.ok(!slugs(now.still).includes("mushrooms-cultivated"));
  V.flatten(now.allyear).forEach((i) => assert.equal(i.verdict, "YES", i.slug));
  // Kinds come in the order of groups.yml, and each kind appears once.
  const order = ["veg", "fruit", "wild", "herbs", "fish", "meat"];
  ["arrived", "last", "onway", "still", "allyear", "store", "glass", "landed"].forEach((name) => {
    const kinds = now[name].map((k) => k.kind);
    assert.deepEqual(kinds, order.filter((k) => kinds.includes(k)), name + " is in kind order");
    assert.equal(new Set(kinds).size, kinds.length);
  });
  // Within a kind, last chance and on the way run soonest first; just
  // arrived and great now run A to Z by food, then variety.
  const ascending = (items) => items.every((it, i) => i === 0 || items[i - 1].days === null ||
    (it.days !== null && items[i - 1].days <= it.days) || it.days === null);
  now.last.forEach((k) => assert.ok(ascending(k.items), "last chance " + k.kind));
  now.onway.forEach((k) => assert.ok(ascending(k.items), "on the way " + k.kind));
  const keys = (items) => items.map((i) => i.name + " " + i.variety);
  now.arrived.concat(now.still, now.allyear).forEach((k) => assert.deepEqual(keys(k.items), keys(k.items).slice().sort(), k.kind + " is A to Z"));
  // Each item is the whole food, unnamed by variety.
  assert.equal(V.flatten(now.onway).find((i) => i.slug === "rhubarb").variety, "");
  // YES-ISH foods are in the storage and glasshouse lists alone.
  V.flatten(now.store).concat(V.flatten(now.glass)).forEach((i) => assert.equal(i.verdict, "YES-ISH", i.slug));
  assert.ok(slugs(now.glass).includes("pak-choi"));
  // Lines are the new phrasing, never a calendar date.
  V.flatten(now.last).concat(V.flatten(now.onway), V.flatten(now.still)).forEach((i) => {
    assert.ok(!/\d/.test(i.line), i.name + ": " + i.line);
  });
  assert.equal(V.flatten(now.last).find((i) => i.slug === "celery").line, "A week or two left");
  // Nothing appears twice.
  const all = slugs(now.arrived).concat(slugs(now.last), slugs(now.onway), slugs(now.still), slugs(now.store), slugs(now.glass));
  assert.equal(new Set(all).size, all.length);
  // With no groups given, everything is one unnamed kind.
  const plain = V.nowLists(foods, [], WEEK, YEAR, TODAY);
  assert.equal(plain.last.length, 1);
  assert.equal(plain.last[0].kind, "");
});

test("one band on Now for fish and plants past their best, and nothing twice", () => {
  const day = on(2027, 5, 15), now = V.nowLists(live, groups, V.weekOf(day), 2027, day);
  const slugs = V.flatten(now.landed).map((i) => i.slug);
  for (const slug of ["mussels", "langoustines", "kale"]) assert.ok(slugs.includes(slug), slug);
  V.flatten(now.landed).forEach((i) => assert.equal(i.verdict, "YES-ISH", i.slug));
  const all = Object.keys(now).flatMap((list) => V.flatten(now[list]).map((i) => i.slug));
  assert.equal(new Set(all).size, all.length);
});

test("last chance and on the way group by one timing, soonest first, A to Z within", () => {
  const now = V.nowLists(foods, groups, WEEK, YEAR, TODAY);
  ["last", "onway"].forEach((name) => {
    const grouped = V.byPhrase(now[name]);
    const phrases = grouped.map((g) => g.phrase);
    assert.equal(new Set(phrases).size, phrases.length, name + ": each timing once");
    assert.equal(grouped.reduce((n, g) => n + g.items.length, 0), V.flatten(now[name]).length, name + ": every food once");
    grouped.forEach((g) => {
      g.items.forEach((i) => assert.equal(i.when, g.phrase));
      assert.ok(!/first ones|in earnest|about now|then /i.test(g.phrase), name + ": " + g.phrase + " is one timing");
      const names = g.items.map((i) => i.name + " " + i.variety);
      assert.deepEqual(names, names.slice().sort(), name + " " + g.phrase + " is A to Z");
    });
    const soonest = grouped.map((g) => Math.min(...g.items.map((i) => (i.whenDays === null ? Infinity : i.whenDays))));
    soonest.forEach((d, i) => assert.ok(i === 0 || soonest[i - 1] <= d, name + " groups run soonest first"));
  });
  const last = V.byPhrase(now.last);
  assert.ok(last.find((g) => g.phrase === "A week or two left").items.some((i) => i.slug === "celery"));
  const onway = V.byPhrase(now.onway);
  assert.ok(onway.find((g) => g.phrase === "A week or two away").items.some((i) => i.slug === "jerusalem-artichokes"));
  assert.deepEqual(V.byPhrase([]), []);
});

test("on the way out groups by distance alone: the tail and the sequel are asides, not groups", () => {
  // Basil tails off and celery stops hard, both after week 43; tomatoes
  // go on under glass. On Now all three are one group, "A week or two
  // left", and only tomatoes carries an aside.
  const now = V.nowLists(foods, groups, WEEK, YEAR, TODAY);
  const last = V.byPhrase(now.last);
  const group = last.find((g) => g.items.some((i) => i.slug === "celery"));
  assert.equal(group.phrase, "A week or two left");
  const slugs = group.items.map((i) => i.slug);
  assert.ok(slugs.includes("basil"), "a tail is not a group of its own");
  assert.ok(slugs.includes("tomatoes"), "a sequel is not a group of its own");
  const item = (slug) => group.items.find((i) => i.slug === slug);
  assert.equal(item("basil").aside, "");
  assert.equal(item("celery").aside, "");
  assert.equal(item("tomatoes").aside, "then under glass until late November");
  assert.equal(item("tomatoes").line, "Tailing off, a week or two left, then under glass until late November");
  last.forEach((g) => assert.match(g.phrase, /^(A few days left|A week or two left|Two or three weeks left|Until )/, g.phrase));
  V.byPhrase(now.onway).forEach((g) => assert.match(g.phrase, /^(A few days away|A week or two away|Two or three weeks away|From |In |Next )/, g.phrase));
});

test("a rating's state is its number, or its label where there is none", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map((rating) => V.ratingState({ rating })), ["best", "best", "ok", "ok", "avoid"]);
  assert.deepEqual(["Best Choice", "OK", "Avoid"].map((label) => V.ratingState({ label })), ["best", "ok", "avoid"]);
  assert.equal(V.ratingState({ rating: 5, label: "OK" }), "avoid", "a number beats a label");
  assert.equal(V.ratingState({ stock: "North Sea" }), "");
});

test("a fish's group comes from all its ratings", () => {
  const group = (...ratings) => V.fishGroup({ ratings: ratings.map((r) => (typeof r === "number" ? { rating: r } : r)) });
  const abroad = (rating) => ({ rating, uk: false });
  assert.equal(group(2), "yes-if");
  assert.equal(group(1, 3, 4), "yes-if", "some best, no avoid");
  assert.equal(group(2, 5), "depends", "some best, some avoid");
  assert.equal(group(2, 3, 5), "depends");
  assert.equal(group(3), "ok");
  assert.equal(group(4, 5), "ok", "no best, some OK");
  assert.equal(group(5, 5), "avoid", "all avoid");
  assert.equal(group(), "none");
  assert.equal(group(5, abroad(2)), "depends", "a source outside the UK counts as any other");
  assert.equal(group(1, abroad(5)), "depends");
  assert.equal(group(abroad(1)), "yes-if");
  assert.equal(group({ label: "Best Choice" }, { label: "OK" }), "yes-if", "a label counts as a number does");
});

test("a fish hangs between its best and worst rating, and is in season on YES or JUST alone", () => {
  const uk = (...ratings) => ({ ratings: ratings.map((r) => ({ rating: r })) });
  assert.deepEqual(V.fishDepths(uk(2, 1, 4, 5)), { best: "best", worst: "avoid", dots: { best: 2, ok: 1, avoid: 1 } });
  assert.deepEqual(V.fishDepths(uk(3, 4)), { best: "ok", worst: "ok", dots: { best: 0, ok: 2, avoid: 0 } });
  assert.deepEqual(V.fishDepths({ ratings: [{ rating: 5 }, { rating: 2, uk: false }] }), { best: "best", worst: "avoid", dots: { best: 1, ok: 0, avoid: 1 } }, "one from abroad counts");
  assert.deepEqual(V.fishDepths({ ratings: [] }), { best: null, worst: null, dots: { best: 0, ok: 0, avoid: 0 } });
  assert.deepEqual(["YES", "JUST", "YES-ISH", "NEARLY", "NO"].filter(V.inSeason), ["YES", "JUST"]);
});

test("the second question follows the first one's answer", () => {
  const cod = { slug: "cod", name: "Cod" };
  for (const verdict of ["YES", "JUST", "YES-ISH", "NEARLY"]) assert.equal(V.fishQuestion(cod, verdict), "Should it be cod?", verdict);
  assert.equal(V.fishQuestion(cod, "NO"), "And should it be?");
  assert.equal(V.fishQuestion({ name: "John Dory", said: "John Dory" }, "YES"), "Should it be John Dory?");
  const salmon = bySlug["wild-salmon"];
  assert.equal(verdictOf("wild-salmon").verdict, "NO");
  assert.equal(V.fishQuestion(salmon, "NO"), "Should it be wild salmon?", "a food that cannot be sold is always NO, so its question names it");
});

test("the 43 fish fall into five groups of 12, 13, 14, 3 and 1", () => {
  const entries = loadYaml(path.join(DATA, "sustainability.yml"));
  const counts = { "yes-if": 0, depends: 0, ok: 0, avoid: 0, none: 0 };
  entries.forEach((s) => { counts[V.fishGroup(s)]++; });
  assert.deepEqual(counts, { "yes-if": 12, depends: 13, ok: 14, avoid: 3, none: 1 });
});

test("quotations are stable for a food for a week and prefer pinned lines", () => {
  const quotes = {
    yes: [{ text: "a", by: "x" }, { text: "b", by: "y" }, { text: "p", by: "z", foods: ["rhubarb"] }],
    yesish: [{ text: "s", by: "x" }],
    no: [{ text: "c", by: "x" }]
  };
  assert.equal(V.pickQuote(quotes, "YES", "rhubarb", 42).text, "p");
  assert.equal(V.pickQuote(quotes, "YES-ISH", "apples", 20).text, "s", "YES-ISH draws from yesish");
  const q1 = V.pickQuote(quotes, "YES", "kale", 42), q2 = V.pickQuote(quotes, "YES", "kale", 42);
  assert.equal(q1, q2);
  assert.equal(V.pickQuote(quotes, "NEVER", "bananas", 42), null);
});

test("plants Helen corrected answer as their sources say, through the year", () => {
  const spans = (slug) => {
    const f = live.find((x) => x.slug === slug), out = [];
    for (let w = 1; w <= 52; w++) {
      const v = V.foodVerdict(f, w).verdict, last = out[out.length - 1];
      if (last && last[0] === v) last[2] = w; else out.push([v, w, w]);
    }
    return out.map(([v, a, b]) => `${v} ${a}-${b}`).join(", ");
  };
  assert.equal(spans("marrow"), "NO 1-23, NEARLY 24-30, YES 31-43, JUST 44-48, NO 49-52");
  assert.equal(spans("pumpkin"), "YES-ISH 1-13, NO 14-32, NEARLY 33-35, YES 36-50, JUST 51-52");
  assert.equal(spans("squash"), "YES-ISH 1-13, NO 14-32, NEARLY 33-39, YES 40-50, JUST 51-52");
  assert.equal(spans("wild-garlic"), "NO 1-1, NEARLY 2-8, YES 9-18, JUST 19-26, NO 27-52");
  assert.equal(spans("lettuce"), "YES-ISH 1-13, YES 14-46, JUST 47-48, YES-ISH 49-52");
  assert.equal(spans("aubergine"), "NO 1-5, NEARLY 6-8, YES-ISH 9-43, NO 44-52");
  assert.equal(V.dateLine(V.foodVerdict(live.find((f) => f.slug === "aubergine"), 20).whole, 2027, V.midOfToday(20, 2027)), "Under glass until late October.");
});
