# REA: Supermetrics Studio

**Date:** 2026-12-20 · **Tier:** T3 Parallel Build · **Source:** https://supermetrics.com/products/supermetrics-studio (tracking parameters stripped) · **Requested by:** Orlando · **Intent:** "Can you rebuild this product?"

## 1. Executive summary

Supermetrics Studio is a dashboard layer for marketing teams. You describe a board in plain language, it wires the board to live ad-platform data, you refine it by chatting with an in-editor assistant, share it under permissions, and in some cases push changes (budgets) back to the platforms. The product's real value is not the charts. It is three things: **problems surface first**, **everyone looks at the same live numbers instead of pasted screenshots**, and **the board leads straight to an action**.

For a 30-agent Redfin team the same three ideas apply to Team Dashboard, Tableau, and referral exports. The sandbox version built here, **Scoreboard Studio**, takes a CSV export, maps its columns, shows what needs attention first against targets you set, renders six boards, answers rule-based plain-language filters, and copies out a Slack digest and 1:1 notes as drafts. It is original work with its own name, layout, and copy. It does not connect to live data, does not use a model for the ask bar, and does not share with permissions. The recommendation: run it for two weekly cycles on your real export, then decide whether a Google Sheet becomes the live data layer behind it.

## 2. Mechanism map

| Stage | What Supermetrics Studio does (from its public page) | What matters |
|---|---|---|
| **Build** | Prompt box. You describe what to show and from which sources; the board is generated and bound to live Supermetrics connections. | Natural language is the entry point, not a widget palette. Six starter prompts stand in for templates, each ending in "flag what needs attention." |
| **Iterate** | Edit mode opens a chat panel. Ask for filters, controls, design or copy changes. | Refinement is conversational, so non-analysts can keep going without a BI tool. |
| **Action** | Live data plus AI summaries and embedded chatbots. Campaign Management lets viewers edit budgets inside the board and save back to the ad platform. | The board is a control surface, not a report. |
| **Share** | Live links with permissions by person; invite collaborators by email. Positioned against static HTML files passed around Slack. | One source of numbers for the whole team. |

Pain points the product names: CSV exports and pivot tables, static AI-generated HTML files in Slack, stale snapshots, and hallucinated numbers. Its answer to all four is live connections.

**Not described anywhere on the page:** pricing or tiers, the full connector list, data blending or calculated fields, scheduled delivery, alerts, PDF or slide export, versioning, how flags are computed (threshold rules versus statistical detection), which platforms support write-back, or what "governed" means in practice.

## 3. Steal / Adapt / Avoid

| Element | Verdict | Why | Change for us |
|---|---|---|---|
| Problems first: every board opens with what is below target | **Steal** | A manager scans for exceptions, not averages | Built. "Needs attention first" panel with severity and a coaching focus per flag |
| Starter prompts as templates, each ending in "flag what needs attention" | **Steal** | Faster than a blank canvas, and it teaches the pattern | Built as six boards with fixed questions |
| One live source instead of pasted screenshots | **Adapt** | We cannot connect to Redfin systems; we can standardize one export | Column mapping with header aliases so any Team Dashboard or Tableau export loads the same way. Next step: a Google Sheet as the live layer |
| Conversational editing | **Adapt** | A model is overkill for ten filter patterns, and a rules engine never invents numbers | Built as a rules-based ask bar that shows exactly how it interpreted you |
| Board leads to action (write-back) | **Adapt** | Our "action" is a coaching conversation, not a budget edit | Built as copyable Slack digest and per-agent 1:1 notes, labeled drafts. Humans send |
| Permissions and sharing | **Adapt** | Artifacts are private links; no per-viewer permissions | Share the link with leadership only. Individual numbers stay in 1:1s |
| AI summaries embedded for stakeholders | **Avoid for now** | Narrative generated from a 12-row CSV adds little and can mislead | Revisit when the data layer is live and history exists |
| "Trusted, no hallucinations" positioning without method | **Avoid** | Marketing claim, not a mechanism | Our page states its data source and labels sample data on every view |

## 4. Redfin | Rocket adaptation

**Manager view.** This is the function the 15-repo teardown found nobody had built. Scoreboard Studio is a first version of the weekly coaching surface: team tiles, exceptions, per-agent table, and a 1:1 card with wins, the one gap, numbers versus team median, a role-play prompt, and a commitment line.

**Buy-side.** Tour funnel and speed-to-lead boards show where contacts fall out: response time, tour completion, tour to offer, offer to escrow. Flags map to specific coaching focuses (notification setup and first-touch template, claim habits, consult quality, offer positioning).

**Sell-side.** Listings board: appointments to listings taken, with the cost-of-overpricing role-play when conversion lags.

**Rocket attach.** Attach board: referrals divided by customers in escrow, volume shown beside the rate so a 100% on one escrow is not read as a trend. Every attach script line in the page keeps the RESPA posture: option not condition, no rates from agents.

## 5. Parallel-run plan

| Item | Plan |
|---|---|
| Who runs the sandbox version | Orlando, Monday mornings, alongside the usual Team Dashboard review |
| Cadence and duration | Weekly export → load → copy Slack digest → use 1:1 notes for three to five 1:1s. Two cycles, then review |
| Sample | Full team export, all agents |
| Metrics that decide | (1) Minutes from export to posted digest and prepared 1:1s, versus the current routine. (2) Number of flagged agents who move above target within two weeks. (3) Whether the "one gap" in the 1:1 notes matched what Orlando would have chosen |
| Review date | Two Mondays from first run |
| Kill criteria | Column mapping fails on the real export and cannot be fixed with aliases, or the flags do not match Orlando's judgment on more than a third of agents |

## 6. Deliverables

**Scoreboard Studio (published artifact):** https://claude.ai/artifact/TJDPQgy5oNuyNX2LhAnfsS
Source: `scoreboard-studio.html` in this folder.

**What to export for it.** One row per agent with any of these columns (headers are matched loosely, and you can fix the mapping in the rail): agent, contacts assigned, average response minutes, tours requested, tours completed, offers written, in escrow, closings, listing appointments, listings taken, Rocket referrals. Missing columns simply switch off the metrics that need them.

**Boards:** Team scorecard · Tour funnel · Rocket attach · Speed to lead · Listings · 1:1 prep.

**Ask bar patterns:** `top 3 by tour to offer` · `bottom 5 by response` · `show <agent>` · `flag attach below 35` · `board rocket attach` · `clear`. Rules, not a model; the page says how it read you.

**Targets (defaults, editable, saved in your browser):**

| Metric | Default |
|---|---|
| Response time | at or under 15 min |
| Tour completion | at or above 70% |
| Tour to offer | at or above 20% |
| Rocket attach | at or above 40% |
| Listing conversion | at or above 50% |

**Slack digest (shape of what "Copy Slack digest" produces; numbers come from your export):**

```
📊 Team scoreboard · Dec 20

Where we stand
• Closings 27 · In escrow 34 · Tours completed 271
• Tour completion 74% (target 70%) · Tour→offer 22% (target 20%)
• Rocket attach 41% (target 40%) · Median response 14 min (target 15 min)

🏆 Leading the way
• Tour completion: Aaliyah at 85%
• Tour to offer: Sofia at 32%
• Rocket attach: Lena at 67%

🎯 This week's focus
• 22 metrics below target across the team, 7 well below. The biggest lever is response time.
• Standard: every tour request gets a human reply within 15 min. Every buyer in escrow hears the Rocket option once, as an option.

Individual numbers go to 1:1s, not the channel.
```

**1:1 notes** follow the pattern: Wins · The one gap (metric, target, team, coaching focus) · Numbers vs team · 5-minute role-play · Commitment line. Click any agent row or open the 1:1 prep board.

## 7. Compliance flags

- **Data.** The artifact is a private link. Loading a real export puts agent names and performance numbers in your browser only; nothing is uploaded anywhere by the page. Sharing the link shares the page, not your data, because data lives in the viewer's browser. Customer PII is not part of this export; keep it that way.
- **Coaching language.** Flags are coaching prompts, not performance-management records. Keep individual numbers in 1:1s, as the digest footer says.
- **Rocket.** Attach scripts in the page present Rocket as an option and never let an agent quote rates or terms. Verify the exact affiliated-business disclosure language with Redfin compliance before agents use any script.
- **Fair Housing.** No customer, neighborhood, or demographic data is in scope. Keep it out if the export grows.
- **Licensing.** Scoreboard Studio is original. It borrows ideas (problems first, prompts as templates, board to action) and none of Supermetrics' code, design, or copy. Chart.js is MIT.

## 8. Open questions

- Which export is the weekly source: Team Dashboard CSV, a Tableau download, or a Google Sheet you already maintain? The column aliases were written from the 15-repo field dictionary and your known workflows, not from a real file. One real export will tune them in minutes.
- Do you want attach rate measured against escrows (as built) or against closings or total customers?
- Should the next version read from a Google Sheet so the board is live for anyone with the link? That is the step that turns this from a weekly tool into a shared source of numbers.
- Are the five default targets right for Q1, and should they vary by agent tenure?

## 9. Sources

- https://supermetrics.com/products/supermetrics-studio, read in full on 2026-12-20 (marketing page; no product access).
- https://supermetrics.com/supermetrics-ai-claude-integration, read in full on 2026-12-20.
- Pricing page not linked from the product page and not fetched.
- Internal: `research/real-estate-ai-teardown/README.md` (manager-view gap, roadmap items 10 and 12), `rea/OS.md` rows 13 and 15.
