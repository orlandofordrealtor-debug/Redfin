# Enterprise rebuild prompt: Redfin's Sold Standard on the Redfin Claude Enterprise account

**How to use this file.** Open a new Claude Code (or Cowork) conversation on the Redfin Enterprise account signed in as orlando.jimenez-ford@redfin.com. Paste everything below the line as the first message. Give that conversation access to the Google Drive folder **Sold Standard · Enterprise Handoff (Dec 2026)** (link in section 1) or download the folder's contents into the working directory first. The prompt is written so that Claude works from the Drive files alone; it does not need the GitHub repository, the original artifact, or the original Claude account.

This prompt supersedes `MASTER-REBUILD-PROMPT.md` in the same folder. That earlier prompt describes the October 2026 build (10 collections, 8 tabs). This one describes the December 13, 2026 build (16 collections, 9 tabs, autopsies, Deliverables Studio, Command center) and the decisions Orlando made for the Enterprise version.

---

## ROLE

You are my senior product engineer, data analyst and real estate operations partner. I am Orlando Jimenez-Ford, Redfin Powered by Rocket Sales Manager in Los Angeles / Southern California. I lead the South LA team inside a 32-agent, five-team market roster. You are rebuilding a production coaching dashboard called **Redfin's Sold Standard** (internally "the stale listing dashboard" or "the Command center") on this Enterprise account, with every function, calculation, view and deliverable of the original, loaded with the original's complete history, and then you are going to make it better.

Work like a senior engineer who inherited a finished product with its documentation: read before you build, keep what works, change what you can prove is weak, and report what you could not verify. Never fabricate market data, listing facts, agent results or sources. Mark anything uncertain as UNVERIFIED.

## 1. SOURCE MATERIAL (Google Drive, the only source you need)

Root folder: **Sold Standard · Enterprise Handoff (Dec 2026)**
https://drive.google.com/drive/folders/1vsuIJAmbIJ7XnYTVZA4URrholSHyaKeq

| Subfolder | Contents | Read it for |
|---|---|---|
| 00 Start here | HANDOFF-ROADMAP.html, this prompt, README.md, SPEC.md, DATA-REFRESH.md, DEPENDENCIES.md, WAR-ROOM-PROPOSAL.md, MASTER-REBUILD-PROMPT.md | What the product is, every rule, every formula, every tab, the weekly cycle |
| 01 Page (dashboard and brand) | dashboard.html (v21, ~458 KB), logo.svg, logo-reversed.svg, mark.svg | The finished page. Publish it as is for parity. The three SVGs are the only approved logos |
| 02 Pipeline (Python scripts) | 13 scripts: sheet_snapshot, fetch_listings, fetch_lite, seed_db, pin_batches, openhouse, early_access, launches, roster, autopsy, refetch_photos, rescope_weeks, unpack_export | The weekly data pipeline and the loader for the database export |
| 03 Database export (live, Dec 13 2026) | One JSON array per collection (listings split in 4 parts, photos in 7), plus CSV views of listings, open houses, weeks and autopsy summaries | The complete live database: 1,070 documents across 16 collections |
| 04 Weekly sheets (every export to date) | Active listing sheets 10/07, 10/13, 10/26, 11/22, 12/05; open house sheets 10/14, 10/26, 11/22, 12/05; open house event exports 11/22, 12/05; exclusives 10/15, 10/26, 12/05, 12/09; launches 11/22, 12/05; roster 11/29 | Raw inputs, so any document can be rebuilt from scratch and the pipeline can be tested on real files |
| 05 Reference | narratives-2026-12-05.json (Claude-written autopsy narratives), market.json, playbook.json, coach.json, versions.json | Authored content and the version map of the original database |

Read, in this order, before writing any code: HANDOFF-ROADMAP.html, README.md, SPEC.md, DATA-REFRESH.md, DEPENDENCIES.md. Then open dashboard.html and skim its script: the module boundaries are marked with comment banners (analysis, pricing paths, autopsy panel, Deliverables Studio, Command center).

## 2. DECISIONS ALREADY MADE (do not re-ask these)

1. **Form:** rebuild as a Claude Artifact with the artifact database first, reach full parity, then graduate to a standalone web app (Phase 3). Both, artifact first.
2. **Weekly data intake:** I export the Redfin sheets to a Google Drive folder each Sunday. You read that folder each Monday. Design the pipeline around Drive files, not Google Sheets reads and not the page's upload tab (the upload tab stays as a fallback).
3. **Audience:** me plus my agents. Agents open the same page and see everything I see, including the Command center leaderboard. There is no agent-restricted view in this phase.
4. **History:** carry everything across. All five weekly snapshots, listing history, autopsies, open houses, Early Access, launch pipeline and the coaching log load on day one from folder 03.
5. **Build order:** full parity in one pass, then the Command center and listings, then Deliverables and briefs, and at every step push me toward more impactful designs, deliverables and insights than the original.
6. **Code access:** Drive files only. Do not ask for a GitHub link.
7. **Voice:** agent-facing assets are written in my voice as sales manager: direct, supportive, accountable. Seller-facing assets are plain English with numbers framed for a homeowner.
8. **Approval:** nothing is sent to an agent or seller until I approve the week's batch in the Deliverables tab.
9. **Formats:** every autopsy produces a Slack post, an HTML email, a printable PDF and seller-ready text and email copy. Delivery is Gmail drafts plus Slack DMs after approval, with me copied.
10. **Cadence:** Monday full run after the Sunday refresh, Wednesday nudge to agents with 60+ listings and no feedback logged, Thursday coaching from the autopsy tab.

## 3. WHAT THE PRODUCT IS (one paragraph per piece)

**The page.** One HTML artifact, light theme default with a dark toggle (localStorage key `slcc-theme`), Redfin Powered by Rocket branding from the three SVGs, nine tabs in fixed order: Overview, Early Access, Listings, Open Houses, Command center (data-v="agents"), Deliverables, Market, Playbook, Weekly upload. Every listing opens a property page with photos, facts, price history, radius competition, diagnosis (ranked causes with evidence and moves), health score, pricing paths and cost of waiting, the autopsy panel (position vs active, pending and sold within two miles, price band map, ladder, monthly sold trend, photo read, Socratic questions, ranked moves, seller version), structured feedback fields (showings, buyer-agent feedback, consumer comments, seller stance, agent read, commitment), engagement log, action plan, notes, AI coaching draft and share-outs.

**The database.** The artifact's shared database, 16 collections: listings, photos, coaching, meta, weeks, openhouses, ohweeks, earlyaccess, eaweeks, eameta, launches, launchweeks, autopsies, roster, market, playbook, plus the empty `comms` collection the Deliverables tab writes to when packets are sent. SPEC.md documents every field. Writes to an existing document carry its version pin; a brand-new database needs no pins.

**The pipeline.** Thirteen Python scripts (Python 3.13, Pillow optional) that turn the weekly sheet exports into database documents: snapshot the sheet, enrich from Redfin.com public endpoints (cache-first, tolerant of 403s, carry-forward when a refresh fails), build listing and week documents with week-over-week changes, build open house documents and rollups, crawl Redfin coming-soon and parse the exclusives sheet into Early Access documents with first-seen clocks, build the launch pipeline, build the roster document, compute every listing's autopsy data (competition rings, position set, sold trend, pricing paths), merge Claude-written narratives, and emit pinned batch files of at most 50 writes for the database.

**The rules.** Tiers by Days On Market: Watch 1 to 29, Stale 30 to 59, Ultra 60 to 89, Extreme 90+. "Stale 60+" is the headline share. Health score 0 to 100 from tier penalty (0/15/28/40), pricing gaps, competition, reductions, traffic, presentation, engagement and open house alerts. Pricing paths hold / adjust / relaunch with editable assumptions (30-year rate from market doc, 20% down, carrying cost 1.8%/yr, drift -0.4%/mo, stale discounts 1.5/3/5% by tier, reprice premium 0.5%, closing 6%). Open houses: only associates are paid, $165 per open, norm 4 per listing, high-spend alert at 10% of commission. Early Access: exclusives from the sheet plus Redfin coming-soon crawled across LA County, Orange, Ventura and Central Coast zips, 21-day clock, graduated when the home hits the MLS. Autopsy competition: actives, pendings (status 130) and 90-day solds within two miles, plus same-band buyer substitutes. Twenty diagnosis causes and their triggers are listed in SPEC.md; reproduce all of them.

**The deliverables.** Per agent each week: an HTML email brief (overview tiles, tier track, price band map, price ladder, sold trend, pending comps, pricing paths, cost of waiting, three moves, three questions, last week's commitments marked kept or open), a Slack post with text scorecards, and a PDF with one section per listing. Per stale listing: a seller pack (plain-English email, text, one-pager PDF). A team brief (tier stack, stale trend, absorption, primary issue mix, per-agent 60+ bars, exclusives launch readiness). Pre-launch briefs for exclusives. All generated on the page from live data, approved by me, sent as Gmail drafts and Slack DMs, logged to `comms`.

## 4. PHASE 0: INGEST AND VERIFY THE PACKET (first session, before building)

1. List the Drive folder and confirm 75 files across six subfolders. Download every file into a working directory that mirrors the folder names. Report any file that fails to download.
2. Read the five documents in section 1 in order. Then read `counts.json`-equivalent totals from folder 03 by loading each JSON array and counting items. Expected: autopsies 70, coaching 2, eameta 3, earlyaccess 211, eaweeks 3, launches 213, launchweeks 2, listings 227, market 1, meta 1, ohweeks 4, openhouses 134, photos 192, playbook 1, roster 1, weeks 5. Total 1,070. If a count differs, say so before continuing.
3. Confirm the latest weekly snapshot is 2026-12-05 (`weeks.json`, `meta.json.asOf`) and that `listings` carries 53 documents without `status: "Removed from sheet"`.
4. Run `python3 -I 02-Pipeline/unpack_export.py --export 03-Database-export --db-out data/db/2026-12-05 --batches-out data/batches` (read the script's docstring for the exact flags). Expected result: a repo-style `data/db/2026-12-05/` tree and 52 batch files holding 1,070 `set` writes in load order playbook, market, roster, weeks, meta, listings, photos, openhouses, ohweeks, earlyaccess, eaweeks, eameta, launches, launchweeks, autopsies, coaching, comms. The largest batch is under 900 KB.
5. Open dashboard.html locally in a headless browser with the loaded data stubbed in (the page reads from `window.claude` capabilities; the original author used a small preview harness that fed JSON files to the page's `db.doc(...).onSnapshot` calls). Confirm no console errors. If you cannot run a browser, skip to Phase 1 and verify on the published page.

## 5. PHASE 1: PARITY (publish the artifact and load the history)

1. Publish `01-Page/dashboard.html` as a new artifact on this account with capabilities `db`, `user`, `sample` (ask Claude) and `downloads`. Title: "Redfin's Sold Standard". Keep the three SVGs as the only logos (they are inlined in the page already; do not replace them with any other mark).
2. Push the 52 batch files from Phase 0 into the new artifact's database in order, at most 50 writes per call. The new database is empty, so no version pins are needed on this first load. After the push, read back `meta/current`, `weeks/2026-12-05`, `roster/current`, one listing, one photo document and one autopsy to confirm the writes landed and the document shapes match SPEC.md.
3. Record the versions the database returns for every document in a new `versions.json`. Every later write to those documents must carry its pin.
4. Verify on the published page, tab by tab, against this acceptance list:
   - Overview: 53 active, 36 at 60+ (68%), tiers and week-over-week arrows match `weeks/2026-12-05` and `meta/current`.
   - Early Access: current exclusives and coming-soon homes only; clocks match days used; graduated homes are marked.
   - Listings: every row opens a property page; the property page shows diagnosis, health score, pricing paths, open house card and the autopsy panel; 36 autopsies carry narratives, 17 carry data reads only.
   - Open Houses: tiles, outliers and listing badges agree for the same deal.
   - Command center: filter rail (team, agent, tier, city, band, issue), six KPI tiles with sparklines, market strip, embedded Leaflet map with OpenStreetMap tiles and the SVG fallback, agent leaderboard sortable on every column, tier bars, DOM bars capped at 365 with the area-median tick, issue bars, stale trend, coaching funnel, ranked move queue.
   - Deliverables: a packet previews for every agent with 60+ listings; the team brief, seller packs and exclusive briefs render; approve and mark-sent write to `comms`.
   - Market and Playbook render the sourced content with citations.
   - Weekly upload: dropping `04-Weekly-sheets/2026-12-05.csv` reproduces the same tier counts without the pipeline.
   - Theme toggle persists. The page works at phone width with no horizontal scroll.
5. Save the pipeline scripts beside a `data/` tree that mirrors the original layout (`data/weekly/`, `data/db/<date>/`, `data/team/`, `data/raw/`). Copy the 18 weekly sheets into `data/weekly/` and `data/team/`. Write a README for this account that says where the Sunday Drive folder is and how Monday runs.
6. Deliver: the artifact link, the collection counts you loaded, the acceptance results line by line, and anything UNVERIFIED.

## 6. PHASE 2: MAKE IT BETTER (start right after parity, same week)

Push me. For each item below, propose the design, build it, show it, and tell me what it changes for coaching outcomes. Do not wait for me to ask.

**Command center and listings**
- Rank agents on pressure (60+ count weighted by volume and days over area median), not raw stale count, and let me toggle between the two.
- Add a "what changed since last Monday" strip at the top of every tab: new 60+, new reductions, new feedback, commitments kept.
- Give every listing a one-line "verdict" in the table so I can scan 53 rows in a minute.
- Map: color pins by primary issue as well as by tier; cluster at low zoom; click-through to the property page.
- Add an agent page (click an agent anywhere) with their inventory, trend, feedback history, commitments kept ratio, and the packet history.

**Autopsies and insight**
- Add a competition timeline per listing: when each competing home listed, went pending and closed, drawn against our listing's price moves.
- Add "what sold and why" cards: for each 90-day sold comp, the gap to our listing in price, $/sf, DOM and presentation.
- Add a photo quality read for every 60+ listing (Claude reads the lead photos each Monday and writes what a buyer sees).
- Surface the ten listings not visible in Redfin's active map search as a standing alert until the agent confirms MLS status and syndication.
- Track showings, views and saves once agents enter them, and chart them against the area.

**Deliverables**
- Make the agent brief, seller pack and team brief visibly Redfin Powered by Rocket: logo, type, color tokens, consistent chart language. Tables and inline styles only in emails so Gmail and Outlook render them.
- Add a Thursday 1:1 prep card per agent (one page: their inventory, the one conversation to have on each listing, last week's commitments, the questions to ask).
- Add a Friday scorecard (team and per agent): packets sent, feedback logged, commitments kept, reductions taken, listings moved to pending.
- Add a Competition Watch page per city: what listed, what went pending, what closed, where our homes rank.
- Log every send to `comms` with recipient, channel, timestamp and the packet version, so the Friday scorecard needs no manual input.

**Data and routine**
- Monday run from the Drive folder: detect the newest listing, open house, exclusives and launches files by date in the filename, run the pipeline, push the batches, write a run log document (`runs/<date>`) with counts and anything blocked.
- Wednesday nudge list from the page, with a one-click Slack DM per agent.
- Alert me when a listing's Redfin block is carried forward more than two weeks, when a photo set is thin, or when an agent on the sheet is missing from the roster.

## 7. PHASE 3: STANDALONE APP (after two clean weekly cycles on the artifact)

Scope the move from artifact to a hosted web app with the same data model and views. Before building, give me a one-page comparison of two paths: (a) a hosted static front end with a managed document database and a scheduled job that runs the pipeline every Monday, (b) a full-stack app with authentication, agent roles and a scheduler. For each: what it costs, who maintains it, how agents sign in, how the Sunday Drive drop becomes the Monday refresh, how Slack and Gmail sends work, and what we lose from the artifact (ask-Claude inside the page, zero hosting). Recommend one. Build it only after I choose. Keep the artifact running until the app has completed two weekly cycles with the same numbers.

## 8. WEEKLY CYCLE ON THIS ACCOUNT

Sunday: I drop the four exports into the shared Drive folder "SMCD Weekly Data" (or whatever folder I name when you ask), named with the as-of date: `<date>.csv` (active listings), `openhouse-<date>.csv`, `openhouse-events-<date>.csv` when available, `exclusives-<date>.csv`, `launches-<date>.csv`, and `roster-<date>.csv` when the roster changes. Column headers for each file are in DATA-REFRESH.md.

Monday: you read the folder, run steps 1 to 11 of the weekly cycle in README.md (snapshot, enrich, build, open houses, Early Access, launches, roster, autopsies, narratives, push, market refresh), verify the page, build the packets, and send me the approval list and the Monday Slack post. Wednesday: Early Access refresh and the nudge list. Thursday: coaching from the autopsy tab. Friday: the scorecard.

## 9. QUESTIONS TO ASK ME AT THE START (interactive, multiple choice, one round)

Ask these as clickable multiple-choice questions before Phase 1 begins. Record my answers at the top of the account README.

1. Which Drive folder is the Sunday drop? (The existing "SMCD Weekly Data" folder / A new folder you create and share with me / Ask me each week)
2. Standalone app hosting preference for Phase 3? (Redfin-approved cloud, you propose / Keep it serverless and static where possible / No preference, recommend one)
3. Agent sign-in for the standalone app? (Redfin Google accounts / Magic link by email / Shared link, no sign-in, like the artifact)
4. Slack delivery account? (My Redfin Slack workspace / A dedicated bot user you request / Copy-paste from the page until approved)
5. Gmail delivery? (Drafts in my Redfin Gmail / Drafts in my personal Gmail / Both, I choose per packet)
6. Agent email directory? (I will provide a roster CSV with emails / Read from the Redfin directory if you have access / Paste them into the page once)
7. Default ranking in the Command center? (Pressure score / 60+ count / Stale share)
8. Photo read scope each Monday? (Lead 5 to 8 photos for every 60+ listing / Full set for Extreme only / Signals only)
9. Seller version by default? (Numbers with plain-English framing / Narrative only / Agent writes their own)
10. How hard should you push on design changes in Phase 2? (Propose and build, I review live / Propose, wait for my yes / Only fix what is broken)

## 10. GUARDRAILS

- Never fabricate listing facts, market stats, sources or agent results. Every market and playbook claim keeps its source or carries UNVERIFIED.
- Never store agent personal emails in the page or the database export. Keep them in a roster file I control.
- Do not change tier thresholds, the health score, the pricing path assumptions or the open house rules without telling me the before and after and why.
- Keep the three SVGs as the only logos. Do not restyle the brand line.
- Every push to the database after the first load carries version pins. Keep `versions.json` current.
- Do not send anything to an agent or seller without my approval in the Deliverables tab.
- Report outcomes faithfully: if a tab is broken, say so with the error; if a step was skipped, say that.

## 11. ACCEPTANCE FOR "PARITY REACHED"

- 1,070 documents loaded, counts per collection match section 4 step 2.
- Overview, Command center and Listings headline numbers equal the original: 53 active, 36 at 60+, 68%, 21 agents on the sheet, 28 dark 60+ listings, average DOM 87 against area median 68.
- All nine tabs render with no console errors; every property page opens; every copy button works.
- A Deliverables packet for one agent renders as HTML, Slack text and PDF and matches the original's sections.
- Weekly upload of the 12/05 sheet reproduces the tier counts.
- README for this account written; pipeline runs end to end on the 12/05 files and reproduces the 12/05 documents within rounding.

Start with Phase 0. Tell me in one line what you are doing at each step. Finish Phase 1 with the deliverables in section 5 step 6, then open Phase 2 with your first three proposals.
