// The fish page as built: every rated fish in its group, at the depth of
// its ratings, in the sea and in the list; the seas' names clear of each
// other; the switch and the visitor's week in a real browser; and the
// nav's items on one line at 320px. The browser tests serve _site over a
// routed origin, as the charts test does, and are skipped without
// Playwright on NODE_PATH.
//
// usage: node --test tests/build/fish.test.js   (after sh tools/build.sh)
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { loadYaml } = require("../../tools/yaml.js");
const { shownFoods } = require("../../tools/shown.js");
const V = require("../../assets/verdict.js");

const ROOT = path.resolve(__dirname, "..", "..");
const SITE = path.join(ROOT, "_site");
const foods = Object.fromEntries(shownFoods(loadYaml(path.join(ROOT, "_data", "foods.yml"))).map((f) => [f.slug, f]));
const ratings = loadYaml(path.join(ROOT, "_data", "sustainability.yml"));
const baked = JSON.parse(fs.readFileSync(path.join(ROOT, "_data", "baked.json"), "utf8"));
const html = fs.readFileSync(path.join(SITE, "fish", "index.html"), "utf8");
const GROUPS = ["yes-if", "depends", "ok", "avoid"];
const BANDS = ["best", "ok", "avoid"];

const config = loadYaml(path.join(ROOT, "_config.yml"));
const BASE = (config.baseurl || "").replace(/\/$/, "");
const ORIGIN = "http://site.test";
const TYPES = { html: "text/html", css: "text/css", js: "text/javascript", json: "application/json", svg: "image/svg+xml", woff2: "font/woff2" };
let chromium = null;
try { ({ chromium } = require("playwright")); } catch (e) { chromium = null; }
const needsBrowser = { skip: !chromium && "playwright is not on NODE_PATH" };

const inGroup = (key) => ratings.filter((s) => V.fishGroup(s) === key).map((s) => foods[s.slug])
  .sort((a, b) => a.name.localeCompare(b.name, "en-GB")).map((f) => f.slug);
const out = (slug, week) => !["YES", "JUST"].includes(V.foodVerdict(foods[slug], week).verdict);
const text = (h) => h.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const seas = [...html.matchAll(/<svg class="sea [\s\S]*?<\/svg>/g)].map((m) => m[0]);
const sections = html.split('<section class="fish-group"').slice(1);

test("four groups in order, each with its fish A to Z and both counts", () => {
  assert.equal(sections.length, 4);
  GROUPS.forEach((key, i) => {
    const slugs = [...sections[i].matchAll(/<li class="fish-row[^"]*" data-slug="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(slugs, inGroup(key), key);
    assert.match(sections[i], new RegExp(`n-season">${slugs.filter((s) => !out(s, baked.week)).length}<.*n-all">${slugs.length}<`), key);
  });
  for (const f of ratings.filter((s) => V.fishGroup(s) === "none")) assert.ok(html.includes(`The guide doesn’t rate ${V.foodSaid(foods[f.slug])}.`), f.slug);
});

test("a row has every line to ask for, or a yes-if fish its best one, and a dot for each rating", () => {
  for (const s of ratings) {
    const group = V.fishGroup(s);
    if (group === "none") continue;
    const row = html.match(new RegExp(`<li class="fish-row[^"]*" data-slug="${s.slug}"[\\s\\S]*?</li>`))[0];
    const said = [...row.matchAll(/<p><svg[\s\S]*?<\/svg>\s*<span>([\s\S]*?)<\/span><\/p>/g)].map((m) => m[1].replace(/<\/?span[^>]*>/g, ""));
    const want = group === "yes-if"
      ? s.lines.filter((l) => l.state === "best").map((l) => `<strong>${l.strong}</strong>${!l.text || l.text[0] === "," ? "" : " "}${l.text}`)
      : BANDS.flatMap((b) => s.lines.filter((l) => l.state === b)).map((l) => `<strong>${{ best: "Best Choice", ok: "OK", avoid: "Avoid" }[l.state]}</strong> ${l.text}`);
    assert.deepEqual(said, want, s.slug);
    const states = s.ratings.map(V.ratingState);
    const dots = row.split('class="fish-dots"')[1].split("<span>").slice(1).map((b) => (b.match(/<i>/g) || []).length);
    assert.deepEqual(dots, BANDS.map((b) => states.filter((r) => r === b).length), s.slug);
  }
});

test("the middle band is OK all over the page, and Source data gives its full name", () => {
  const names = seas.map((s) => s.match(/<text class="sea-band[^>]*>[\s\S]*?<\/text>/g).map(text));
  assert.deepEqual(names, [["Best Choice", "OK", "Avoid"], ["Best", "OK"], ["Best", "OK", "Avoid"], ["Best", "OK", "Avoid"], ["Best", "OK", "Avoid"]]);
  assert.ok(!/needs improvement/i.test(html));
  assert.match(fs.readFileSync(path.join(SITE, "sources", "index.html"), "utf8"), /OK - Needs Improvement/);
  assert.equal(new Set(ratings.map((s) => s.as_of)).size, 1, "the page's credit names one edition, and the fish are from several");
  const exceptions = ratings.filter((s) => V.fishGroup(s) === "avoid" && s.lines.some((l) => l.state !== "avoid"));
  assert.deepEqual(exceptions, [], "the avoid group says it has no exceptions");
  assert.deepEqual(ratings.filter((s) => s.ratings.some((r) => r.uk === false)).map((s) => s.slug), ["cod", "halibut"], "the dots' note names these two's imports");
});

// The bands of a sea, as [name, top, bottom], and its symbols by fish.
function read(svg) {
  const bands = [...svg.matchAll(/class="band-(\w+)"[^>]* y="([\d.]+)"[^>]* height="([\d.]+)"/g)].map((m) => ({ name: m[1], top: +m[2], bottom: +m[2] + +m[3] }));
  const fish = {};
  for (const g of svg.matchAll(/<a class="hang([^"]*)" data-slug="([^"]+)"[^>]* style[^>]*>([\s\S]*?)<\/a>/g)) {
    fish[g[2]] = { out: g[1].includes("is-out"), uses: [...g[3].matchAll(/href="#sea-(\w+)"[^>]* y="([\d.]+)" width="(\d+)" height="([\d.]+)"/g)].map((m) => {
      const top = +m[2], bottom = top + +m[4];
      const band = bands.find((b) => top >= b.top && bottom <= b.bottom);
      return { symbol: m[1], band: band && band.name, width: +m[3] };
    }) };
  }
  return fish;
}
test("every rated fish hangs at its best rating, large, and at its worst, small, in both seas", () => {
  assert.equal(seas.length, 5);
  const wide = read(seas[0]), small = Object.assign({}, ...seas.slice(1).map(read));
  const rated = ratings.filter((s) => V.fishGroup(s) !== "none");
  assert.deepEqual(Object.keys(wide).sort(), rated.map((s) => s.slug).sort());
  for (const s of rated) {
    const states = BANDS.filter((b) => s.ratings.some((r) => V.ratingState(r) === b));
    const best = states[0], worst = states[states.length - 1];
    for (const sea of [wide, small]) {
      const got = sea[s.slug];
      assert.deepEqual(got.uses.map((u) => [u.symbol, u.band]), best === worst ? [[best, best]] : [[best, best], [worst, worst]], s.slug);
      if (got.uses[1]) assert.ok(got.uses[0].width > got.uses[1].width, s.slug);
      assert.equal(got.out, out(s.slug, baked.week), s.slug);
    }
  }
});

function fileFor(url) {
  let p = decodeURIComponent(new URL(url).pathname);
  if (BASE && p.startsWith(BASE)) p = p.slice(BASE.length);
  if (p.endsWith("/")) p += "index.html";
  const file = path.join(SITE, p);
  return file.startsWith(SITE) && fs.existsSync(file) ? file : null;
}
async function open(browser, width, day, url = "/fish/", js = true) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce", javaScriptEnabled: js });
  if (js) await context.clock.install({ time: new Date(day + "T12:00:00") });
  await context.route("**/*", (route) => {
    const file = fileFor(route.request().url());
    if (!file) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ contentType: TYPES[path.extname(file).slice(1)] || "application/octet-stream", body: fs.readFileSync(file) });
  });
  const page = await context.newPage();
  await page.goto(ORIGIN + BASE + url, { waitUntil: "networkidle" });
  return page;
}

test("no two words or two fish in a sea touch, and no word leaves its drawing, at any width", needsBrowser, async () => {
  const browser = await chromium.launch();
  try {
    await Promise.all([320, 390, 820, 1023, 1024, 1280, 1920].map(async (width) => {
      const page = await open(browser, width, "2027-01-02");
      const found = await page.evaluate(() => {
        // Each word's or fish's own box, turned with it, as four points.
        const quad = (t) => {
          const b = t.getBBox(), m = t.getScreenCTM();
          return [[b.x, b.y], [b.x + b.width, b.y], [b.x + b.width, b.y + b.height], [b.x, b.y + b.height]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
        };
        // Apart when a line along any side of either parts them.
        const apart = (p, q) => [p, q].some((s) => s.some((a, i) => {
          const c = s[(i + 1) % 4], n = [c[1] - a[1], a[0] - c[0]];
          const on = (r) => r.map((v) => v[0] * n[0] + v[1] * n[1]);
          const P = on(p), Q = on(q);
          return Math.max(...P) <= Math.min(...Q) || Math.max(...Q) <= Math.min(...P);
        }));
        const bad = []; let names = 0;
        document.querySelectorAll(".sea").forEach((svg) => {
          const box = svg.getBoundingClientRect();
          if (!box.width) return;
          const all = [...svg.querySelectorAll("text")].map((t) => ({ t: t.textContent, q: quad(t) }));
          names += svg.querySelectorAll(".sea-name").length;
          all.forEach((a, i) => {
            if (a.q.some(([x, y]) => y < box.top || y > box.bottom || x < 0 || x > innerWidth)) bad.push(a.t + " leaves the drawing");
            all.slice(i + 1).forEach((b) => { if (!apart(a.q, b.q)) bad.push(a.t + " touches " + b.t); });
          });
          // Half a pixel in on each side: neighbouring lanes' boxes may meet.
          const fish = [...svg.querySelectorAll(".sea-tap")].map((r) => {
            const b = r.getBoundingClientRect(), [l, t, x, y] = [b.left + 0.5, b.top + 0.5, b.right - 0.5, b.bottom - 0.5];
            return { t: r.closest("[data-slug]").dataset.slug, q: [[l, t], [x, t], [x, y], [l, y]] };
          });
          fish.forEach((a, i) => fish.slice(i + 1).forEach((b) => { if (!apart(a.q, b.q)) bad.push(a.t + "'s fish touches " + b.t + "'s"); }));
        });
        return { bad, names };
      });
      assert.deepEqual(found.bad, [], "at " + width);
      assert.equal(found.names, ratings.length - 1, "at " + width);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, "sideways scroll at " + width);
    }));
  } finally { await browser.close(); }
});

test("a fish's name and symbols link to its page, for a pointer alone, and light up with its line", needsBrowser, async () => {
  for (const svg of seas) {
    const links = [...svg.matchAll(/<a class="hang[^"]*" data-slug="([^"]+)" href="([^"]+)" tabindex="-1" aria-hidden="true"/g)];
    assert.equal(links.length, svg.match(/<a /g).length);
    for (const [, slug, href] of links) assert.equal(href, `${BASE}/${slug}/`);
    for (const slug of new Set(links.map((l) => l[1]))) assert.equal(links.filter((l) => l[1] === slug).length, 2, slug + ": its name and its symbols");
  }
  const browser = await chromium.launch();
  try {
    await Promise.all([[320, ".sea-small"], [820, ".sea-small"], [1280, ".sea-wide"]].map(async ([width, sea]) => {
      const page = await open(browser, width, "2027-01-02");
      // Cod is in season in that week and red mullet is not.
      for (const slug of ["cod", "red-mullet"]) for (const part of ["text", ".sea-tap >> nth=0", ".sea-tap >> nth=1"]) for (const mode of ["season", "all"]) {
        await page.click(`label[for="fish-${mode}"]`);
        await page.locator(`${sea} a[data-slug="${slug}"] ${part}`).hover();
        const lit = await page.evaluate(([s, sel]) => {
          const svg = document.querySelector(`${sel} [data-slug="${s}"]`).closest("svg");
          const show = (n) => getComputedStyle(n).opacity;
          return {
            own: [...svg.querySelectorAll(`[data-slug="${s}"]`)].map(show),
            rest: [...new Set([...svg.querySelectorAll(`.hang:not([data-slug="${s}"])`)].map(show))],
            line: getComputedStyle(svg.querySelector(`g[data-slug="${s}"] path`)).strokeWidth,
            name: getComputedStyle(svg.querySelector(`[data-slug="${s}"] text`)).textDecorationLine
          };
        }, [slug, sea]);
        assert.deepEqual(lit, { own: ["1", "1", "1"], rest: ["0.25"], line: "2.5px", name: "underline" }, `${slug} ${part} at ${width}, ${mode}`);
      }
      await page.mouse.move(0, 0);
      assert.equal(await page.locator(".sea.is-lit").count(), 0, "and out again");
      await page.locator(`${sea} a[data-slug="cod"] .sea-tap >> nth=0`).click();
      assert.equal(new URL(page.url()).pathname, BASE + "/cod/");
    }));
    // Tab reaches the list's links and none of the sea's.
    const page = await open(browser, 1280, "2027-01-02");
    await page.focus("#fish-season");
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => Boolean(document.activeElement.closest(".fish-row"))), true);
  } finally { await browser.close(); }
});

// What a visitor sees: the rows shown with their tags, the seas' faded
// fish, and the counts.
function seen(page) {
  return page.evaluate(() => ({
    rows: [...document.querySelectorAll(".fish-row")].filter((r) => r.offsetParent).map((r) => {
      const tag = r.querySelector(".verdict-tag");
      return [r.dataset.slug, tag.offsetParent ? tag.textContent : ""];
    }),
    faded: [...document.querySelectorAll(".hang")].filter((h) => getComputedStyle(h).opacity !== "1").map((h) => h.dataset.slug),
    counts: [...document.querySelectorAll(".fish-group .count")].map((c) => parseInt(c.innerText, 10))
  }));
}
test("the switch shows the week's fish or every fish, for the visitor's week", needsBrowser, async () => {
  const browser = await chromium.launch();
  const order = GROUPS.flatMap(inGroup);
  try {
    for (const day of ["2027-01-02", "2027-03-02", "2026-11-03"]) {
      const [y, m, d] = day.split("-").map(Number);
      const week = V.weekOf(new Date(y, m - 1, d, 12));
      const page = await open(browser, 1280, day);
      let now = await seen(page);
      assert.deepEqual(now.rows, order.filter((s) => !out(s, week)).map((s) => [s, ""]), day);
      assert.deepEqual([...new Set(now.faded)].sort(), order.filter((s) => out(s, week)).sort(), day);
      assert.deepEqual(now.counts, GROUPS.map((g) => inGroup(g).filter((s) => !out(s, week)).length), day);
      // By keyboard: the switch is a radio group.
      await page.focus("#fish-season");
      await page.keyboard.press("ArrowRight");
      now = await seen(page);
      assert.deepEqual(now.rows, order.map((s) => [s, out(s, week) ? V.foodVerdict(foods[s], week).verdict : ""]), day);
      assert.deepEqual(now.faded, [], day);
      assert.deepEqual(now.counts, GROUPS.map((g) => inGroup(g).length), day);
    }
    const still = await open(browser, 390, null, "/fish/", false);
    assert.deepEqual((await seen(still)).rows.map((r) => r[0]), order.filter((s) => !out(s, baked.week)), "without JavaScript");
    await still.click('label[for="fish-all"]');
    assert.equal((await seen(still)).rows.length, order.length, "All fish without JavaScript");
  } finally { await browser.close(); }
});

test("the nav is on one line at 320px, on home with its magnifier too, and no two tap areas meet", needsBrowser, async () => {
  const browser = await chromium.launch();
  try {
    for (const [url, items] of [["/", 6], ["/fish/", 5]]) {
      const page = await open(browser, 320, "2027-01-02", url);
      const got = await page.evaluate(() => [...document.querySelectorAll(".site-header .site-nav a")].map((a) => {
        const r = a.getBoundingClientRect(), b = getComputedStyle(a, "::before");
        const width = parseFloat(b.width), left = a.matches(".search-link") ? r.left + parseFloat(b.left) : r.left + r.width / 2 - width / 2;
        return { top: Math.round(r.top + r.height / 2), left: r.left, right: r.right, tapLeft: left, tapRight: left + width };
      }));
      assert.equal(got.length, items, url);
      assert.equal(new Set(got.map((g) => g.top)).size, 1, url + " wraps");
      assert.ok(got[0].left >= 15.5 && got[items - 1].right <= 304.5, url + " leaves the page's gutters");
      got.slice(1).forEach((g, i) => assert.ok(g.tapLeft >= got[i].tapRight - 0.5, `${url}: item ${i + 1}'s tap area runs ${(got[i].tapRight - g.tapLeft).toFixed(1)}px into the next`));
    }
  } finally { await browser.close(); }
});
