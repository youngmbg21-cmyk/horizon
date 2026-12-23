# CLAUDE.md

## Design rules — read before any visual change

Follow **[docs/LS-DESIGN.md](docs/LS-DESIGN.md)** (the Legora + Stripe way) for every change a person can see.
Where an existing page does not match it, the page is wrong, not the rule.

## Talking to the owner

The owner is not a developer. Explain everything in plain, simple English and keep summaries short.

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

- `index.html` blocks marked `NEW LOOK (L+S) · Phase 0` and `Phase 1`: the switch, backup, top bar, and the one side panel (Overview / Assistant), Apply / Undo / History.
- `nl/core.js`: shared page framework. One file per page: `nl/today.js` (+ `nl/review.js`, the Full review), `nl/money.js`, `nl/plans.js`, `nl/future.js`, `nl/notebook.js`, `nl/setup.js` (Setup + Settings), `nl/phone.js`. `nl/lesson.js`: "walk me through" lessons in the assistant panel. `nl/directions.js` + `nl/handbook.js`: directions around the app (see below).
- Extra tabs live in their own files and are added with `NLP.addTab` (in `nl/core.js`): `nl/x.js` (shared helpers and saved data, `state.nl.x`), `nl/x-week.js` (Today › This week), `nl/x-compare.js` (Future › Compare), `nl/x-goals.js` (Plans › Goals), `nl/x-life.js` (Plans › Life changes), `nl/x-decisions.js` (Notebook › Decisions), `nl/x-together.js` (Money plan › Waiting), `nl/x-explain.js` ("What this change means" in the side panel after a saved change; switch in Settings › General). `nl/x-minpension.js` (Future › Accounts › Bring in from minPension: reads the minPension PDF on the device, highlights New / Update rows, saves through History). Two pages of their own: `nl/x-yourplan.js` (Set up your plan: every setting in order, changed in the side panel; Settings head and New look menu) and `nl/x-cando.js` (What Horizon can do; New look menu). The side panel's black button is pinned to the bottom of the panel (`nl/core.js`), and "Back to …" values live in `state.nl.x.before`. A new tab is a new `nl/x-*.js` file, not a change to a page file.
- The new look is the default; a device that chooses "Back to the old look" stores `horizon-finance-os-v1:look = old`. All new-look CSS is scoped to `html.nl`, so the old look must stay pixel-identical.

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
