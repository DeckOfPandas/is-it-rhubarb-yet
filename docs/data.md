# Data

The data model, the files, where the seasons come from and how to change
them. The quickstart is `model_instructions/manual.md`; the design system
is `docs/design.md`; the decision log is `docs/decisions.md`.

## The files

- `_data/foods.yml` is one entry per food, and two owners share it, one
  way only. **The research owns the seasons**: a ring's `weeks`,
  `sources`, `confidence`, `research`, `no_supply` and `unsold`, and a
  food's `confidence`, `never_candidate` and (on meat) `sustainability`
  and `buy`. They change only in `research/data/`, then
  `python3 tools/pull-research.py` rewrites `foods.yml` and
  `sources.yml`. **Everything else is editorial and edited here by
  hand**: names, colours, `said`, `aliases`, `lead`, notes, a ring's
  `proposed` flag (remove it to show the ring). The pull keeps them. The checker runs
  the pull from these files and fails if it would change anything, so a
  season edited here by hand never ships. A ring with no research data
  (marked `research.kept`) keeps its own weeks, and a food the research
  does not have is kept as it is. The comment at the top of the file is
  the schema and is kept in step with `tools/check-foods.py`.
- **The site reads `_data/shown.json`, not `foods.yml`.** `tools/bake.js`
  writes it before every build from `tools/shown.js`: every food with its
  `proposed` and `no_supply` rings left out, the research's keys and a
  meat food's `buy` dropped, and the food's `sources` cut to what its
  shown rings cite. Every template reads it as `site.data.shown`, and the
  Node tools call `shownFoods()`; nothing that draws or answers sees a
  hidden ring. It is gitignored, like `baked.json`.
- `research/` holds the research behind the seasons: `rules.md`, the data
  and source registers by group, the pipeline (`build/`) and its output
  (`out/`). Jekyll excludes it.
- `_data/groups.yml` names the culinary families, in display order, each
  with its `kind` (veg, fruit, wild, herbs, fish or meat), which the
  wheel page and Now's groups are drawn by.
- `_data/never.yml` lists the foods that are never in season here, each
  with a `line` for its page and `aliases`. Its header lists the foods
  deliberately left off because they are grown here.
- `_data/quotes.yml` holds the quotation pools, one per verdict: `yes`,
  `yesish`, `just`, `nearly`, `no`, `never`. A quotation with `foods` is
  preferred for those foods. Its header is the vetting rule.
- `_data/sources.yml` names every source a food or ring may cite: `key`,
  `name` (as the Source data page lists it), `short`, `url`, `kind`
  (the Source data page's heading it lists under: veg, herbs, foraging,
  fish, fish_sustainability, meat, meat_sustainability) and `rank` (its
  place in that list), with an optional `note` the page adds in
  brackets and `pending: true` on a source nothing cites yet, which
  the checker would otherwise warn about. The page's lists are
  generated from it. `general` is common knowledge, not yet checked,
  with no address and no kind. A source from the research also has
  `type` (primary, trade, secondary), `published` (a year, or
  `undated`), an optional `published_note` and `accessed`; its `note`
  is the research's and the page does not show it.
- `_data/sustainability.yml` restates the Good Fish Guide for every food
  in the group `fish`, one entry each (see Fish sustainability). Its
  header is the schema.
- Stubs, one per food, which the checker requires: `_foods/<slug>.md`
  (the page at `/<slug>/`), `_remind/<slug>.ics` (the food's calendar at
  `/remind/<slug>.ics`), `_wheels/<slug>.svg` (a standalone SVG of the
  food's dial at `/wheel/<slug>.svg`, `_layouts/wheel.svg`, which the
  cards' dials are cut from), `_never/<slug>.md` (a never-food's page).
- `_data/baked.json` is written by `tools/bake.js` before every build and
  gitignored: today's verdicts, which the Liquid templates read. Never
  edit it.

## A food

A real entry, cut down, with the optional fields marked:

```yaml
- name: "Apples"
  slug: apples
  group: orchard                # a key in groups.yml
  colour: "#c81800"
  text_on_shed: "#e7402a"       # optional, see Colours
  sources: [ncgm, defra, bap]   # keys in sources.yml
  notes:
    - "British Apples & Pears lists Bramleys as available all year, harvested in August and September and the rest from storage."
  # buy: "What to ask for at the counter."  optional, never on a fish
  # aliases: [zucchini]                     optional, this food's own
  # also: [mushrooms]                       optional, shared broader words
  # unsold: "It cannot be sold …"           optional: always NO, this line
  # shades: ["#…", "#…"]                    optional, two or three colours
  varieties:
    - name: "Bramley"
      cultivar: true            # a cultivar, kept as written
      short: "Bramley apples"   # the calendar row's name on a phone
      colour: "#459323"
      text_on_custard: "#307e00"
      sources: [ncgm, defra, bap]
      weeks:
        - [1, 30, store]
        - [31, 39, in]
        - [40, 52, store]
    - name: "Cox"
      cultivar: true
      colour: "#bf6b00"
      text_on_custard: "#a55b00"
      sources: [ncgm, defra]
      weeks:
        - [1, 17, store]
        - [36, 43, in]
        - [44, 52, store]
```

A ring of the food itself, as a fish's coasts or a glasshouse crop has:

```yaml
    - name: "Glasshouse"
      ring: method              # region, method, zone or part
      lead: false               # drawn and listed, but no row, dot, hit or event
      sources: [defra]
      weeks:
        - [14, 44, in]
```

- **Weeks.** `[from, to, state]` on a 52-week year. Week 1 starts on
  1 January, each week is 7 days, and week 52 takes the remainder
  (8 days, 9 in a leap year). Week 52 is followed by week 1, so a season
  wraps the year end as one presence. The month starts on that grid are
  the fixed list `1,5,9,14,18,23,27,31,36,40,44,49`, repeated in every
  template, `tools/make-foods.py` and `tools/merge-bundle.py`; they must
  agree.
- **States.** `in` is in season; `avail` is just about, coming in or
  going out, a shoulder of a few weeks; `landed` is on sale but not at
  its best; `store` is sold from storage after the harvest. `landed` is
  for a fish outside its best weeks, which is never `avail`, and for the
  ten plants the research marks `off_peak` (kale in summer, rosemary in
  winter), which are on sale all year. In `research/data/` both are
  written `avail`, and the pull writes them here as `landed`. Within one
  ring `in` wins where runs overlap, then `store` and `landed`. The
  checker refuses overlapping runs, a fish's `avail` and a plant's
  `landed` with a gap in its year, and warns on a ring with no `in` week.
- **Rings.** A food's `varieties` are its rings. A named variety or type
  (Bramley, forced, maincrop) has its own colour; a ring of the food
  itself (`ring: region`, `method`, `zone` or `part`) shares the food's
  colour and is named by itself (GLASSHOUSE, SOUTH WEST). A `ring:
  method` ring says what it is in `method` (glasshouse, outdoor,
  cultivated, wild, fresh, market, farmed); a `method: glasshouse` ring
  answers as storage does (`glass`). The verdict reads the key, never
  the name, so a ring can be renamed without changing what it does.
- **`lead: false`** keeps a ring off the calendar, the wheel and the
  calendar feeds. It is still drawn on the food's dial, listed in the
  ring list and counts towards the whole food's verdict. Rings marked
  this way: every coast but a fish's South West (where it has one),
  glasshouse rings, a wild ring beside a market or cultivated one, and
  provenance rings (Welsh, salt marsh, Orkney, the Cornish sardine
  fishery, Porthilly rock oysters). Search is
  governed by `ring`, not `lead`: a named variety with no `ring` is
  searchable by its name and how it is said; a ring (a coast, a
  glasshouse) is not.
- **Naming a food mid-sentence.** A food's name is lower-cased wherever
  it goes mid-sentence ("Is it apples yet?", "Add apples to your
  calendar", "When are apples in season?", the card's way on). Where
  that is wrong, `said` on the food gives the form: "John Dory", "Dover
  sole", "Brussels sprouts", "Jerusalem artichokes", "runner & French
  beans"; a never-food takes it too ("Brazil nuts"). `_includes/said.html`
  and `foodSaid` in `verdict.js` are the one rule.
- **Naming a variety.** A named variety is a type (forced, maincrop) or,
  with `cultivar: true`, a cultivar (Cox, Conference). In a list it
  follows the food in brackets, a type lower-cased and a cultivar as
  written: "Rhubarb (forced)", "Apples (Cox)". In a sentence it is its
  `said` form, or its name then the food's: "Forced rhubarb", "Cox
  apples". Set `said` when the name is a noun on its own (Mooli,
  Calabrese, Mutton) or the phrase hyphenates (New-season lamb). A
  region ring keeps its capitals: "Cod (South West)". Variety names
  appear as written mid-sentence too ("Venison Red & Fallow"), so proper
  nouns keep their capitals and the rest are lower-case after the first
  letter. Separate foods keep their own names (Wild garlic, Wood pigeon);
  paired names capitalise both (Marjoram & Oregano).
- **`unsold`** marks a food that cannot legally be sold here (wild
  salmon): always NO, its date line this sentence, no calendar events,
  not on the wheel.
- **`short`** is a calendar row's name on a phone (below 700px) and
  nowhere else: at most 17 characters (longer warns), in the plural
  sentence form ("Bramley apples", "Maincrop potatoes"), never an
  invented name. On a variety it is the whole row's name; on a food it
  replaces the food's name, a named variety still following in brackets.
- **`aliases`** belong to one food (zucchini, pigeon); **`also`** words
  are shared (every fungus answers to "mushrooms"). The checker keeps an
  alias unique across foods and never-foods, and no `also` word may be
  someone's alias.
- **`sources`** on a food is every source it cites: its rings' and its
  notes' (lobster's size rule cites `defra_lobster`), and on a fish
  `mcs`, for its second verdict. On a ring, its own, each of which the
  food's list must carry; a ring with none inherits the food's. There is no singular `source`
  or `note` any more. `notes` are sentences shown with the data on the
  food page, the food's then each ring's; `buy` is the counter note, which
  no food has now: a fish's advice is its second verdict, from
  `sustainability.yml`. Every one of them is printed for
  visitors, so a note is a sentence a visitor can use, never a working
  note; the checker warns on one that opens with a working word.
- **Reserved slugs** that no food may take are listed in
  `tools/check-foods.py` (`RESERVED_SLUGS`): the pages, the endpoints and
  every old address that forwards (`grey-squirrel`, `button-mushrooms`,
  `cobnuts`).

## Colours

- Every food, variety and shade colour reaches 3.15:1 on both
  backgrounds, the custard `#fbf3d9` and the shed `#16110e`, because the
  verdict word is set in it. No colour but rhubarb's comes within 10
  OKLab units (×100) of the brand pink `#ff2d78`.
- No colour can reach 4.5:1 on both backgrounds. Where `colour` falls
  short on one, the food (or variety) has `text_on_shed` or
  `text_on_custard`: the same hue at 4.6:1 there, for its name set in
  its colour at text size.
- Two varieties of one food within 12 OKLab units warn; two rows with
  the same colour fail.
- The palette came from `colours.yml` in the 21 October 2026 bundle.

## The verdict

`assets/verdict.js` is the one verdict function, loaded by every page and
required by `tools/bake.js`, so the baked HTML and the live page cannot
disagree. Its rules, in brief (the comments in the file are the full
statement):

- **A verdict for the whole food.** A food's rings are combined into one
  timeline, each week taking the best state any ring has: `in` > `avail`
  > `landed` > `glass` > `store` > nothing. The verdict and date line are worked out
  on that timeline, so apples are not JUST while Cox ends and Braeburn
  carries on, and cod answers for all its coasts. Each ring is answered
  on its own too, for the ring list and for a variety found by search.
  A food in all year from some coasts and not others says which: "All
  year, from the North East and South East", only when every all-year
  ring is a `ring: region`; rock oysters make oysters' "All year" its
  own. Coasts that cover the year between them, with none in all year
  (mackerel), say "All year." alone.
- **Today is the UK's day.** `ukToday` reads the date in Europe/London
  from the clock, so a visitor east or west of it is answered for the
  day it is here, and a build at 03:30 UTC in summer for the day it
  already is; without Intl's time zones it is the clock's own day. The
  site, the bake and the cards all take today from it.
- **Verdicts**, in rank order: YES > JUST > YES-ISH > NEARLY > NO. YES-ISH
  is a week on sale but past its best, or of storage or glasshouse
  alone; fresh beats it and it beats NEARLY. The thresholds are constants at the top of the file: NEARLY
  within 3 weeks of a start, JUST within 2 weeks of a hard stop, "just
  arrived" for the first 2 weeks of a run, and an isolated just-about run
  (touching no in-season run) reads JUST.
- **No calendar dates for seasons.** The data is weekly and mostly came
  from monthly calendars, so a boundary is said in words chosen by the
  days from today, the same four steps coming and going ("A few days
  away", "A week or two away", "Two or three weeks away", "From early
  November", then "In April" or "Back in April"; "A few days left", "A
  week or two left", "Two or three weeks left", "Until late December")
  and names the middle of the data week. Early is the 1st to the 10th,
  mid the 11th to the 20th, late the rest; "mid-" is always hyphenated,
  "early" and "late" never are. The one calendar date on the site is the
  as-of date. A two-part start: "First ones in April, in earnest in
  May.", "A few about now, in earnest in a week or two." A YES whose
  fresh run ends softly says so once the end is near: "A few days left,
  then tailing off until late November."; a JUST that is a just-about
  tail, or an isolated just-about run, says "Tailing off until late
  November." or "Tailing off, a few days left." Storage and glasshouse
  lines: "Until late November, then available from storage until late
  July."; "Available from storage until late July."; "Under glass for
  now. Outdoor from early July." Always "available from storage", never
  "from store"; "under glass", never "glasshouse-grown". A landed week:
  "Landed now, best from early October.", or "Landed until late March.
  Best from early August." where landings stop first. A plant says
  "Around" for "Landed". A season that landed weeks follow says so only
  in its last four weeks: "A few days left, then landed, but past the
  best." A fish landed before its best weeks: "Landed from early June,
  best from early August." No semicolons
  in anything a visitor reads: a note, a counter line or a date line is
  two sentences instead.
- **Dates** are ordinals, "22nd October 2026", with the letters raised
  wherever they are shown (`datePieces`, `dateHtml`); a week's days are
  "15th–21st October".
- **The digest** (`nowLists`) gives eight lists for a week, one per band:
  just arrived, on the way out, on the way in, great this week, here all
  year, available from storage, under glass, and around but not at its
  best, where fish and plants share one band; each split by kind of food.
  `byPhrase` regroups a list by one timing per food (`timing`: the
  distance to the one boundary as `when`, the rest of the phrase as
  `aside`).
- **Quotations** are picked by a hash of slug and week, so a shared link
  shows the same line all week.

Tests: `node --test tests/verdict/verdict.test.js` checks the grid, the
cases in the scope document, and that every food and ring has a verdict
and a date phrase in every week, with the verdict order and the storage
words holding throughout, and no "undefined" in any of them. The cases
pinned to a real food on a real day read
`tests/verdict/fixture-foods.yml`, the data frozen as it was on 10
November 2026; the every-food checks run on that and on the shown data.

## Fish sustainability

`_data/sustainability.yml` holds the Marine Conservation Society's
ratings, and the words the site says them in. The site restates and
credits the guide and never rates anything itself. It is the fish page's
second verdict and its coasts' ratings (`docs/design.md`, Food page), the
whole of `/fish/`, and `sustainability` in the fish's own JSON.

```yaml
- slug: cod
  body: mcs                     # a key in sources.yml
  as_of: "2026-10"              # the guide's edition
  checked: "2027-01-01"         # the day its ratings were last read
  pages:                        # the guide's own pages for it
    - "https://www.mcsuk.org/goodfishguide/species/atlantic-cod/"
  word: "Avoid from UK"         # the second verdict
  lines:                        # best, ok, avoid or none, in order
    - { state: avoid, strong: "Avoid", text: "every cod from UK waters" }
    - { state: best, strong: "Best Choice", text: "if it’s Icelandic, line- or net-caught and MSC-certified" }
  ratings:                      # one per entry in the guide
    - { rating: 5, stock: "Irish Sea", method: "otter trawl" }
    - { rating: 2, stock: "Iceland, MSC-certified", method: "longline", uk: false }
  coasts:                       # a food of two rings or more: each ring's states
    "North East": [avoid]
```

- **A rating** of 1 or 2 is Best Choice, 3 or 4 OK, 5 Avoid. Where the
  guide shows no number, `label` says which.
- **`uk: false`** marks a source outside the UK, which is in the file only
  because one of the fish's lines names it: cod's from Iceland, halibut's
  from Norway. It counts as any other rating does, except towards a coast.
- **The group** is worked out from every rating by `fishGroup` in
  `verdict.js` and baked to `baked.json` as the food's
  `sustainability.group`, beside its question, `ask` (`fishQuestion`:
  "Should it be haddock?", or "And should it be?" under a NO). The group
  decides which words an entry may use:

  | Ratings | Group | `word` may be |
  |---|---|---|
  | Some best, no avoid | `yes-if` | Yes if |
  | Some best, some avoid | `depends` | Depends where, Depends which, Avoid from UK, Avoid if wild |
  | No best, some OK | `ok` | OK at best |
  | All avoid | `avoid` | Avoid |
  | None | `none` | Not rated |

- **The fish page** draws from `baked.fish`: its four groups in order, each
  with its fish A to Z and how many are in season, and the names of the
  fish with no rating. Each fish has its best and worst rating and how many
  it has in each band (`fishDepths` in `verdict.js`), which are its depths
  in the sea and its dots, and its lines with the best first.

- **The lines** say what to ask for and what to refuse. A fish may have OK
  ratings and no OK line.
- **The coasts** are the one judgement here: the guide rates stocks, not
  coasts, so each is a reading of which stocks that coast lands. "North
  East" means north-east England, where the ring's fishmonger is, so a
  rating for Scottish waters alone does not count towards it. They name
  the rings a visitor sees, and an empty list shows no symbol. A ring
  marked `proposed` or `no_supply` has none.
- **One home.** The research read the guide too, and its `mcs` and `buy`
  lines stay in `research/data/` as its record. The pull leaves them
  there: where they differ, `sustainability.yml` is right.
- **The guide changes each spring and autumn.** Read every fish again
  then, and set its `as_of` and `checked`. The five counts in
  `tests/verdict/verdict.test.js` change with it. So may two sentences on
  the fish page, which `tests/build/fish.test.js` checks: "with no
  exceptions" under AVOID, and the dots' note, which names cod and halibut
  as the fish with imports.

## Endpoints built from the data

- `foods.json`: the data as the site shows it (`_data/shown.json`), not
  every key of `foods.yml`. Linked from every page as the alternate and
  from the footer.
- `/foods/<slug>.json`: one file per food and never-food, written into
  `_site` after Jekyll by `tools/food-json.js`: the food's data as the
  site shows it, plus `asOf` (the build day and its week, the
  baked verdict and date line, the season in months, a line per ring),
  read from `_data/baked.json` and never recomputed. A fish's also has
  `sustainability`: its `group`, `word`, `lines` and `edition`, which
  `foods.json` and `search.json` leave out. A never-food reads
  NEVER with its line. The Source data page says what the fields mean.
- `/season/v2.json` and `/fish/v1.json`: the files other sites read, each
  beside the schema that says what its fields mean (`v2.schema.json`,
  `v1.schema.json`). Helen Triages keeps a copy of both.
  - The season file has every food, each of its rings (mutton is one of
    lamb's) and every never-food, with the verdict and date line for all 52
    weeks. Neighbouring weeks with the same answer share an entry, and a
    YES-ISH one says why: `storage`, `glasshouse` or `past_best`.
  - The fish file has every fish's group, word, lines and guide edition.
  - `tools/data-files.js` writes them into `_site` from the data alone, never
    the bake, so a file changes only when the data does. The date lines are
    worked out for one fixed year: in a leap year or the one before it, a few
    may name a neighbouring part of a month to the site's own.
  - `data-files.yml` checks both on every pull request. A field may be added
    to a version, with its description in the schema. Removing one, or
    changing what it means, makes a new version at a new path, and the old
    one stays until nothing reads it.
- `search.json`: what the header search and the not-found page match
  against: every food and never-food with its name, its varieties as
  said (not its rings), aliases, shared words and the baked verdict.
- `built.json`: the day the site was baked for; the stale-build check
  reads it.
- `sitemap.xml` and `robots.txt`: every page, food and never-food that
  is not `noindex` or `sitemap: false`, and the pointer to it.
- `season-starts.ics` and `/remind/<slug>.ics`: calendar feeds, one
  all-day event repeating yearly at the start of each in-season run of
  each ring not marked `lead: false`, from `_includes/ics-events.html`. A
  run that carries on from week 52 into week 1 is one season, starting
  in its autumn run. A UID names the food, the ring and which of its
  seasons it is (`rhubarb-forced-1@is-it-rhubarb-yet`), never its date,
  so a calendar updates a moved event rather than adding one. A renamed
  food's old feed has no forward (a feed cannot redirect on Pages), so
  its subscribers must subscribe again. After Jekyll, `tools/fold-ics.js`
  folds every feed to RFC 5545's 75-octet lines with CRLF ends;
  `tests/build/endpoints.test.js` checks the built feeds and endpoints.

## Checking the data

`python3 -I tools/check-foods.py` validates all six data files and the
stubs: the shape of every entry, the week ranges, the colour rules, the
text colours, the `said`, `cultivar`, `ring`, `lead`, `short`, `aliases`
and `also` fields, the source keys (a ring's within its food's, no
empty list, no name twice once folded, no food whose every ring is
`lead: false`), the reserved slugs, every stub, and that every verdict
has a general quotation. It checks the research's keys for shape too
(confidence, research notes by kind, a meat food's sustainability source
keys, a kept ring's `research.sources` and `research.searched` keys, a
source's type and dates), and lets a hidden, `no_supply` or `unsold` ring
have no weeks; a hidden ring is left out of the colour and season checks.

For fish sustainability it checks that fish and entries match one to one,
that `word` is one its group allows, that every line and every coast has a
rating behind it (a line's may be from outside the UK, a coast's may not),
that a `yes-if` fish has no avoid line, that `coasts` names exactly the
rings shown, and that `body` is a known source and every rating a whole
number from 1 to 5 or a known label. It gets the group from `verdict.js`
through `tools/fish-groups.js`, and fails if Node cannot run it. A fish
with an `mcs` or `buy` key in `foods.yml` fails: its ratings have one home.
`tests/data/` breaks an entry each way.

Problems fail; warnings print: a guide edition over eight months old, a
source nothing cites (unless `pending`), a just-about run touching no
season or nine weeks or longer, a shown ring never in season, a food whose
lead ring is hidden, a note opening with a working word, two foods'
colours within 2 OKLab units (and a count of the pairs within 4), and a
whole-food verdict lasting one week, which `tools/sweep-verdicts.js`
computes from `verdict.js` under Node. Run it after every data edit.
Python here has no YAML library, so Ruby parses each file, allowing its
bare dates and anchors. It does not check that source links resolve:
`sh scripts/check-link.sh <https-url>` does, one URL at a time, printing
the status and the final address.

## Sources

Where each kind of food's dates come from is written for visitors on
the Source data page (`sources/index.html`), which also lists every
source by kind. In short: fruit and veg from the New Covent Garden Market
calendar and Defra's wholesale prices, corrected by the RHS, British
Apples & Pears and growers; fungi from First Nature and foraged plants
from Forestheart and common knowledge; herbs common knowledge; fish from
three fishmongers on three coasts (Flying Fish Seafoods, Brighton &
Newhaven Fish Sales, Northumberland Seafood), Seafish and the law, with
each fish's second verdict from the Marine Conservation Society's Good
Fish Guide; game from BASC, and lamb, goose and turkey from industry bodies
and butchers. A food whose only source is `general` is still to be
checked; the checker warns on each.

The data and writing are published under CC BY 4.0; the sources keep
their own terms.

## Provenance scripts (do not rerun)

- `tools/make-foods.py` derived `_data/foods.yml` and the stubs once from
  the New Covent Garden Market PDF (`tools/ncgm-extracted.json`, cut by
  `tools/pdf-extract.py` and `tools/pdf-streams.py`). It knows none of
  the hand edits since; rerunning it overwrites them.
- `tools/merge-bundle.py` merged the 21 October 2026 season bundle
  (`seasons.json`, `sustainability.json`, `sources.json`) and
  `colours.yml` into `foods.yml` once and wrote `_data/sources.yml`. Its
  docstring says what it did and why: months on the 4-4-5 week split;
  rings as varieties with `ring` and `lead: false`; Helen's windows kept
  for the foraged plants she already had; snipe dropped; wild salmon
  `unsold`; fish `buy` lines from the Good Fish Guide; every colour from
  `colours.yml`. Rerunning it would merge twice.

## Updating the data

1. Edit `_data/foods.yml` (or `never.yml`, `quotes.yml`, `sources.yml`).
   A new food needs its three stubs: `_foods/<slug>.md`,
   `_remind/<slug>.ics` and `_wheels/<slug>.svg`; a never-food needs
   `_never/<slug>.md` instead (copy any existing one and change the slug).
2. `python3 -I tools/check-foods.py` until it reports 0 problems.
3. `node --test tests/verdict/verdict.test.js`.
4. `sh tools/build.sh` and look at the food's page, the calendar and the
   wheel.
5. A renamed food keeps its old address as a page that forwards (copy
   `grey-squirrel/index.html`), and the old slug joins `RESERVED_SLUGS`.

## Coming: carbon

The bundle's `emissions.json` is not in the data yet.
`sustainability-and-carbon/index.html` is its reference page,
"Information coming soon.", `noindex` and linked from nowhere until
then; its slug is reserved.

The shape it will take, decided before it lands so that it is not merged
into `foods.yml` (which would weigh down `foods.json` for every visitor
and tangle two kinds of data): its own file under `_data/`, keyed by
slug, checked by `tools/check-foods.py` against the foods and the source
register, as sustainability is.

```yaml
# _data/emissions.yml: per food, not per ring.
- slug: beef
  kg_co2e_per_kg: 60
  source: owid                   # a key in sources.yml
  scope: "farm to retail, global mean"
```
