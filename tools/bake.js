// Bake today's verdicts into _data/baked.json, which the Liquid templates
// read, so that the HTML is right for anything that does not run
// JavaScript: link previews, search engines, no-JS visitors. The browser
// recomputes everything from the same module (assets/verdict.js) for
// whatever day the visitor opens the page. Also writes _data/shown.json,
// the foods as the site shows them (tools/shown.js), which every template
// reads in place of foods.yml.
//
// usage: node tools/bake.js                     bake for today
//        node tools/bake.js --date 2026-10-18   bake for a given day
//
// Run before `bundle exec jekyll build`; tools/build.sh does both.
"use strict";
const fs = require("fs");
const path = require("path");
const V = require("../assets/verdict.js");
const { loadYaml } = require("./yaml.js");
const { shownFoods } = require("./shown.js");

const ROOT = path.resolve(__dirname, "..");
const DATA = path.join(ROOT, "_data");

// The build day is the UK's day, whatever zone the build runs in.
function today() {
  const at = process.argv.indexOf("--date");
  const given = at >= 0 ? process.argv[at + 1] : null;
  if (!given) return V.ukToday();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(given)) throw new Error("--date must be YYYY-MM-DD, not " + given);
  const [y, m, d] = given.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

function isoDate(d) {
  const p = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}

// "Yes", "Yes-ish", "Nearly".
function titleWord(verdict) {
  return verdict.charAt(0) + verdict.slice(1).toLowerCase();
}

function main() {
  const foods = shownFoods(loadYaml(path.join(DATA, "foods.yml")));
  fs.writeFileSync(path.join(DATA, "shown.json"), JSON.stringify(foods) + "\n");
  const groups = loadYaml(path.join(DATA, "groups.yml"));
  const quotes = loadYaml(path.join(DATA, "quotes.yml"));
  const never = fs.existsSync(path.join(DATA, "never.yml")) ? loadYaml(path.join(DATA, "never.yml")) : [];
  const date = today();
  const week = V.weekOf(date);
  const year = date.getFullYear();

  const baked = {
    asof: isoDate(date),
    // Dates as text ("22nd October 2026", for meta tags) and as HTML with
    // the ordinal's letters raised, for the page.
    asofText: V.fmtDateYear(date),
    asofHtml: V.dateHtml(V.fmtDateYear(date)),
    week: week,
    year: year,
    range: V.fmtRange(week, year),
    rangeHtml: V.dateHtml(V.fmtRange(week, year)),
    foods: {},
    labels: {},
    now: V.nowLists(foods, groups, week, year, date)
  };
  baked.phrases = { last: V.byPhrase(baked.now.last), onway: V.byPhrase(baked.now.onway) };
  baked.az = { arrived: V.azList(baked.now.arrived) };

  // Per food: the verdict and date line for the whole food, its season in
  // months (`season`, the page's "In season July to October."), and its
  // rings longest season first (`rings`, indexes into its varieties), each
  // with its own phrase (`ringLines`, by index), for the dial and its ring
  // list.
  foods.forEach((f) => {
    const fv = V.foodVerdict(f, week);
    const q = V.pickQuote(quotes, fv.verdict, f.slug, week);
    baked.foods[f.slug] = {
      verdict: fv.verdict,
      word: titleWord(fv.verdict),
      line: V.dateLine(fv.whole, year, date),
      season: V.seasonWords(f.varieties, year),
      rings: V.ringOrder(f),
      ringLines: fv.varieties.map((r) => V.phrase(r, year, date)),
      since: fv.whole.since === undefined ? null : fv.whole.since,
      quote: q ? { text: q.text, by: q.by } : null
    };
  });
  // A fish's second verdict: its `group` (yes-if, depends, ok, avoid or
  // none) and its question (`ask`), which turns on the day's verdict. Its
  // word and lines are read from sustainability.yml itself.
  const bySlug = Object.fromEntries(foods.map((f) => [f.slug, f]));
  loadYaml(path.join(DATA, "sustainability.yml")).forEach((s) => {
    const b = baked.foods[s.slug];
    b.sustainability = { group: V.fishGroup(s), ask: V.fishQuestion(bySlug[s.slug], b.verdict) };
  });
  // Each variety's name as a list shows it in brackets, by index, for the
  // calendar and the calendar feed; "" for an unnamed variety.
  foods.forEach((f) => { baked.labels[f.slug] = f.varieties.map(V.varietyLabel); });
  never.forEach((n) => {
    const q = V.pickQuote(quotes, "NEVER", n.slug, week);
    baked.foods[n.slug] = {
      verdict: "NEVER", word: "Never", line: n.line, rings: [], ringLines: [], since: null,
      quote: q ? { text: q.text, by: q.by } : null
    };
  });

  const out = path.join(DATA, "baked.json");
  fs.writeFileSync(out, JSON.stringify(baked, null, 1) + "\n");
  console.log("baked " + Object.keys(baked.foods).length + " verdicts for " + baked.asofText +
    " (week " + week + ") into _data/baked.json");
}

main();
