// A dev-only review page for a branch that moves seasons: each food as the
// site has it on main (its foods.yml, answered by its verdict.js) beside
// the food as this tree has it. First the foods whose verdict changes this
// week, then every food by how many weeks of the year its verdict changes,
// then a card each in that order: both dials, both years of verdicts, and
// how far each ring moved.
//
// The dials are drawn as season-wheel.html draws them: one ring per
// variety, longest season outside, January at the top. Writes one
// self-contained file, and main's two files into tmp/before/. Nothing in
// the build or the deploy runs this, so the page never ships.
//
// usage: node tools/dev/before-after.js [<site dir>] [--before <git ref>]
//        (default _site, origin/main), then open <base>/dev/before-after/
"use strict";
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const V = require("../../assets/verdict.js");
const { loadYaml } = require("../yaml.js");
const { shownFoods, isHidden } = require("../shown.js");

const ROOT = path.resolve(__dirname, "..", "..");
const OFF = "#e5dec6";
const MONTHS = "JFMAMJJASOND";
const MONTH_STARTS = [1, 5, 9, 14, 18, 23, 27, 31, 36, 40, 44, 49];

// A file of main's, written under tmp/ so that it can be loaded.
function fileAt(ref, file) {
  const out = path.join(ROOT, "tmp", "before", path.basename(file));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, execFileSync("git", ["show", ref + ":" + file], { cwd: ROOT, maxBuffer: 1 << 28 }));
  return out;
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// One dial as an inline SVG.
function dial(food, label) {
  const C = 110, R = 100, R0 = 54;
  const order = V.ringOrder(food);
  const n = Math.max(order.length, 1);
  const band = (R - R0) / n, thick = Math.max(band - 2, 1.5);
  let rings = "";
  order.forEach((vi, k) => {
    const v = food.varieties[vi];
    const c = v.colour || food.colour;
    const mid = (R - band * k - thick / 2).toFixed(2);
    let arcs = `<circle r="${mid}" stroke="${OFF}"/>`;
    for (const [a, b, s] of v.weeks || []) {
      const stroke = s === "in" || s === "landed" ? c : s === "store" ? `color-mix(in oklab, ${c} 30%, ${OFF})` : `color-mix(in oklab, ${c} 55%, ${OFF})`;
      arcs += `<circle r="${mid}" pathLength="52" stroke-dasharray="${b - a + 1} 52" stroke-dashoffset="${-(a - 1) - 0.02}"${s === "landed" ? ` stroke-width="${(thick * 0.4).toFixed(2)}"` : ""} style="stroke: ${stroke}"/>`;
    }
    rings += `<g stroke-width="${thick.toFixed(2)}"><title>${esc(v.name || food.name)}</title>${arcs}</g>`;
  });
  let spokes = "", months = "";
  MONTH_STARTS.forEach((w, m) => {
    const deg = ((w - 1) * 360) / 52;
    spokes += `<line x1="0" y1="${-R0 + 1}" x2="0" y2="${-R - 1}" transform="rotate(${deg.toFixed(2)})"/>`;
    const next = m === 11 ? 53 : MONTH_STARTS[m + 1];
    const midDeg = (((w - 1 + next - 1) / 2) * 360) / 52;
    const rad = ((midDeg - 90) * Math.PI) / 180;
    months += `<text x="${((R0 - 10) * Math.cos(rad)).toFixed(1)}" y="${((R0 - 10) * Math.sin(rad)).toFixed(1)}">${MONTHS[m]}</text>`;
  });
  return `<svg viewBox="0 0 220 220" role="img" aria-label="${esc(label)}"><g transform="translate(${C} ${C})">` +
    `<g class="rings" fill="none" transform="rotate(-90)">${rings}</g><g class="spokes">${spokes}</g><g class="months">${months}</g></g></svg>`;
}

// The rings in the dial's order, outside in, as swatches and names.
function legend(food) {
  if (food.varieties.length < 2) return "";
  return `<ol class="legend">${V.ringOrder(food).map((vi) => {
    const v = food.varieties[vi];
    return `<li><span class="swatch" style="background: ${v.colour || food.colour}"></span>${esc(v.name || food.name)}</li>`;
  }).join("")}</ol>`;
}

// A year of verdicts as 52 cells, each as strong as its answer.
const CELL = { YES: [1, 1], JUST: [1, 0.7], "YES-ISH": [0.4, 1], NEARLY: [1, 0.35], NO: [1, 0] };
function strip(row, colour) {
  const cells = row.map((v, i) => {
    const [h, strength] = CELL[v] || [1, 0];
    return strength ? `<rect x="${i * 10}" y="${8 - 8 * h}" width="10.3" height="${16 * h}" fill="color-mix(in oklab, ${colour} ${strength * 100}%, ${OFF})"/>` : "";
  }).join("");
  return `<svg class="strip" viewBox="0 0 520 16" preserveAspectRatio="none" role="img" aria-label="Verdicts by week"><rect width="520" height="16" fill="${OFF}"/>${cells}</svg>`;
}

const monthOf = (w) => V.midOfWeek({ week: w, years: 0 }, 2027).toLocaleDateString("en-GB", { month: "long" });
// The weeks a verdict changes, as runs of one change, round the year end.
function runsOf(before, after) {
  const key = (i) => (before[i] === after[i] ? "" : before[i] + " to " + after[i]);
  const runs = [];
  for (let i = 0; i < 52; i++) {
    if (!key(i)) continue;
    const last = runs[runs.length - 1];
    if (last && last.to === i && last.change === key(i)) last.to = i + 1;
    else runs.push({ change: key(i), from: i + 1, to: i + 1, n: 0 });
  }
  if (runs.length > 1 && runs[0].from === 1 && runs[runs.length - 1].to === 52 && runs[0].change === runs[runs.length - 1].change) runs[0].from = runs.pop().from;
  runs.forEach((r) => { r.n = (r.to - r.from + 52) % 52 + 1; });
  return runs.sort((a, b) => b.n - a.n);
}
function runSaid(r) {
  const a = monthOf(r.from), b = monthOf(r.to);
  return `${r.change}, ${r.n === 1 ? "one week in " + a : r.n + " weeks, " + (a === b && r.n < 40 ? "in " + a : a + " to " + b)}`;
}

// How many weeks of one ring changed in or out of season, and on or off sale.
function ringMoves(old, now) {
  const names = [...new Set((old ? old.varieties : []).concat(now.varieties).map((v) => v.name))];
  const ringOf = (f, name) => f && f.varieties.find((v) => v.name === name);
  return names.map((name) => {
    const a = ringOf(old, name), b = ringOf(now, name);
    let season = 0, sale = 0;
    for (let w = 1; w <= 52; w++) {
      const x = a ? V.stateAt(a, w) : "", y = b ? V.stateAt(b, w) : "";
      if ((x === "in") !== (y === "in")) season++;
      if ((x === "") !== (y === "")) sale++;
    }
    return { name: name || "(whole)", season, sale, note: !a ? "new" : !b ? "no longer shown" : "" };
  }).filter((m) => m.season || m.sale || m.note);
}

function main() {
  const args = process.argv.slice(2), at = args.indexOf("--before");
  const ref = at >= 0 ? args.splice(at, 2)[1] : "origin/main";
  const siteDir = path.resolve(ROOT, args[0] || "_site");
  const before = shownFoods(loadYaml(fileAt(ref, "_data/foods.yml")));
  const Old = require(fileAt(ref, "assets/verdict.js"));
  const data = loadYaml(path.join(ROOT, "_data", "foods.yml"));
  const after = shownFoods(data);
  const today = V.ukToday(), week = V.weekOf(today), year = today.getFullYear();
  const oldBy = Object.fromEntries(before.map((f) => [f.slug, f]));
  const rawBy = Object.fromEntries(data.map((f) => [f.slug, f]));
  const WEEKS = Array.from({ length: 52 }, (_, i) => i + 1);

  const items = after.map((f) => {
    const old = oldBy[f.slug];
    const was = WEEKS.map((w) => (old ? Old.foodVerdict(old, w).verdict : "NO")), is = WEEKS.map((w) => V.foodVerdict(f, w).verdict);
    return { f, old, raw: rawBy[f.slug], was, is, runs: runsOf(was, is), n: WEEKS.filter((w) => was[w - 1] !== is[w - 1]).length };
  });
  items.sort((a, b) => b.n - a.n || (a.f.name < b.f.name ? -1 : 1));
  const changed = items.filter((i) => i.n);
  const link = (i) => `<a href="#${esc(i.f.slug)}">${esc(i.f.name)}</a>`;
  const nowRows = changed.filter((i) => i.was[week - 1] !== i.is[week - 1]).sort((a, b) => (a.f.name < b.f.name ? -1 : 1)).map((i) => {
    const line = (M, f) => esc(M.dateLine(M.foodVerdict(f, week).whole, year, today));
    return `<tr><th scope="row">${link(i)}</th><td><b>${i.was[week - 1]}</b> ${i.old ? line(Old, i.old) : ""}</td><td><b>${i.is[week - 1]}</b> ${line(V, i.f)}</td></tr>`;
  });
  const mostRows = changed.map((i) => `<tr><th scope="row">${link(i)}</th><td class="n">${i.n}</td><td>${i.runs.map(runSaid).map(esc).join("<br>")}</td></tr>`);

  const cards = items.map((it, i) => {
    const { f, old, raw } = it;
    const hidden = raw.varieties.filter(isHidden)
      .map((v) => `${esc(v.name || "(whole)")} <span class="why">${v.no_supply ? "no supply" : "proposed"}</span>`);
    const moved = ringMoves(old, f).map((m) => `<tr><td>${esc(m.name)}</td><td>${m.season}</td><td>${m.sale}</td><td>${m.note}</td></tr>`).join("");
    return `<article id="${esc(f.slug)}" style="--food: ${f.colour}">
  <header><span class="rank">${i + 1}</span><h2><a href="../../${esc(f.slug)}/">${esc(f.name)}</a></h2>
    <span class="conf conf-${esc(raw.confidence || "none")}">confidence: ${esc(raw.confidence || "not given")}</span>
    <span class="score">${it.n ? `verdict changes in ${it.n} week${it.n === 1 ? "" : "s"}` : "verdict never changes"}</span></header>
  <div class="pair">
    <figure><figcaption>Before</figcaption>${old ? dial(old, "Before: " + f.name) + legend(old) : "<p>Not on main</p>"}</figure>
    <figure><figcaption>Now</figcaption>${dial(f, "Now: " + f.name)}${legend(f)}</figure>
  </div>
  <div class="years"><span>Before</span>${strip(it.was, f.colour)}<span>Now</span>${strip(it.is, f.colour)}</div>
  ${it.runs.length ? `<ul class="runs">${it.runs.map((r) => `<li>${esc(runSaid(r))}</li>`).join("")}</ul>` : ""}
  ${hidden.length ? `<p class="hidden-rings">Not shown: ${hidden.join(", ")}</p>` : ""}
  ${moved ? `<table><thead><tr><th>Ring</th><th>Weeks in or out of season</th><th>Weeks on or off sale</th><th></th></tr></thead><tbody>${moved}</tbody></table>` : ""}
</article>`;
  }).join("\n");

  const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Before and after</title>
<style>
  :root { --bg: #fbf3d9; --ink: #1c1714; --muted: #5e544b; --rule: #e5dec6; }
  body { margin: 0; background: var(--bg); color: var(--ink); font: 15px/1.45 system-ui, sans-serif; }
  main { max-width: 1040px; margin: 0 auto; padding: 24px 16px 64px; }
  h1 { font-size: 28px; margin: 0 0 6px; }
  .intro { color: var(--muted); max-width: 70ch; }
  .key { display: flex; flex-wrap: wrap; gap: 16px; color: var(--muted); font-size: 13px; margin: 12px 0 24px; }
  .key i { display: inline-block; width: 22px; height: 10px; margin-right: 6px; vertical-align: middle; }
  article { border-top: 1px solid var(--rule); padding: 20px 0; }
  article header { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 14px; }
  .rank { color: var(--muted); font-variant-numeric: tabular-nums; min-width: 2.5ch; }
  h2 { margin: 0; font-size: 20px; }
  h2 a { color: inherit; text-decoration-color: var(--food); text-underline-offset: 3px; }
  .conf { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; padding: 2px 8px; border-radius: 99px; background: var(--rule); }
  .conf-low { background: #f3d0c4; } .conf-medium { background: #f1e2b0; } .conf-high { background: #cfe5c4; }
  .score { color: var(--muted); font-size: 13px; }
  .pair { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; margin-top: 12px; }
  figure { margin: 0; }
  figcaption { font-weight: 700; font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); }
  svg { width: 100%; max-width: 260px; display: block; }
  .spokes line { stroke: var(--bg); stroke-width: 1.5; }
  .months text { fill: var(--muted); font-size: 8px; font-weight: 600; text-anchor: middle; dominant-baseline: middle; }
  .legend { list-style: none; padding: 0; margin: 6px 0 0; font-size: 13px; }
  .legend li { margin: 2px 0; }
  .swatch { display: inline-block; width: 10px; height: 10px; margin-right: 6px; vertical-align: -1px; }
  .years { display: grid; grid-template-columns: max-content 1fr; gap: 4px 10px; align-items: center; font-size: 13px; color: var(--muted); margin-top: 12px; max-width: 640px; }
  svg.strip { max-width: none; height: 16px; }
  .runs { margin: 8px 0 0; padding-left: 18px; font-size: 14px; }
  h2.part { margin: 36px 0 4px; font-size: 22px; }
  .scroll { overflow-x: auto; }
  .list { max-width: none; font-size: 14px; }
  .list th[scope] { color: var(--ink); white-space: nowrap; }
  .list td, .list th { vertical-align: top; }
  .list .n { font-variant-numeric: tabular-nums; }
  .list a { color: inherit; }
  .hidden-rings { font-size: 13px; color: var(--muted); }
  .why { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; }
  table { border-collapse: collapse; font-size: 13px; margin-top: 8px; width: 100%; max-width: 640px; }
  th, td { text-align: left; padding: 3px 10px 3px 0; border-bottom: 1px solid var(--rule); }
  th { color: var(--muted); font-weight: 600; }
</style>
</head>
<body>
<main>
<h1>Before and after</h1>
<p class="intro">Every food as main has it beside the food as this branch has it, answered by each one's own rules. Dev only: never deployed. Built on ${esc(V.fmtDateYear(today))}.</p>
<p class="intro"><strong>${changed.length} of ${items.length} foods change their verdict in at least one week. ${nowRows.length} change this week.</strong></p>
<h2 class="part">Changes this week, ${esc(V.fmtRange(week, year))}</h2>
<div class="scroll"><table class="list"><thead><tr><th>Food</th><th>Before</th><th>Now</th></tr></thead><tbody>${nowRows.join("")}</tbody></table></div>
<h2 class="part">Changes for the most weeks</h2>
<div class="scroll"><table class="list"><thead><tr><th>Food</th><th>Weeks</th><th>What changes</th></tr></thead><tbody>${mostRows.join("")}</tbody></table></div>
<h2 class="part">Every food, in the same order</h2>
<div class="key"><b>Dials</b><span><i style="background: #b5502e"></i>in season</span><span><i style="background: linear-gradient(${OFF} 30%, #b5502e 30% 70%, ${OFF} 70%)"></i>around, not at its best</span><span><i style="background: color-mix(in oklab, #b5502e 55%, ${OFF})"></i>just about</span><span><i style="background: color-mix(in oklab, #b5502e 30%, ${OFF})"></i>from storage</span><span><i style="background: ${OFF}"></i>none</span></div>
<div class="key"><b>Years of verdicts</b><span><i style="background: #b5502e"></i>YES</span><span><i style="background: color-mix(in oklab, #b5502e 70%, ${OFF})"></i>JUST</span><span><i style="background: linear-gradient(${OFF} 30%, #b5502e 30% 70%, ${OFF} 70%)"></i>YES-ISH</span><span><i style="background: color-mix(in oklab, #b5502e 35%, ${OFF})"></i>NEARLY</span><span><i style="background: ${OFF}"></i>NO</span></div>
${cards}
</main>
</body>
</html>
`;
  const out = path.join(siteDir, "dev", "before-after");
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "index.html"), html);
  console.log(`wrote ${items.length} foods into ${path.relative(ROOT, path.join(out, "index.html"))}`);
}

main();
