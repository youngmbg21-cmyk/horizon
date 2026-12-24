# CLAUDE.md

## Design rules — read before any visual change

Follow **[docs/LS-DESIGN.md](docs/LS-DESIGN.md)** (the Legora + Stripe way) for every change a person can see.
Where an existing page does not match it, the page is wrong, not the rule.

## Talking to the owner

The owner is not a developer. Explain everything in plain, simple English and keep summaries short.

## PLAIN LANGUAGE IN EVERY ANSWER (owner's rule)

Every answer, from the AI or from the app, in English and Swedish: the answer first in one short sentence; then how much, from whom and for how long; everyday words; before or after tax, estimated or not confirmed; one next step. Sources go behind "Where this comes from". Bad news and warnings are never left out. (`plainRule` in `index.html` says this to the assistant.)

## FOR ANYONE, IN ANY COUNTRY (owner's rule)

- No person's name, amount or employer in the code, the tests or the samples. A new person starts with an empty app. Tests use the made-up plan in `tests/nav/sample.js`.
- No country's rules, offices or tax in the code. The assistant looks them up for the country the person lives in (`state.homeBase`), after asking, and keeps the answer with its date and page. Not sure: say so, count nothing, say who to ask. The one exception is `nl/x-minpension.js`, a way in for Sweden.
- Amounts are kept in the plan's own currency (`state.baseCurrency`, `baseCur()`), never assumed to be kronor.
- `node tests/neutral.js` checks this; run it before merging, with the nav test.

## THE ASSISTANT KNOWS EVERY NUMBER (owner's rule)

- **Every number a person can see in the app, the assistant can explain**, on every page and in Brain and Terminal: what it means in everyday words, how it is worked out, what is counted and what is left out, what it is now, and whether it is the saved plan or a change being tried. It never guesses a meaning; if it does not know, it says so.
- **Every new build teaches the assistant in the same change.** A new or changed number, page, button or word gets its meaning in the one place that both the page and the assistant read, so they can never say different things. English and Swedish questions both work.
- **A number that counts things lists them by name** when it is pressed ("4 pensions counted" shows the four, and any left out with the reason).
- The one place is `nl/x-meaning.js` (`NLMN`): each number's names and meaning in English and Swedish, and the names a count lists. `node tests/numbers.js` opens every page and fails on a number without a meaning; run it before merging.
- **Not done until asked**: before a build is called done, ask "what is …" about each new or changed number in the running app and read the answer. The Deep Check does the same.

## BEFORE AND AFTER EVERY BUILD — the survey, the checks and the merge (owner's rules, carried over from HaTi)

- **ONE SURVEY BEFORE APP CODE IS BUILT OR FIXED**, never for questions, drawings, rules or notes. Three questions, asked together:
  1. **Deep Check**: Run · Skip
  2. **Shortcut check**: Run · Skip
  3. **MERGE**: Merge into main · Hold ("Merge into main" is the yes to merge once built and checked)
- **DEEP CHECK** = a FRESH reviewer (a helper that did not build it) checks (a) BUILT AS AGREED: the request or picked drawing, part by part; (b) every place the change shows (each page and tab, side panel, phone, Ask box and Handbook, Swedish, old look untouched) and loose ends. Each finding is PROVED BY PRESSING it in a browser, not by reading code. All found is fixed before the merge, and reported first. A finding that needs the owner HOLDS the merge.
- **SHORTCUT CHECK — Claude honest against the request** (also whenever the owner says "Shortcut check"). Done before saying "done" and before the merge:
  1. The owner's words VERBATIM, every ask marked Done · Partly · Not done · Done differently. Done ONLY once seen working in the running app; every photo looked at.
  2. Each shortcut confessed: from memory, guessed, tested only by reading code, a place skipped, a test loosened, the ask narrowed.
  3. A fresh helper given ONLY the owner's words and the change says whether they match. Never skipped.
  4. Every gap fixed or asked about.
  5. Reported in **bold**: checklist, shortcuts, fixed, waiting, or "no shortcuts found".
- **MERGING WAITS FOR THE OWNER**: "merge it", "auto pilot", or "Merge into main" in the survey. Pushing the working branch needs no yes (say so in the summary). A merge = bring `origin/main` into the branch, run `node tests/nav/run.js`, then push to main; no pull request unless the owner asks. Never skip or loosen a test, never rewrite history.
- **"AUTO PILOT"** is a standing yes for that one task: the Deep Check always runs, all found is fixed, then push and merge unasked.
- **A bug met on the way that the build did not cause is not fixed**: name it in one plain line and ask.
- **THE LAST LINE OF A BUILD REPORT**, on its own: `⚠️ ACTION NEEDED — MERGE: reply "merge it"` (and what goes live), or `✅ Merged — nothing waiting`.

## Where the new look lives

- **The four doors**: Today (Overview, Brain, Terminal) · Money (This month, Next 12 months, Trips, Years ahead) · Future (Retirement, Accounts, Try a change, Places) · Papers, plus Settings (Your plan, This app). The map is ONE list, `NLP.DOORS` in `nl/doors.js`: which page and tab sits behind which door, and the smaller views under a tab. Open a place with `NLP.view(page, tab)` or `NLP.openDoor(door)`; old names still lead to the right place (`WAS`, `MOVED`).
- **The page header stays** (title, tabs, buttons) and the rest scrolls under it: `.nl-wrap > .nl-head` in `nl/core.js`; its height is in `--nl-head-h`.
- **Number cards are always on top of the page** (`NLP.kpiRow` in `nl/doors.js`). Symbols come from `nl/marks.js` (`NLP.mk(name, colour)`), never the device's own emoji.
- `index.html` blocks marked `NEW LOOK (L+S) · Phase 0` and `Phase 1`: the switch, backup, top bar, and the one side panel (Overview / Assistant; History and How this works open in it), Apply / Undo.
- `nl/core.js`: shared page framework. One file per page: `nl/today.js` (+ `nl/review.js`, the full review), `nl/money.js`, `nl/plans.js` (Trips, Places), `nl/future.js`, `nl/notebook.js` (Papers), `nl/setup.js` (This app), `nl/x-yourplan.js` (Your plan), `nl/x-cando.js` (What Horizon can do), `nl/phone.js`.
- `nl/x.js`: shared helpers and saved data (`state.nl.x`). Parts of a page in their own files: `nl/x-fix.js` (the cause of short months and the ways to fix them), `nl/x-week.js`, `nl/x-ends.js` (when a cost or an income ends: "Ends" in This month, the timeline in Years ahead; the sums are in `index.html`, "WHEN A LINE ENDS", and a copied month list always starts from `getPlanned`, never `getEffective`), `nl/x-compare.js` + `nl/x-life.js` (Try a change), `nl/x-goals.js`, `nl/x-decisions.js` (decisions in Papers), `nl/x-together.js` (Waiting for you two), `nl/x-explain.js` ("What this change means"; switch in This app › Assistant), `nl/x-minpension.js` (brings in pensions: a paper from any country, read by the assistant, and Sweden's minPension PDF, read on the device), `nl/x-home.js` (My home), `nl/x-owner.js` (`NLO`: whose an income is and how often it comes, `state.lineInfo`; asked once; one time and once a year are never spread out), `nl/x-survivor.js` (`NLSV`: Future › Retirement › If something happens; ONE month-by-month sum, `NLSV.model`, feeds the page, the panel and the Ask box, so they can never differ; unknown is said, never guessed). A new part is a new `nl/x-*.js` file.
- `nl/x-panel.js`: folding the side panel away (HaTi's way). `NLP.panelFolded()`, `NLP.showPanel()`; a new place that shows its details in the panel must open a folded panel.
- `nl/x-full.js`: full screen for Brain and Terminal (HaTi's "Present this page"): bar with Pointer, Exit pointer, Pen, Clear, Close; the details are the same side panel made dark, with its own fold (`NLP.panelOver`). It covers the page by CSS (`html.nl-full`), never redraws it.
- `nl/x-numbers.js`: the one list of key numbers (`NLK.list()`), read from the pages' own number cards, for `nl/x-brain.js` (Today › Brain) and `nl/x-terminal.js` (Today › Terminal). A new number card gets an `id` and a line there. **Brain rests until asked**: it turns only after "Turn", stops when the page is left, and draws nothing at rest (owner's rule).
- `nl/x-meaning.js` (`NLMN`): what every number means. Feeds "What this means" in Brain and Terminal, the answer to "what is …" in the Ask box (no key needed) and the assistant's tool `explain_number`.
- `nl/suggest.js`: the suggestions over the Ask box. `nl/lesson.js`: "walk me through" lessons. `nl/directions.js` + `nl/handbook.js`: directions around the app (see below).
- The new look is the default; a device that chooses "Back to the old look" (Settings › This app) stores `horizon-finance-os-v1:look = old`. All new-look CSS is scoped to `html.nl`, so the old look must stay pixel-identical.

## SCREENS — every visual change is measured before it is called done

- The screens: 1366×768, 1536×864, 1920×1080, 2560×1440.
- Before saying a visual change is done: open the real page at ALL four sizes, take a photo of each, and show the owner the photos.
- At every size, measure and report:
  1. NO DEAD BAND: the page content and the side panel together fill the window. The gap between the content's right edge and the panel's left edge is at most 32px. Content grows to fill, or is centred — never stuck to the left with empty space beside it.
  2. NOTHING CUT, NOTHING OVERLAPPING: no text or chart is clipped, hidden behind the panel, or scrolls sideways.
  3. CHARTS GROW WITH THE PAGE: on a wide screen, cards and charts use the extra width (more columns or wider charts), not more empty space.
- A failed measurement is fixed before merging, never shipped quietly.
- Never say "looks fine" without the measurements.

## DIRECTIONS — the assistant takes people around the app

- Everything typed in the Ask box goes through ONE reader first (`nl/directions.js`): place words, things inside pages, everyday task words, "how do I" (Handbook). Only if nothing matches does the AI answer. Moving is never doing: a direction never presses, saves or deletes.
- A new page, tab or head button needs place words or a task, and a Handbook chapter (`nl/handbook.js`). Any change to a button's label updates its chapter in the same change.
- Word lists are in English and Swedish.
- Before merging, run `node tests/nav/run.js` (it also runs on every pull request): the navigation exam must stay at or above its floor, and every page, task and Handbook step must be reachable.
