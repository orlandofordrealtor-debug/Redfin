# REA: Notice (notice.do)

**Date:** 2026-12-21 · **Tier:** T3 Parallel Build · **Source:** https://notice.do/ (pages read: home, pricing, connect, about, demo) · **Requested by:** Orlando · **Intent:** "Reverse engineer this product and create something deployable for me given all you know about my workflow."

**Your deployable product:** Work Ledger, https://claude.ai/artifact/P6p9hSGYYFcRKt524u3dS8. Private to you until you share it. Seeded with your five recurring cycles, the Scoreboard Studio parallel run, and five decisions in Review.

## 1. Executive summary

Notice is a work tracker built for the moment when AI tools do real work for a team. Its one idea: every task is a **work item** with a brief, a "done when" test, and plan steps; the people or AI agents doing the steps post **updates, findings, questions, and outputs**; and **"reported" is not "verified."** The owner verifies each step, and an item is done only when every step is verified. Questions the AI cannot answer land in a **Review queue** the owner clears by tapping a choice. Home shows what needs attention first, then what to keep working. It is pre-launch (Team billing "opens soon," signups closed), has no templates, no exports, and no Slack or Google integrations.

For you, that mechanic is the missing layer between this thread and your week. You already have five Claude-run cycles (customer assignment, Rocket referrals, recapture, market kit, AICR). What you do not have is one place that shows what Claude reported, what you verified, what is stuck, and which decisions only you can make. **Recommendation:** run Work Ledger for two weeks as the record of work between you and this thread. Decide on three signals: whether you clear Review in under five minutes a day, whether every weekly cycle closes with verified steps, and whether anything you asked Claude for got lost. If those hold, open it to the team as Contributors.

## 2. Mechanism map

**Objects.** Work item (brief, done-when, constraints, plan steps, due, owner, space) → steps assigned to a person or an AI tool → each step reports back through the Work API or MCP with updates (finding, question, handoff), outputs (file, Library doc, HTTPS link), and status (working, waiting, stopped, done) → owner verifies steps → item done when all verified.

**Flows.**
1. Brief in: the owner writes the item or the Notice agent drafts it from chat.
2. Dispatch: steps go to people or to AI tools (Claude Code, Cursor, custom agents) over MCP / Work API.
3. Report back: the doer posts updates and outputs. Status moves to "reported."
4. Verify: the owner checks the done-when test and marks each step verified.
5. Review queue: any question from a doer becomes a decision card. Tap a choice or type an answer. "Don't ask again" turns the answer into a standing rule.
6. Home: "Needs attention" (stopped, waiting on you, overdue, pending decisions) above "Continue working" (by due date).
7. Surrounding features: Spaces (grouping), Library (docs), Schedule, Automations, Agents (permissions for AI tools), agent chat with Undo.

**Decision rules.** Reported ≠ verified. Item is done only when all steps are verified. Questions block the asker, not the owner, until answered. Stopped is a first-class state with a reason.

**Incentives.** Pricing is per person ($10/person/month yearly, $12 monthly, up to 50 people; Free tier is one person and 10 agent messages a week). AI tools are not seats, so the model rewards teams that hand more work to AI under human verification.

**Failure modes.** Review queue overflow if AI asks too much (the "Don't ask again" rule is the pressure valve). Verification theatre if done-when tests are vague. Nothing exports, so the ledger is a silo. No integrations yet, so every update is manual unless the AI tool is wired over MCP.

## 3. Steal / Adapt / Avoid

| Element | Verdict | Why | Change needed (if Adapt) |
|---|---|---|---|
| Reported vs verified, item done only when all steps verified | **Steal** | This is the accountability mechanic a manager needs when agents and AI both do work | None. Built in as is |
| Brief + done-when + constraints on every item | **Steal** | A done-when test is what makes verification real instead of a glance | Added compliance constraints as a field |
| Review queue of decisions with options and "Don't ask again" | **Steal** | Turns your judgment into a five-minute daily pass; standing rules reduce repeat questions | Rules save onto the item and ride along in the "Copy brief for Claude" packet |
| Home = Needs attention, then Continue working | **Steal** | Same exceptions-first principle as Scoreboard Studio | Severity stripe by reason (stopped, overdue, waiting on you, unverified) |
| AI tools post updates over MCP / Work API | **Adapt** | You have no engineering team to wire agents. The equivalent here is this Claude thread writing to the ledger's shared store directly | "Copy brief for Claude" produces the prompt packet; Claude writes findings, questions, and outputs back through the store |
| Spaces | **Adapt** | Generic grouping | Fixed to your seven business functions from the OS map |
| Outputs as files and Library docs | **Adapt** | Your outputs already live as artifacts, Google Docs, Sheets, Slack canvases | Outputs are https links only |
| Schedule and Automations | **Adapt** | Your work is cyclical (weekly, monthly) | Recurring items: closing a cycle resets steps and advances the due date |
| Per-seat pricing and a closed signup | **Avoid** | Not relevant; the ledger runs on your artifact store at no cost | |
| Agent chat with Undo inside the tool | **Avoid** | Duplicates this thread. One conversation surface is enough | |
| Library as a second document store | **Avoid** | Google Drive already does this | |

## 4. Redfin | Rocket adaptation

**Manager view.** Monday morning: open Home, clear Review, verify what Claude reported over the weekend, start the Monday customer assignment cycle. Friday: copy the week summary into your Slack or your leadership update.

**Buy-side.** Items like cancelled-tour recapture and AICR review carry the compliance constraints in the brief so every Claude handoff starts with TCPA and consent rules in front of it.

**Sell-side.** Listing launch and pricing items can be added per listing with "done when" tests (photos approved, disclosure packet complete, "not an appraisal" language on the CMA).

**Rocket attach.** The referral cycle carries RESPA constraints in the item itself. Any Claude output that drafts agent or client messages is posted as a link, and a human sends.

**Team.** If you open it to agents as Contributors, each agent can own items (a listing launch, a follow-up sprint) and report steps you verify. That is the Notice loop applied to a sales team instead of a software team.

## 5. Parallel-run plan

| Item | Plan |
|---|---|
| Who runs the sandbox version | Orlando, with this Claude thread as the "AI tool" posting into it |
| Cadence and duration | Two weeks: 2026-12-21 through 2027-01-04. Daily five-minute Review pass. Weekly cycles closed in the ledger |
| Sample | The five seeded cycles plus anything new you hand to Claude |
| Metrics that decide | (1) Review cleared in under 5 minutes a day on 8 of 10 working days. (2) Every weekly cycle closes with all steps verified. (3) Zero "I asked Claude for X and lost track" moments |
| Review date | Monday 2027-01-05 |
| Kill criteria | Review queue goes stale three days running, or the ledger duplicates something Slack already does for you without adding verification |

## 6. Deliverables

**Work Ledger** (manager; optional team): https://claude.ai/artifact/P6p9hSGYYFcRKt524u3dS8. Page source: `work-ledger.html` in this folder. Shared store with two collections, `items` and `decisions`; this thread can read and write them.

**How to hand work to Claude from the ledger.** Open an item, press "Copy brief for Claude," paste it into this thread. The packet carries the brief, done-when, constraints, standing rules, step list, recent activity, and the report-back format. When Claude finishes, say "post it to the ledger" and the findings, questions, and output links are written to the item. Claude marks steps **reported**, never verified.

**How to ask this thread to update the ledger directly.** Any of these work as a message here:
- "Ledger: mark step 2 of Monday customer assignment reported, output <link>."
- "Ledger: new item <title>, due Friday, steps: …"
- "Ledger: what needs my attention?" (Claude reads the store and answers.)

**Week summary for Slack** (team or leadership): the "Copy week summary for Slack" button on Home. Closed, moving, stuck, open decisions. Paste and edit before posting.

**Seeded items:** Monday customer assignment (weekly), Rocket referral cycle (weekly), Cancelled-tour recapture (weekly), Monthly market kit (monthly), AICR routing review, Scoreboard Studio parallel run (waiting on your four decisions), Work Ledger rollout (one step reported by Claude, for you to verify).

## 7. Compliance flags

- **Customer PII.** The ledger is private to you today. Items and activity can carry customer names when you or Claude post them. If you share the ledger with the team as Contributors, customer names in it leave Redfin-controlled systems into your Claude artifact store. Decision recorded in Review ("Who should be able to post in the Work Ledger?"). This is the one PII flag for this drop.
- **TCPA / RESPA / Fair Housing.** Constraints are written into each seeded item and the "Copy brief for Claude" packet repeats the compliance floor. Claude posts drafts as links; humans send.
- **Verification is the control.** Nothing Claude reports is treated as done until you verify it. Keep that discipline or the ledger becomes a log instead of a control.
- **Company policy.** No internal Redfin system is connected. Data comes in only as exports and screenshots, as before.

## 8. Open questions

1. Cadence of the Rocket referral cycle. Seeded as weekly; change it on the item if it runs on a different rhythm.
2. Who else should post: you only, you plus this thread, or the whole team as Contributors. In Review.
3. Should the week summary post to Slack automatically on Fridays? Possible through the Slack connector from this thread once you tell me the channel.
4. Should each agent get their own space (per-agent coaching items) or stay inside the seven function spaces?
5. The four Scoreboard Studio decisions are now in Review. Answering them there unblocks that item.

## 9. Sources

- https://notice.do/ home, /pricing, /connect, /about, /demo. Read in full on 2026-12-21 via fetch. Marketing copy only; no app access, no API docs read beyond what the Connect page states (MCP and Work API, updates as finding / question / handoff, outputs as file / Library doc / HTTPS link).
- Pricing as read on 2026-12-21: Free $0 for one person with 10 agent messages a week; Team $10 per person per month billed yearly or $12 monthly, up to 50 people, billing "opens soon," signups closed. Verify before quoting.
- Build: `work-ledger.html` (this folder). Artifact runtime contract 0.2.111 with the `db` capability. No code from Notice was read or reused; the layout, copy, and data model are original.
