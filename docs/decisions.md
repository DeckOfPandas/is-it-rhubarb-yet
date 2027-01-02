# Decisions

Dated, newest first. Each is a choice Helen made or confirmed, with the
reason, so that nobody relitigates it by accident. What the site does
now is in `docs/design.md` and `docs/data.md`; how to work on it is in
`model_instructions/manual.md`. Add to the top.

## 2027-01-02

- **Other sites read two versioned files**, `/season/v2.json` and
  `/fish/v1.json`, which Helen Triages needs (Helen). Every ring and every
  never-food is in the season file (Helen): each costs little, and leaving
  some out would be arbitrary. It starts at version 2 because version 1,
  built and reverted in #103, gave one state a month.
- **The fish page has a fuller row, the one approved exception to "a food
  is a row, a chip or a page".** Choosing between forty fish needs what to
  ask for beside each name, which a row does not say and a page says one
  fish at a time. Helen saw it drawn and approved it. It is for `/fish/`
  only.
- **On the fish page in season means YES or JUST** (Helen). A YES-ISH fish
  is for sale but past its best, so it fades in the sea with the others and
  is tagged YES-ISH under All fish.
- **The guide's middle band is "OK" on the fish page** (Helen), as on each
  fish's own. Its full name, "OK - Needs Improvement", was tried and was
  too long for the sea, the dots' headings and the YES IF line. Only
  Source data gives it, where it explains the bands.
- **Every line in the fish page's lists starts with its bold word** (Helen),
  "OK from nearly everywhere else", as on the fish's own page. A YES IF
  row's bold words finish the heading instead.
- **The sea's depths come from the ratings, never from the drawing.** Some
  ratings changed after the design was drawn.
- **A source outside the UK counts towards a fish's group, depths and dots**
  (Helen), so cod and halibut are under DEPENDS and not AVOID. A cook can
  buy the import the page names, and AVOID now means no exceptions. Their
  own pages still say AVOID FROM UK and AVOID IF WILD.
- **The sea's names and fish are links** (Helen), though they are too close
  together for a 44px tap area: the list below has the same links at full
  size. For that reason they are out of the tab order and hidden from a
  screen reader.
- **A food on sale but not at its best is YES-ISH** (Helen), as one from
  storage or a glasshouse is. NEARLY said mussels were on the way in for
  half the year, when the fishmonger had them all along. Every fish's
  "available" weeks in the research are landed weeks, so all of them
  count. The state is its own, `landed`, and not `avail`, which on a plant
  means the first or last few of a season.
- **Ten plants get the same answer** when they are past their best:
  dandelion, sea beet, wood sorrel, rosemary, thyme, sage, chicory and
  radicchio, kale, tea and spring greens. Each is on sale or there to
  pick all year, so NEARLY for 9 to 38 weeks was wrong.
- **Nettles and parsnips stay as they are.** NatureScot advises against
  summer nettles, so they are not merely past their best, and parsnips
  are between crops.
- **Blackberries, field mushrooms, coriander, and marjoram and oregano
  stay on NEARLY.** Their long run-up is a season coming in.
- **The words leave out "its".** "Landed now, best from early October"
  fits mussels and mackerel alike. A plant is "around", since nobody
  lands kale. Fish and plants share one band on Now.
- **On a dial or the calendar those weeks are a thin line in the full
  colour.** A paler full-width band looked like storage.
- **"North East" means north-east England in the research too.** Mackerel
  there carried the seasons of the Scottish fleet off Shetland, and takes
  Northumberland Seafood's weeks instead. Langoustines, squid and scallops
  keep their weeks, resting on that fishmonger's chart and no longer on
  Scottish landings.
- **A fishmonger's weaker weeks are not in season** (Helen). Where no
  guide names a fish's best weeks, those Northumberland Seafood's chart or
  Brighton & Newhaven's marks as weaker are landed, not in: North East
  hake, monkfish and red mullet, South East hake, mackerel and sardines.
  The South West stays, since the Cornwall guide outranks the chart.
- **A fish landed before its best weeks says both:** "Landed from early
  June, best from early August", not "First ones".
- **Six plants' seasons are corrected** (Helen). Marrow goes back to
  August to October: a May start is before courgettes. Pumpkin goes back
  to September to December, as harvest starts in September, then storage
  to March. Winter squash is from storage to March, as far as a UK breeder
  says it keeps. Wild garlic is in until early May, when the Woodland Trust
  says to stop picking. Little gem is in April to November: its winter
  rested on Defra's prices alone, and the grower behind it describes
  greenhouses. Aubergine is a glasshouse crop, so YES-ISH as cucumber is.
- **A dial's arcs all start 0.02 of a week late.** Chromium drew a tooth
  on an arc that began or ended at a quarter of the circle.

## 2027-01-01

- **Sea bass is out of season on both coasts in weeks 6 to 12.**
  Flying Fish lists it through to May, but boats may not fish for bass in
  February or March, and a fish nobody may land is not in season. The
  Marine Management Organisation's 2026 guidance is the source. No 2027
  rule had been published when this was decided, and the Bass Management
  Group's September 2026 minutes record no agreed change, so check it
  when one is.
- **A legal season counts a week with one open day as open** (Helen,
  10 November 2026). Week 5 ends on 4 February and week 13 on 1 April, so
  bass is in season in both, though boats are shut for most of each.
- **A fish's lines say what to ask for and what to refuse, not everything
  between.** Haddock, herring, whiting and red mullet have OK ratings and
  no OK line, on purpose, and the checker does not warn about it.
- **Pollock does not answer to "coley" or "saithe", nor brown shrimp to
  "prawns".** Each is another species. The Good Fish Guide rates coley on
  its own page, and a search for it must not get pollock's answer.
- **A fish's page gives a second verdict, and its word is in ink.** A
  verdict is otherwise in the food's colour, but two answers in one
  colour read as one, and AVOID FROM UK in cod's green looks like good
  news. The fish symbols beside it say a rating by shape, never by
  colour: no traffic lights.
- **A fish has no counter line.** The second verdict replaced every one.
  No other food has a `buy` line, but the field stays for one that needs
  it.
- **A fish's sustainability group is a verdict, so it lives in
  `verdict.js`.** The checker asks it through Node instead of repeating
  the rule in Python.

## 2026-10-23

- **A quotation keeps its semicolons.** It is verbatim, so the rule
  against semicolons in anything a visitor reads does not touch
  `_data/quotes.yml`. Its new authors include three who died in 1956
  (Walter de la Mare, A. A. Milne, H. L. Mencken), whose work is in UK
  copyright until 1 January 2027. Helen is content to quote them now.
- **No more cards: search answers with rows, the wheel opens a chip,
  the calendar goes to the page.** The card (`.one-result`, home's
  single answer and the charts' popover) was a second design language
  beside the page and said less than it; a list, even of one, already
  answers and Enter already opens it; and above all, people who stopped
  at a card never saw the page, the quotation, the dial and the sources,
  which are the point of the site. A food is now a row, a chip or a
  page. Home's every answer is rows under TELL ME EVERYTHING ABOUT or N
  MATCHES, the Enter keycap on the row Enter would open (not under DID
  YOU MEAN until one is lit, so a typo and Enter open nothing), that
  row's page prerendered; no match is bare text, LITERALLY NO IDEA. in
  ink, no panel. The date line leaves home: the page says when, and
  Helen expects more pages to be opened for it. A calendar row's click
  is its own link. The wheel's chip is the page's question lifted onto a
  small panel as the one link, the food's name in its colour (the page's
  question stays muted), no verdict, date line, time or dial, no ×. A
  never row's tag stays the muted ink. The standalone dials,
  `/wheel/<slug>.svg`, stay as an endpoint with no reader on the site.
  Agreed with Helen in another chat on 23 October; the spec is the
  record of the reasons.
- **No ring name with a comma or a bracket in it.** In caps on the ring
  list, "NATIVE, NATIONAL" read as two things. The oysters' national
  native ring restated the R months from the same Seafish sentence the
  fish's National rings came from, and is gone like them; "Rock,
  Porthilly" is "Porthilly rock". Lamb's provenance rings are "Welsh"
  and "Salt marsh", and their notes say PGI and PDO.
- **Notes that argued with their weeks.** Walnuts' wild ring: green
  walnuts for pickling from June, the mature nuts from early October.
  The "poor in January and February" lines on Dover sole, lemon sole
  and brill, against two coasts' all-year rings, are gone. Rosehips'
  "best after the first frost" stands: frost improves them, it does not
  start them.
- **No whole-food verdict lasts one week.** Broccoli's purple sprouting
  ring is just about from December, when the early varieties crop, so
  the food goes from on the way out to on the way in instead of a NO
  for week 49 alone; cavolo nero is cut into mid-April, then just about
  until the new crop in June. The checker follows a just-about run
  across the year's end when deciding whether it touches a season.
- **The olive-yellow cluster is separated.** Nine foods sat within 2
  OKLab units of another food's colour. Each moved by one to four
  units, in lightness or a touch of hue and never out of its family;
  Iceberg, Little gem and Williams moved too, so that lettuce's and
  pears' rings stay 12 apart. No two foods are within 2 units now. The
  count of pairs within 4 (447) is the crowding of a palette of two
  hundred colours and stays a count.
- **"All year, from the North East and South East."** A food in season
  all year from some coasts and not others names them on its top line,
  so cod no longer reads "All year." while its Cornish ring and its
  counter line say otherwise. Only coasts and places (`ring: region`)
  are named: rock oysters make oysters' "All year" the food's own.
  Helen: "that's fine, isn't it".
- **Today is the UK's day.** The seasons are British, so `ukToday`
  reads the date in Europe/London for the site, the bake and the cards;
  a visitor in Sydney at breakfast on Monday is answered for London's
  Sunday. Without Intl's time zones it is the clock's own day.
- **The hero is a combobox and its highlight is heard.** Up and Down
  moved a highlight no screen reader heard. The links it reaches are
  options with ids, the lit one is named in `aria-activedescendant`, and
  the status line says its words as the highlight moves.
- **The magnifier is home's alone.** On every other page the wordmark's
  RHUBARB is the search and focuses the same input 40px away. The
  forwarding pages carry the viewport meta and the stylesheet.
- **The magnifier's maths is a module** (`assets/magnifier.js`) with
  tests under Node, and `charts.js` names its calendar, dial, label,
  handle and part rather than c, d, t and h; `reduceMotion` is the one
  name for the reduced-motion query in both scripts. Home's hero is
  three functions: what can be found, the results, the hero's rules.
- **One JSON file per food** (#43): `/foods/<slug>.json`, the data plus
  an `asOf` block with the bake's verdict, line, season and ring lines,
  written after Jekyll by `tools/food-json.js`, never recomputed.
- **Screenshot regression by perceptual hash.** `tests/build/shots.test.js`
  compares eight pages at two widths with `tests/build/shot-hashes.json`
  (dHash, 6 bits of 64 allowed), the clock frozen and the random picks
  seeded, on every deploy; no raster file is committed. A deliberate
  change rewrites the baseline with `tools/dev/shot-hash.js --write`.
- **`sources` and `notes` everywhere; no singular `source` or `note`.**
  Forty-two foods carried the older `source: key` and fifty-five a
  `note` beside their `notes`; the page printed both the same way. The
  singular keys are folded in (the note first among the notes) and the
  checker refuses them. A ring's `sources: []` (beef, pork, chicken,
  duck) is gone: a ring with none inherits the food's. A ring's keys
  must all be in the food's list.
- **A note cites its authority in the food's `sources`.** Lobster's size
  rule cites Defra's lobster page, hare's note the Hares Preservation
  Act, wild salmon Country Life and the Welsh and Scottish rules,
  scallops the IFCA closure, wild duck and wood pigeon Defra's quarry
  consultation, and every counter line the Good Fish Guide. Thirteen
  register keys were cited by nothing; now six are, and the six
  sustainability sources Helen lists as still to come are marked
  `pending`, as are the two the page links from prose alone.
- **The Source data page's lists are generated from the register.**
  Every entry has a `kind` and a `rank`; the page loops over the kinds
  under Helen's prose, which is untouched. The lists came out identical
  to the hand-written ones, plus Country Life, which the register had
  and the page had lost.
- **The checker warns on more** (C19): a source nothing cites, a
  just-about run touching no season or nine weeks or longer, a note
  opening with a working word, two foods' colours within 2 OKLab units
  (and counts the pairs within 4: 434), and a whole-food verdict
  lasting one week, from `tools/sweep-verdicts.js` under Node. It
  refuses a name used twice once folded and a food whose every ring is
  `lead: false`. Three colours moved by a unit or so to clear the
  2-unit line (wild sea kale, spruce tips, hedgehog fungus). The
  olive-yellow cluster (lettuce, round lettuce, courgette flowers,
  dandelion, Williams pears, chervil, quince, dill, lemon sole) cannot
  be separated without visible repainting, so those seven warnings
  stand for Helen.
- **The no-JS search form lands on the Everything list** (`#all-foods`)
  rather than on a home that ignores the typed word (D28).
- **One search ranking**, `assets/search.js`, for home, the header and
  the not-found page. The not-found page had its own older scoring
  (prefix and inside-word points), home and the header each a copy of
  the tiers with the lead rule pasted twice. The not-found page now
  ranks as home does and falls back to the three-letter "did you mean".
  `tests/site/search.test.js` pins the examples ("ape" nothing, "cox"
  Apples (Cox), "crab" the two crabs then crab apples) and that the two
  index shapes rank every query alike.
- **The calendar feeds are folded after the build** (`tools/fold-ics.js`):
  CRLF ends and 75-octet lines as RFC 5545 asks, which Jekyll cannot do
  in Liquid. `tests/build/` checks the built endpoints and feeds, and
  that the charts draw in Chromium at three widths with no console
  error; the deploy runs both after the cards.
- **The ring list names no source**, not per row and not as "Dates
  from" under the list. A visitor who wants the sources opens "Show me
  the sources". This replaces "Shared sources once" below.
- **Defra is not a source for rhubarb.** Its wholesale months (January
  to May, March to October) do not match the dial, which is the
  Market's. Its two notes, the same words with different dates and no
  explanation, go with it. Seven other foods carry the same unlabelled
  pair of Defra lines (lettuce, pears, currants, runner & French beans,
  broad beans, cabbage, spring greens), for an issue.
- **No "National" ring on a fish.** Thirteen fish carried a fourth ring
  read off one sentence of Seafish's 2009 Seafood Guide, a catering
  guide whose cod entry begins "All year round" before giving a trade
  season of June to February. The ring showed cod off from March to
  May while all three coasts had it in and Cornwall had it at its best.
  Removing the ring from every fish changes no verdict in any week (it
  was `lead: false`, so it had no calendar row, wheel dot or feed
  event). Seafish stays in the register and in each fish's sources, and
  the four ring notes a visitor can use moved to the food's notes: cod's
  best quality July to October, monkfish's October to May, squid's
  October to March, and mussels not at their best when spawning in
  spring.
- **Every ring of a food with two or more rings is named in the data.**
  Seven dials had an unnamed ring beside a method ring, so the ring list
  read BLACKBERRIES beside WILD. The unnamed ring is now a method ring
  of its own: Outdoor beside Glasshouse (cucumber, peppers, tomatoes),
  Cultivated beside Wild (blackberries, gooseberries, hazelnuts), Market
  beside Wild (morels), as pak choi, watercress and girolles already
  were. No template builds a name, so the list, the calendar and the
  wheel agree.
- **"Also this week"** replaces "Great this week" on a food page: three
  foods of the same family that are YES or JUST, each with its verdict
  tag, and "and N more" counts the rest of the family. Blackberries had
  no section, since no other soft fruit was YES while two were JUST. A
  family with nothing else in still shows none: a herb page does not
  offer mussels.

- **The date phrases are deadpan, one distance scale, and Now groups by
  distance alone.** On the way out had 29 foods, every one ending within
  the week, in six groups, because the group label was each food's whole
  sentence: "Just about" split 12 from 14, and "then available from
  storage until late April" made groups of one or two. The label is now
  the distance to the one boundary ("A few days left") and the rest of
  the sentence is an aside under the food's name, as "first ones in a
  week or two" already was. The words lost their presenter's voice: "A
  few days left", "A week or two away", "Tailing off until late
  November", "First ones in April, in earnest in May", "A few about now,
  in earnest in a week or two", "Under glass for now. Outdoor from early
  July."; never "At its best", "Just about", "properly", "any day now"
  or "Still great but". The bands are Just arrived, On the way out, On
  the way in, Great this week, Available from storage and Under glass.
  "Available from storage" stays in full. Helen: "we need to rationalise
  the language, and we need to sound less like Jamie Oliver."

## 2026-10-22, after the full review

- **The Good Fish Guide lines are sentences, dated.** "Good Fish Guide,
  October 2026: a best choice (rated 2) from the North Sea, caught by
  otter trawl. Other stocks and methods rate from 2 to 4, so ask where
  and how it was caught." A line with no "best choice" to orient the
  reader says the scale: "rated 3 at best (1 is the best, 5 is the
  worst)". They were the guide's export ("Ask for North Sea (C&S), Irish
  Sea …; Hook & line (handline)"). The Source data page says the
  ratings are the guide's as of October 2026 and change. No email to
  the MCS: the ratings are restated and credited.
- **No semicolons in anything a visitor reads.** Helen dislikes them:
  two sentences, or a comma and "and". The counter lines, the glasshouse
  date line and the Source data page follow; the data file's older notes
  still carry about fifty, awaiting her word.
- **Seasons checked against named sources**: British iceberg is a
  May-to-October field crop (winter YES-ISH from the glasshouse ring);
  cavolo nero stands through winter to March; spring greens are in in
  May; garlic is sold from store through spring, wet from June; savoy's
  gap is April and May, not seventeen just-about weeks; outdoor tomatoes
  are over by October, the glasshouse ring carrying November; new-season
  lamb is in from June. Sea trout stays YES: net-caught, tagged sea trout
  is legal to sell, and its note says so. Spider crab is left as Sussex
  gives it, since no named source for the Cornish season was found.
- **Quotations name their work**: Carroll's characters carry his name
  after the work; the Marie Lloyd song is Fred W. Leigh's; the three
  bare Wodehouse lines name a book each.
- **NEVER lines rewritten** for bananas, peanuts and cashews, in Helen's
  words; "UK-produced, or sassy about why it isn't."
- **A food page says its season in words**: "In season July to
  October." under the dial, the whole food's fresh weeks (a glasshouse
  ring counts as held, so it is left out). The page's title asks "When
  are raspberries in season?" and, for a food of one ring, only the dial
  picture answered.
- **The ring list says "From the outside in:"**, since a fish's coasts
  share one colour and nothing else said which row was which ring.
- **Shared sources once.** The ring list named the source on every row
  ("New Covent Garden Market & Defra" four times under apples); a row
  names only what differs from the sources every ring shares, which are
  said once under the list. Sources in a sentence join with commas and
  "and", never "&".
- **A food's `said` form** for names that must not be lower-cased
  mid-sentence: "Is it John Dory yet?", "Dover sole", "Brussels
  sprouts", "Jerusalem artichokes", "runner & French beans", "Brazil
  nuts".
- **"Skates and rays"**, not "Skates & rays".
- **"A yes, a no, or a when"** in the home description: no season here
  is a date.
- **"Verdicts correct as of"**: home and Now carry 173 of them.
- **The signature hearts are not a link.** About is the footer's word
  and the nav's "??".
- **A glasshouse ring's just-about weeks count for nothing** in the
  whole food's timeline: cucumber's headline said "then glasshouse-grown
  until late November" while its glasshouse row said "for a few more
  days".
- **Now's title says the week**: "In season in three weeks", "6 weeks
  ago"; it said only "In season" beyond next and last week.
- **The header search goes home on Enter only.** It used to go after
  0.3s on one good match or 0.8s otherwise; a slow typist was carried
  off mid-word and a phone lost its keyboard. Typing only colours the
  word and offers a completion.
- **A soft end says so.** "YES. For a few more days." one week and
  "JUST. Until late November." the next read as the verdict getting more
  urgent while the sentence relaxed. A YES whose fresh run ends into a
  just-about tail reads "At its best for a few more days, then just
  about until late November."; a JUST that is the tail, or an isolated
  just-about run, reads "Just about, until late November." The
  thresholds are unchanged.
- **A fishmonger's "fair" months are `in`.** Encoded as `avail`, they
  made ling NEARLY for 35 weeks, langoustines 31 and herring 26, and
  carried them on Now's "On the way" for half the year. Every `avail`
  run of nine weeks or more on a fish ring is now `in`; shoulders of a
  few weeks stay `avail`.
- **A never-food's card links to its page**, "Tell me why →": the page
  has the quotation, the share card and the ways on, and search is how
  anyone finds it.
- **The sustainability page is not linked** until it has content; it
  stays, `noindex`, at its reserved slug.
- **A keepalive commit on main.** GitHub pauses every scheduled workflow
  after 60 days without a commit, the daily deploy and its stale check
  both; `keepalive.yml` pushes an empty commit once the last is 45 days
  old, which resets the clock for all of them, itself included. It is
  the one exception to "never commit on main".
- **Every note in the data file is a sentence for a visitor.** The
  working notes ("FUDGE:", "verify", "Check before launch") were being
  printed in the sources disclosure.
- **Link checks go through `scripts/check-link.sh`**, since a bare curl
  allow rule cannot be made narrow (a trailing `*` lets a second `-o`
  write anywhere).
- **One baked calendar, reordered by script.** Three baked copies, so
  the order switch could work by CSS alone, made the page 759 KB and
  over 10,000 SVG nodes; the no-JS visitor paid most for a switch they
  rarely use. The chart is baked by start and `charts.js` reorders it in
  place; without JavaScript the switch is not shown.
- **No tooltips on the calendar's cells.** Every cell carried a
  `<title>` ("Parsley: going out, weeks 44 to 48"), a native hover
  tooltip with week numbers the site shows nowhere else, against the
  rule that nothing is behind hover; the row's spoken name says the
  season.
- **"Cultivated mushrooms"**, not "Mushrooms (cultivated)": the name
  goes mid-sentence everywhere ("Is it … yet?", "Add … to your
  calendar", the title), where a bracket read badly. The slug stays
  `mushrooms-cultivated`.
- **A method ring says what it is in `method`**, and the verdict reads
  that key rather than matching the ring's name, so a ring renamed
  "Under glass" would still answer as storage does.
- **Sustainability and emissions data live in their own `_data` files**,
  keyed by slug and never merged into `foods.yml`; the shape is in
  `docs/data.md` so the bundle lands in it.

## 2026-10-22

- **A verdict for the whole food.** A food's rings are combined into one
  timeline and the food answers as a whole; no ring "leads" any more.
  `lead: false` only keeps a ring off the calendar, the wheel, search and
  the feeds. Before this a fish answered by its South West ring and
  apples by one cultivar, which made apples JUST while Cox ended though
  Braeburn carried on. (PR #69)
- **YES-ISH** is a verdict of its own for a week of storage or glasshouse
  alone, ranked between JUST and NEARLY, with its own quotation pool
  (`yesish`). Before this a storage week answered YES. (PR #69)
- **One food page shape** for every food: question, verdict, date line,
  quotation, the dial with its ring list as the legend, the counter note,
  Also great this week, one rule, the sources disclosure, the calendar
  line, the way on. Food pages have no as-of line; the footer's says it.
  The earlier "ALL APPLES" data block with runs in months and bands is
  gone. (PR #69)
- **Button mushrooms became Mushrooms (cultivated)**, slug
  `mushrooms-cultivated`; `/button-mushrooms/` forwards. (PR #69)
- **Search: text found only inside a word is no match** anywhere ("ape",
  "lla" get LITERALLY NO IDEA). The header search jumps home after 0.3s
  on one good match or 0.8s otherwise (was 0.6s and 1.5s). "Ask about
  something else" under every home answer empties the hero; the first
  click into a hero holding a word selects it all. (PR #69)
- **The card asks its question only when the hero spells another name**
  for the food (ZUCCHINI is answered "Is it courgettes yet?"); otherwise
  the hero's word is the question. (PR #69)
- **Ordinal dates everywhere**, letters raised: 22<sup>nd</sup> October
  2026, 15<sup>th</sup>–21<sup>st</sup> October. In the caps style the
  letters stay lower-case. The footer's date had lost its ordinal on
  19 October and gets it back. (#65, PR #66)
- **"Still great but on the way out"** everywhere the `last` list is
  named; never "Last chance". Its anchor stays `#last`. (PR #66)
- **Share cards keep their words in the middle square.** WhatsApp and
  some mail apps cut the middle 630px square out of a 1200 by 630 card,
  so everything readable sits in a column inside it; the run fails if
  words stray outside. Cards are drawn at twice the size. The calendar
  and wheel pages get cards of the real charts; the wheel's is a JPEG
  because its PNG was near a megabyte. (PR #67)
- **Icons step down by size, one design at each**: R at 16, IIRY at 32
  and 48, the stack from 96 up. No SVG icon, which a browser would take
  over the PNGs at every size. An 800px profile picture for social
  accounts is drawn into `tmp/socials`, not used by the site. (PR #67)
- **Credits live on Source data**, not About, which ends on the dinner
  line. (PR #67)
- **An action's arrow never starts a line**: the last word and the arrow
  share a nowrap span (`_includes/arrow-words.html`). (PR #67)

## 2026-10-21

- **The 21 October 2026 season bundle and palette are merged** by
  `tools/merge-bundle.py`, once: months on the 4-4-5 week split, the
  `store` state, rings as varieties with `ring` and `lead`, every colour
  and text colour from `colours.yml`, fish counter lines from the Good
  Fish Guide, snipe dropped, wild salmon `unsold`. Helen's windows stand
  for the foraged plants she already had. (PR #61)
- **A calendar feed for every food** at `/remind/<slug>.ics`, and a
  Source data page in Helen's words with the feeds explained three ways
  (Apple, Google, the file). (#41, PR #61)
- **Sustainability and carbon** has a placeholder page, `noindex`, from
  the footer, until the bundle's data is in. (PR #61)
- **The wheel opens on Whole year**, every arc and name at full
  strength; In season is the switch. (PR #61)
- **One page width**: header, main and footer share `--page`. (PR #60)
- **The header's wordmark is the search** on every page but home;
  RHUBARB is the placeholder, IS IT and YET? link home. (PR #60)
- **Short names for the calendar on a phone** are the plural sentence
  form, never invented; a row with no honest short name shows its full
  one. (PR #60)
- **Helen's arrow mark** from her Helen Triages sites is the arrow on
  every action link. (PR #60)
- **The header sticks**; controls take the page's font; every toggle is
  one build, `.switch`. (PR #60)

## 2026-10-20

- **The wheel never turns.** TODAY and the seasons move the line, not
  the wheel, and nothing at its edge is clipped. (PR #58)
- **Time travel, highlight, popover, magnifier and seasons** on the
  calendar and the wheel; the ALL wheel; one card everywhere (the home
  answer's card is the popover). (PR #58)
- **Four season icons from Helen's Inkscape file**, credited as the Noun
  Project licence asks; the TODAY pin redrawn by hand because Helen's
  trace was 416 KB. (PR #58)
- **Type and spacing scales**: every font size and every gap is a token.
  (PR #58)
- **"When are apples in season?"** is a food page's `<title>` and the
  start of its description; the link preview keeps "Is it apples yet?
  Just.". (PR #58)

## 2026-10-19

- **A food at three levels**: row, card, page, each a smaller version of
  the next, never a fourth design. Home's single answer is the food's
  card. Going from the card to the page moves the word, the verdict and
  the dial into place with cross-document view transitions. (PR #58)
- **Home search ranks by tier** (exact, at the start, at a later word),
  one hit per food, and only ever narrows as letters are typed; the hero
  completes the best match and takes its colour. (PR #58)
- **A kitchen sink page** shows every shared component at rest, hovered
  and focused, with the forced states copied from the stylesheet's own
  rules. `tools/dev/shots.js` takes the design-review set. (PR #58)
- **Never-foods are ghost grey**, `--never`, never the pink. (PR #58)
- **The licences read CODE: MIT and DATA AND WRITING: CC BY 4.0.**
  (PR #58)
- **Three fonts, one job each**: Newsreader italic for quotations, Anton
  capitals for verdicts and the names of pages and sections, Atkinson
  Hyperlegible Next for everything else; Atkinson at 400 and 700 only.
  (PR #58)
- **"Great this week"** everywhere, never "Great now". (PR #58)
- **A variety reads "Rhubarb (forced)" in a list and "forced rhubarb" in
  a sentence**; cultivars keep their capitals. (PR #58)
- **The logo's RHUBARB is underlined**, the hero rests as the logo, the
  nav sits at the right on every page. (PR #58)
- **Verdict tags sit at the row's end on a dotted leader**, only where
  verdicts mix. (PR #58)
- **A favicon and an app icon**: IIRY with the R in rhubarb. (PR #58)

## 2026-10-18

- **Season dates in words the data can stand behind.** The data is
  weekly and mostly from monthly calendars, so no season boundary is
  ever a calendar date; the as-of date is the only date. (PR #18)
- **A daily rebuild** at 03:30 UTC, and a stale-build check that opens
  one issue when the live site is more than two days old. (PR #18)
- **Share cards**: a dated picture of the answer for every link preview,
  because chat apps keep the first preview they fetch. (PR #39)
- **The About page** in Helen's words, reached from the signature hearts.
  (PR #39)
- **Helen's NEVER list**: thirty-one foods, lines played for laughs, never
  at anyone's expense. (PR #39)
- **Rhubarb and custard, in three typefaces**: custard and the forcing
  shed as the two backgrounds, rhubarb pink as the one brand colour,
  which never carries body-size text. (PR #18)
- **One verdict function**, `assets/verdict.js`, run in the browser and at
  build; the Liquid templates only read `_data/baked.json`. (PR #18)
- **The quotations vetted** against the scope document's tests; out of
  copyright or single attributed lines relied on as fair dealing, which
  is Helen's call. (PR #18)
- **The 18 October palette**: every colour passes on shed and custard.
  (PR #18)

## 2026-10-14 to 2026-10-16

- **Weeks, not dates.** A week is the coarsest unit at which "just about
  in" means something: week 1 starts on 1 January, each week is 7 days,
  week 52 takes the remainder.
- **No plugins, no npm, no gems beyond Jekyll, no raster images in the
  repository.** Every mark is drawn in code. Every request for one has
  been refused.
- **No trigonometry in the templates**: arcs are dashed circles with
  `pathLength`; rotation is a transform. Only `assets/charts.js` uses
  sine and cosine.
- **The dial's radius means season length**; the verdict is set in the
  food's colour.
- **Culinary groups** rather than botanical ones.
- **MIT for the code, CC BY 4.0 for the data and writing.**
- **The data README that never was.** `_data/foods.yml`'s own header is
  the schema; there is no separate README in `_data/`.
