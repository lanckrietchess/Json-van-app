# Lanckrietchess Training Hub

Chess training web app of Kyenzo Lanckriet (lanckrietchess, certified chess coach). Live: https://lanckrietchess.com, and the older address https://lanckrietchesstrainerhub.vercel.app keeps working (`/` the landing page, `/app.html` the app, `/reset.html` a clean copy that keeps the progress). Installable as a PWA, no app store. This file describes 9.138.0 (30 Dec 2026); the live version is in `version.json`.

**Three files, three jobs**
- `CLAUDE.md` (this one): the rules, the map and the recipes. It is loaded in every session, so keep it under 45 KB: a release adds one line to the map here, never its story.
- `docs/HISTORY.md`: every release in full (what, why, tables, SQL file, suites). Over 300 KB: never read it whole. Look things up: `grep -n "LC155" docs/HISTORY.md | cut -c1-1500`. A release adds its bullet there.
- `PROJECT_KNOWLEDGE.md` in the Claude project "App Maneger": the business (prices, decisions, what is live, what Kyenzo does himself, open questions). Update it when one of those changes.

The code wins over all three. `HANDOFF.md`, `README.md` and the `LC3x_NOTES.md` are history.

## Working with Kyenzo

- He writes Dutch, is not a developer and reads on his phone. Answer in Dutch, short and concrete, no jargon. Everything a visitor or member sees is English, in his coaching voice: short, plain, honest.
- Do the whole job in one go. At most one question, with a default answer.
- Work on a branch and open a pull request. **Every merge to `main` (that is the live site), every SQL that runs live and every deploy of a server function needs his own yes for exactly that version**, on a question card; a yes counts once. When something was refused, do not try another way: say what it is and ask.
- Never without his yes: remove files, rows or accounts; send a message or mail to anybody; anything that needs his accounts (Cloudflare, Stripe, Meta, TikTok, Google, GitHub settings).
- Secrets go only into Supabase (Edge Functions, Secrets) by his own hand. Never in the chat, the repo or the page. Never change `PID_SALT`. The addresses of his test accounts are never in the repo (live in `lc143_testers`).
- Say what was not tested. Test a road the way a real new person sees it: a fresh install, not an admin.

## Rules that never break

**What people see**
1. No promise of a rating or a result. An estimate says "an estimate, not a promise" and needs enough analysed games. "Lifetime access" is the name of ONE product since 1 Jan 2027 (LC204, his own decision) and is explained wherever it is sold: for as long as Lanckriet Chess exists, all of Pro with its updates, no separate courses later. Never "lifetime" for anything else, never "for life" or "forever". Never an invented number, review or price. His own numbers: 304 to 2105 (peak), never 355; his best friend Mathijs +650 Elo in 2 months (Chess.com rapid: 525 on 13 September 2024, 1175 on 10 November 2024; checked in his games on 30 Dec 2026, before that the texts said 630). "Free" and "cheap" are not the pitch.
2. Every sentence of the coach about a move is a fact read off the board (`LC83`). A new sentence needs a rule in `tests/coach_truth.test.py`.
3. Value first: no e-mail and no sign-in before a person's first finished review. One step at a time: every screen of the road has one clear next step.
4. **Two ways to pay, next to each other, everywhere** (`LC173.open`, `#lifetime`, `/start`): lifetime access once (100 places at €200, 50 at €300, 50 at €400, then it closes by itself) or one month first, and what somebody paid for Pro comes off. The database decides the price (`_lc204_offer`). The year is only offered when lifetime access is closed (`LC155` / `LC174`). The free trial is 14 days, for who does not want to pay today.
5. Every paid step: plain terms, an UNTICKED box, wording `w3-2026-12-24` (the member asks for an immediate start and keeps the 14 days; all the money back in the first 14 days). The same words in lc73 / lc90 / lc97 / lc99 / lc106 / lc155 and `functions/stripe/stripe.js`. `#withdraw` stays reachable.
6. A person's games may be shown without a name. Words or a name only after their own yes (`LC141`, `_lc149_name`, `_lc150_names`).
7. Never add a gate, sheet or question that ignores `LC26.pop.came()` (somebody came for one page), `App.isPro()` (somebody paid), `window.__lcOwnPage` or `LC186.road()`.
8. No AI answer on the owner's bill: AI runs on the player's own key (`LC92`) or Chrome's own AI. Server AI only for the community moderation cap and, in the Social Media Manager, on the workspace's own key (Vault).
9. "Stop" in a DM is stop (`opt_out`). Nothing goes to a lead by itself unless Kyenzo switched that automation on; drafts wait for a tap.
10. Phone first: 390 px wide, tap targets of 44 px, no sideways scroll. Dark slate `#0f172a`, cards `#1e293b`, accent `#38bdf8`, gold `#fbbf24`. Calm (LC189): one filled button on a screen, no banner except on the start page, everything that is not the task of the page is a row that opens (`fold` / `rows` in `lc189.js`).
11. Errors show the real reason, never a general "no connection".
12. The landing page informs and installs. Money lives in the app and on `/newyear`, `/pro` and `/gift`.

**What it is made of**
1. The app is one file, `app.html`, plus `owner.js`: the tools of Kyenzo and his partners (the Creator Studio closure, LC79, LC122, LC150, LC202, LC206, LC208), which only their devices load (LC209, 9.143.0). Vanilla JavaScript, Tailwind from its CDN, chess.js and chessboard.js from cdnjs. No framework, no bundler, no npm packages for the site.
2. Course content comes only from `content.json`. It started as Kyenzo's ChessTempo exports; on 26 Dec 2026 he allowed changes to the moves themselves: one move of his own per position (`tools/one_line.py`), weak moves replaced by what Stockfish plays (`tools/stronger.py`, report in `tools/stronger.md`), answers to replies that were missing (`tools/gap_lines.py`, `tools/first_moves.py`), and small courses made from games (London, Bird, Dutch: `tools/small_course_apply.py`). Colle, Caro-Kann and Semi-Slav always stand first. Never change a move, chapter, order or level by hand: use the tools, then run `python3 tests/course_moves.test.py`, `python3 tests/notes.test.py` and `python3 tools/bridge_lines.py --write`. What was allowed so far (generated drill texts, the merged export, popularity order, the Labs, Kids and Calm content, cleaned notes) is written out under "The rules as they stood" in `docs/HISTORY.md`. Every other change to a course is Kyenzo's decision.
3. Admin settings live in the `v5` section of `content.json` (Publish in the app) or in `lc89_cfg` / `lc129_cfg` in the database. Do not hardcode them.
4. Stockfish runs in the player's browser (`engine/`), one job at a time: a new job ends the running one (`superseded`), so wait and retry.
5. Rights are decided by the server (`public.is_admin()`, `admin_users`), never by an e-mail in localStorage.
6. Owner tools stay: the switcher `LC49` and "Test as Owner / Pro / Free" (`LC53`), never removed or covered. The owner account is lanckrietchess@gmail.com.
7. `sw.js` is network-first for `/app.html` and `/owner.js`. Never cache-first again.
8. A text on the landing page has its own `data-cms` key: never reuse or renumber one, his published texts are stored by key.
9. TikTok's screen for a post from the app (`LC179`) and what the platforms' reviewers try (`LC183`, `LC184`) are contract: never loosen one.

## The map

### Pages of the site
`index.html` landing · `app.html` app · `newyear.html` `/newyear` · `pro.html` `/pro` · `gift.html` `/gift` · `g.html` `/g/<code>` (unwrap a gift) · `buy.html` `/buy/pro|vip|ebook` · `learn.html` `/learn`, `/learn/think|openings|plans|endgames|review|time[/<code>]` (free lessons) · `l.html` `/l/<code>[/<name>]`, `/r/<name>` · `kids.html` · `seniors.html` · `clubs.html` · `creators.html` · `connect.html` (Google's way back) · `stage.html` (second screen) · `privacy.html` · `terms.html` · `delete-account.html` · `mail-off.html` · `reset.html` · `404.html`. Rewrites: `vercel.json`; `tools/build-site.mjs` makes `_redirects` and `_headers` from it for Cloudflare.

### Folders
- `lcNN.js` in the root: the readable source of a module; the same text stands in `app.html` between `/*@@module lcNN*/` and `/*@@end lcNN*/` (`tools/modsync.py` knows which ones stand in `owner.js`). The Creator Studio closure itself has no other source: edit it in `owner.js`.
- `functions/<name>/`: Supabase Edge Functions. `arena/` (root): the function `arena`. `sql/`: every migration, by date.
- `data/`: made by tools (freemium, Labs, blueprint, model games, positions, kids, i18n). `assets/`: pictures, voice clips, brand icons.
- `tools/`: scripts (below). `tests/`: suites. `sources/`: his raw exports and the book, never public (`.vercelignore`, `build-site.mjs`).

### Modules
Read the root file, not `app.html`. Modules are `const`, never `window.X`: check `typeof LC155 !== "undefined"`. The next free number is **LC211**. `app.html` may use LC79, LC122, LC150, LC202, LC206, LC208 and `LanckrietStudio` only behind a `typeof` (or in a try): on a player's device they do not exist. Something a PLAYER needs never goes into one of them.

*Older layers without markers (inline in `app.html`):* LC19 quests, local game log, Wrapped · LC25 auto-advance, `alt.check` (Stockfish judges another move) · LC26 levels and locks, sign-in (`sync`), `pop.came()` · LC27, LC28 live and creator pages (old) · LC29 the `?` help · LC31, LC32, LC33, LC33S captions, LC35S cloud library, LC54S scenes: the Creator Studio closure (in `owner.js`) · LC79T coach tone and Sparring (`const LC79` in `owner.js` is the Creator Studio: always write `LC79T.x` for the other) · LC80 first run, `scan.analyseGame` · LC81 "Train now", progress backup.

*The road of a new person*
- LC87 first script of both pages: in-app browsers (Instagram, TikTok), install state, `__lcSite` · LC177 errors on phones reach the owner · LC159 the very first screen (one question: the chess name)
- LC94 funnel steps, source, the `?u=` deep link · LC136 onboarding links · LC185 their name in the link, `#review-link` · **LC186 the automatic road behind one link: name, review, short schedule, first month, paid without an account** · **LC187 the free lessons per struggle: `/learn/<kind>` (own light page `learn.html`), `#lesson-links`, the four messages after a review** · **LC203 one link for everybody: `/start` (`learn.html` in start mode, words in `data/learn/start.json`, server `lc203_put`): 1 to 10, what holds you back, a free lesson, will you invest, the first month paid today; a no gets the free review. The same end behind every lesson. On this road the free days are only for "I want to try it first" (`LC155.takeFree`), and `LC140.dmRoad()` is over as soon as somebody pays** · **LC210 that conversation inside the app: the menu of the app on `/start`, the unfinished chat on `#dm` in a frame, `out()` into the review without loading again, every answer in the DM (kind `start`), his drafts "want to see how I can help you?" with `/start/dm/<code>` (`?lc210=0` = off)** · **LC204 lifetime access: the ladder, `#lifetime`, `/lifetime`, money back, the owner's list** · **LC205 after the lesson: did it help, the message of the day after, "Remind me", "Ask somebody to buy it" (`/for/<code>`, `for.html`), his hello video on `/start`** · **`/guide` ten pages for Google, written by `tools/guide_pages.py` (the words stand in PAGES; every line must be in his courses, every position in a free lesson, every claim is counted): change the tool, never the html**
- LC140 DM first (every new player starts in his DM) · LC129 the DM thread `#dm`, trigger words · LC126 personal invite, `#schedule`, `#progress`, Pre-Game Focus · LC135 review card in the DM, language · LC138 `#my-plan`, conversation script · LC141 permission for content, `#feedback` · LC145 every leak and its solution, the MSPC frame, support sheet · LC132 the tours · LC107 roadmap gift · LC139 the reasons why people stop
- LC42 first review · LC158 play a mistake out on the board · LC162 the review under the board in Trim · LC161 own mistakes as puzzles `#my-mistakes` · **LC207 your mistake as a puzzle for a friend: `/p/<code>` (`p.html` -> `learn.html`, `T.friend`), only with one or two good moves** · LC118 free review, deep coaching for a token · LC119 import and analyse every game · LC58 background analysis (work in the background always asks the engine with `{low:true}`: it waits for what is on the screen)
- LC88 one guide banner at a time · LC84 the rest of the road · LC110 core menu and Level 20 · LC165 short top bar on a phone · LC175 board first on a phone · LC160 one page, one decision (`#upgrades`, `#vip`, Home)

*Money*
- LC173 one offer everywhere, own currency (`/pro`) · LC155 the first month, `#new-year`, the Elo race in seasons (`#race`; LC200 = its SQL), manage, pause and cancel, All Links & Checkout Hub · **LC191 (SQL + parts of LC155 and `stripe`) a fair price per country, pause, money back in one tap, a month for a month, Stripe as the seller (switch, off)** · LC174 `#my-month`, then the year · LC171 gifts · LC172 `#give-access` · LC113 `#dm-sales`, "Did they pay?" · LC34 launch prices, licence · LC44 Payment Links · LC73 trial, referrals, short links · LC76 older gifts · LC85 upgrade sheet · LC90 Day-7 pop-up, layered access · LC97 after the trial · LC99 consent, `#withdraw` · LC106 2-week Sprint · LC124 free openings · LC111 model games, trial hold · LC128 price per week, Review Vault · LC151 business partners, split and ledger

*Training*
- **LC188 today’s session on the start page: Think, Theory, Trim in 15 minutes, three times a week, the three questions on Sunday, what holds a person back, the messages for members** · **LC190 `#steps`: only M, S, P, C or T (how much time is this move worth), five positions a round, the test of the week (`data/steps/`)** · **LC189 the calm layer over every page, letter size, boards to earn (`?lc189=0` = off)**
- LC83 the honest coach (`diagnose`) · LC92 AI on the player's own key, `#ai-keys` · LC146 free AI in two taps, translations · LC93 "from the board" · LC95 `#think` MSPC trainer on his games · LC96 `#learn-mspc` · LC120 Ranked MSPC · LC104 White repertoire · LC105 `#opening-path` · LC108 the Labs · LC109 `#blueprint30` · LC100 his games everywhere · LC103 Moment Finder · LC127 `#premove` · LC61, LC62, LC63 bots, LC64 puzzles · LC55, LC56 board on a phone, photo scan · LC60, LC74 the coach's voice · **LC192 how long they thought · LC193 `#my-openings` · LC194 hints in three steps, words for numbers, chess words · LC195 `#guess` my move · LC196 a card per opening, five real positions after a level · LC198 one goal per lesson, try first**
- **LC201 the bot plays like a person of its rating up to 1900 (Maia, `maia/`), the Weakness Challenger asks your question** · LC148 daily puzzle, streak, proof · LC149 Move of the day, friends · LC166 web push · LC167 the chess week · LC117 20 languages (a member's language: `lc117_prefs.code`) · LC199 what's new (`data/news.json`: one sentence per release) · LC125 Kids · LC131 Calm mode

*Community and content*
- LC153 community, rights per plan, moderation · LC38, LC39, LC46, LC65, LC68 its older parts · LC72 coach chat, landing editor, Coach inbox · LC69 landing texts, books · LC86 Wall of Love · LC82 older giveaway, proof board · LC89 landing editor (only in `index.html`) · LC98 videos per Elo, lanes · LC70, LC75, LC77 library and books
- LC79 Creator Studio 2.0 (editor, captions, export) · **LC202 film a browser: his live game cut out, moved, with its sound (scene `web`)** · **LC206 the student behind a video: who won Elo first, their Elo in the picture, the video itself into their chat at the export** · **LC208 the Skills tab, the skill check on a take, the shared library (hooks, titles, outlines, ideas: rows from `data/studio-library.json`)** · LC66 its sections · LC150 Content Studio and `/stage` · LC147 student games, framework video · LC179 one video, every channel · LC114 his own socials · LC121 readiness for the social APIs

*Owner and partners*
- **LC209 who loads `owner.js` and when (owner, partner, business account, Social Media Manager only; `lc-own` on the device for 30 days); the short feedback question and the schedule history of players, which were in LC150**
- LC122 Social Media Manager `#smm` · LC123 Admin menu · **LC197 `#overview`: who trained, who needs a nudge, map, groups, sales, the month** · LC137 Growth dashboard `#growth` · LC168 nightly copy `#backups` · LC176 own web address · LC30, LC49, LC53 admin and switcher · LC67 simulate a first login · LC59 verified rating, milestones · LC57 opt-in mail

*Small older helpers:* LC36, LC37, LC40, LC41, LC43, LC45, LC47, LC48, LC50, LC51, LC52, LC71: each says what it does in its first comment. LC102 stands only in `index.html` and does nothing any more.

*Numbers that are only SQL or a function:* LC91, LC101, LC112, LC115, LC116, LC130, LC133, LC134, LC142, LC143 (testers), LC144, LC152, LC154, LC156, LC157, LC163, LC164 (delete everything), LC169 (`feed`), LC170 (`mail`), LC178 (nightly tidy), LC180 (stop word), LC181 (fast lists), LC182, LC183, LC184.

### Edge Functions (Supabase project `wllljllajadiwjdsageu`)
`arena` tokens, wallet, content library, chat · `stripe` checkouts and webhook (`newyear`, `newyear-year`, `subscribe`, `trial`, `gift`, `kids`, `vault`, `mysub`, `owner-time`, `owner-pay`, `fx`, `ops` ...) · `stripe-links` webhook of the Payment Links (each of the two ignores the other's payments) · `social` Instagram, Messenger, TikTok, YouTube (`smm.js`, `fblogin.js`, `tiktok.js`, `youtube.js`, `content.js`, `webhooks.js`, `corpus.js`, `board.js`) · `mail` the one place that sends mail · `push` web push · `backup` nightly copy · `feed` GitHub jobs bring data and code · `kids-mail` · `elo-verify` · `community-check` · `captions` (needs `ELEVENLABS_API_KEY`) · `translate`. All with `verify_jwt` off. `fen-scan` and `welcome-mail` are in the repo, not live.

### Tools
`modsync.py check|write lcNN` root file and inline text the same · `addmod.py lcNN --after lcMM` a new module · `studio_library.py --sql --pdf` the Studio library and its playbook (`--check`; letters: `LC_FONTS`) · `learn_build.py` the free lessons (texts, positions and their proof; `--check`) · `bump.py OLD NEW` the version everywhere · `build-site.mjs` what the public sees (`dist/`) · `set-domain.mjs` canonical, previews, sitemap · `notes_clean.py`, `course_truth.mjs`, `course_examples.py`, `repertoire_build.py`, `freemium.py`, `model_games.py`, `master_games.py` content · `landing_example.mjs`, `lost_games.mjs` the landing page's numbers (run again after a change in `lc83.js`) · `make_icons.py --check` · `restore_backup.py`. Workflows: his games (weekly), voice clips (`help-audio`, `tour-audio`, `mspc-audio`), `function-code`.

## Recipes

**Start of a task.** `git fetch`, a new branch from `origin/main`, read `version.json`. Never build on an attached or remembered copy, never on another pull request's branch. GitHub through `gh api` (REST only). `app.html` is over 7 MB with very long lines: never print it, always `| cut -c1-300`.

**Change a module.** Edit `lcNN.js`, then `python3 tools/modsync.py write lcNN` and `check`. LC87 and LC94 are also inline in `index.html`; LC89 and LC102 only there.

**A new module.** `const LC188=(()=>{"use strict"; ... return{init,afterRender}})();`, then `python3 tools/addmod.py lc188 --after lc187`. A page: `MOUNT["route"]=mount` in `init`, a level bypass in `LC26.levels.minLevel`, a row in `LC123` (owner) or `Nav5`. The router takes the whole hash as the route: no `#page?x=y`, keep parameters in sessionStorage.

**SQL.** A new file `sql/2026MMDDHHMMSS_lcNNN_name.sql`, safe to run twice, RLS on with no grants, functions `security definer set search_path = public` (plus `extensions` for `gen_random_bytes`, `digest`, `hmac`). Supabase gives every new function to `anon`: revoke it from owner functions. Owner check: `perform public._lc_require_admin()`. Lists on `master_puzzles` choose ids from the index first (LC181). A new table with words of people goes into LC164's and LC183's functions; a cache table into `AGAIN` of `functions/backup/backup.js`. Test it on a local PostgreSQL (`tests/*_sql.test.py`). It runs live through the Supabase connector after his yes. Statements that remove rows ask him again on his phone: never hide or avoid that. Some files wrap functions of older ones (LC153 goes over LC65, LC68 and LC72): read the first lines before you run an old file again.

**Words in other languages.** A new or changed automatic DM text gets a line in every `data/i18n/auto/<lang>.json`; a menu or button that matters gets one in `data/i18n/tr.json` and the core lists. The tests check the placeholders.

**A server function.** Deploy through the Supabase connector: `index.ts` as in the repo, the other files as one line `export * from "https://cdn.jsdelivr.net/gh/lanckrietchess/Json-van-app@<commit>/functions/<name>/<file>.js"`, pinned to a pushed commit. Once the repo is private jsDelivr stops working: run the workflow "Function code" on `main` and import from `https://wllljllajadiwjdsageu.supabase.co/functions/v1/feed/code/<commit>/<path>` within the hour. A changed secret raises every version number by one: that is not a deploy. After a deploy, look at it live (`net.http_get`).

**A release.** One version everywhere: `python3 tools/bump.py 9.133.0 9.134.0` (app.html, owner.js, index.html, manifest, version.json, `tests/run.py`; a module's own `VERSION` stays). One line in the map above when a module is new, the full bullet in `docs/HISTORY.md`, new expectations in `tests/run.py`. Pull request, tests, his yes, squash merge, then look at the live app.

**Look at the live app.** The shell cannot reach the site, Supabase or Stripe. Use the cloud browser with `?test=1&lc94=0` (that device never counts; its rows are removed after 6 hours) or `net.http_get` in SQL. No real payments, no accounts, no codes.

**The address.** lanckrietchess.com since 26 Dec 2026 (Cloudflare Worker `json-van-app`, builds by itself on every push to `main`; www goes to the bare domain). The database makes links with `public._lc_site()`, the functions with the secret `SITE_URL`, the pages with `window.__lcSite`. The Vercel address stays up for links that are out: scripts hold both on purpose.

**Making the repo private.** Everything is ready (LC169); first Cloudflare must serve the site, because Vercel's free plan does not allow selling.

## Tests

- `python tests/run.py <suite> ...` runs browser suites (Playwright, port 8765) and compares their lines with `EXPECT`. `bash tests/one.sh 8801 r9135 r9122` runs them in an own copy on an own port, so two batches can run next to each other. Busy computer: `LC_SLOW=1.7`.
- `tests/all.txt` is the full list for a release: suites, Node tests, Python tests, SQL tests (local PostgreSQL 16). Run what your change touches, and the whole list before a big release. Node tests need `npm install` in `tests/`.
- A change in `lc83.js`: `coach_truth`, `course_text`, `lc158_unit`, `lc162_unit`. In a checkout: every `*_stripe` test, then the route `ops` > `selftest`. In the road: `r9136 r9135 r9134 r9132 r9131 r9126 r9122 r9105`. In the Social Media Manager: `smm988`, `smm.test.mjs`, `r9132`, `r9133`.
- A suite that names one of the modules of `owner.js` starts on a device of Kyenzo (`OWNDEV` in `tests/harness.py`); who gets the file is the work of `r9150` and `lc209_unit`.
- The harness starts with an onboarded state: a real new person needs `lc-hub-v2` with `onboarded: false`, and a stand-in for Supabase that answers `is_admin: false`.
- A suite that misses a line under load is run again alone before it counts as broken.

## Traps we already fell into

- A function that calls pgcrypto with `search_path = public` fails silently for the visitor (13 Dec: no DM session was ever made).
- `Buffer` is not a global in Deno: Stripe's webhook refused every event for weeks (found 7 Dec). Test server code without Node's globals.
- A `MutationObserver` with a debounce never fires on a page that keeps changing: throttle it.
- Google refuses to sign in inside Instagram and TikTok: the button opens the real browser there (LC87).
- The iPhone's Home Screen app has its own storage: somebody who installs there signs in again.
- `unknown_action`: check that the live `arena` knows an action before the app asks it (`tests/arena_actions.test.mjs`).
- A new funnel step, log kind or message kind also needs its place in the table's `check`: without it the row is refused, and once the whole personal link failed on that.
- In PostgreSQL a function may not be called `_<table>`, and a repeat in a pattern stops at 255.
- One DM on Instagram holds 1,000 characters, the bulk update 900 (a test measures the ready messages).
- Two sheets on top of each other, a toast over a sheet, a chat button over the text: open the page at 390 px and look.
- Commits by name, never `git add -A`. Never `tests/node_modules`, `tests/package-lock.json`, `__pycache__`, `dist/`.
