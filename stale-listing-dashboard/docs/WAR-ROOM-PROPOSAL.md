# Proposal: the Listing War Room and the Deliverables Studio

Prepared for Orlando Jimenez-Ford, December 9, 2026. Builds on Redfin's Sold Standard as it stands after the December 5 refresh.

## 1. What changed this week and why it matters for the design

- The listings report is now scoped to the South LA team (53 listings, 21 agents) instead of the market (180 listings, 71 agents). The dashboard is now a team instrument, which is exactly what a war room needs.
- The team's stale share (60+ days) is 59.3% on November 22 and 67.9% on December 5, against 32.8% in early October on the same team scope. Twenty-six of fifty-three listings are Extreme (90+ days) on December 5. Inventory is aging faster than it is moving.
- Three new data feeds arrived: event-level open houses (hosts, dates, sign-ins, cost per event), the launch-stage report (exclusive, Early Access, coming soon, public launch per deal), and the agent roster with emails. Together they allow per-agent, per-listing, per-week communications to be generated and tracked.
- Redfin's listing-detail endpoints are still blocked, but the map search still serves facts, remarks, photo counts and radius comps, so pricing and competition analysis is back for most listings.

## 2. The war room in one sentence

Every Monday the dashboard decides, for every listing and every agent, what has to happen this week, writes the communication that makes it happen, sends it through the channel the agent actually reads, and tracks whether it happened, so Thursday's coaching conversation starts from evidence instead of memory.

## 3. Operating rhythm

| Day | Who | What | Output |
|---|---|---|---|
| Sunday | Orlando | Drops the four exports in the SMCD Weekly Data folder and sends the links | Pipeline runs, dashboard refreshes |
| Monday 8 am | Dashboard (Studio) | Generates the team brief, 21 agent briefs, and one seller-ready note per stale listing | Slack team post, Slack DM or email per agent, listing notes queued |
| Monday to Wednesday | Agents | Work the plan: seller call, price recommendation, media fix, open house booking | Actions logged on the listing page (plan, engagement, notes) |
| Wednesday | Dashboard | Early Access and coming-soon refresh, mid-week nudge to agents with no logged action | Nudge DMs |
| Thursday | Orlando + agent | Stale listings hour and 1:1s from the agent brief | Decisions recorded, next-week commitments |
| Friday | Dashboard | Scorecard: commitments kept, price moves made, listings moved | Friday wins post |

## 4. The Deliverables Studio: what it produces

Each deliverable is generated from live dashboard data, editable before sending, and logged when sent.

### Team level (one per week)
1. **Monday Market and Inventory Brief** (Slack post plus HTML page). Team stale share and trend, tier moves, price drops, open house spend read, Early Access and launch-pipeline read, rate and market context, and the three team priorities for the week.
2. **Friday Scorecard** (Slack). Commitments kept versus made, price adjustments executed, listings that went pending or closed, open house results, Early Access matches logged, shout-outs.
3. **Competition Watch** (HTML). For each price band and city cluster where the team has stale inventory: how many fresher and cheaper competitors came on this week, median $/sf of actives and solds, what that implies for pricing.

### Agent level (one per agent per week, 21 to 32 agents)
4. **Agent Brief** (email plus Slack DM, HTML body). Their listings by tier with health score, the one move per listing the diagnosis engine recommends, their open house posture (opens versus norm, spend as % of commission, who hosted), their launch-pipeline adoption, their commitments from last week and whether they were kept, and a two-line coaching note in Orlando's voice. One click opens the listing page for each item.
5. **Seller Conversation Pack** per stale listing (copy-ready). The pricing path with numbers (hold, adjust, relaunch), the cost of waiting, competition facts, the seller script from the playbook tuned to the primary driver (price, presentation, perception), and the follow-up text and email. Built from the existing property page analysis; the Studio packages it for the agent to send.
6. **Early Access Buyer Match prompts** per pre-market listing (already built). Extend with the team's own pre-market launches from the launch report.

### Manager level
7. **1:1 Prep Card** per agent (HTML, printable). Everything in the Agent Brief plus trend over four weeks, plan compliance, response to last week's nudges, and three questions to ask.
8. **Weekly Decision Log**. Price changes recommended versus executed, relaunch decisions, withdrawals, extensions, with dates and owners.

## 5. How communications go out

- **Slack**: team posts to the team channel, agent briefs as DMs. The Slack connector is available in this workspace; the Studio renders the message, Orlando approves a batch, and Claude posts. A `sent` log is written to the dashboard database so the page shows what each agent received and when.
- **Email**: the roster now carries each agent's redfin.com address. Gmail drafts are created per agent for review, or sent directly once the format is trusted.
- **HTML pages**: the team brief, competition watch and 1:1 prep cards publish as artifact pages (private by default, link shared in the Slack post) so they render well on a phone.
- **Tracking**: every deliverable writes a document to a new `comms/<week>/<agent>` collection with what was sent, where, when, and the listing ids it covered. Agent responses (plan logged, price moved, open house booked) are read back from the listing documents, so the Friday scorecard needs no manual input.

## 6. Coaching logic the Studio applies

- One move per listing, not a list. The diagnosis engine already ranks causes; the brief shows only the top move and the evidence line.
- Numbers in the agent's language: "You have 4 listings past 60 days holding $4.1M. Two have not had a price response. The market added 7 cheaper competitors near 3654 Holboro since you listed."
- Accountability without negativity: each brief restates last week's commitment and marks it kept, in progress, or open. Open items roll forward with a date.
- Recognition is data-driven: the Friday post names agents whose listings moved after a recommended action.
- Escalation rules: a listing that is Extreme with no logged action for two consecutive weeks appears on Orlando's 1:1 card as a required conversation.

## 7. Build plan

| Phase | Scope | Effort |
|---|---|---|
| A (this week) | Studio tab in the dashboard: generate Team Brief, Agent Briefs and Seller Packs from live data; copy, download HTML, create Gmail drafts; `comms` log | 2 to 3 sessions |
| B | Slack posting through the connector with batch approval; Friday scorecard; mid-week nudges | 1 to 2 sessions |
| C | 1:1 prep cards, decision log, competition watch page; commitments tracked per agent with kept/open status | 2 sessions |
| D | Scheduled Monday run (pipeline plus Studio) from the Sunday folder drop, with a summary sent to Orlando before anything goes to agents | 1 session plus the scheduled task |

## 8. Decisions needed from Orlando

1. Channel per deliverable: Slack DM, email, or both for the Agent Brief.
2. Approval model: review every agent brief before send (week one), or approve the team brief and let agent briefs go automatically.
3. Tone guardrails: anything agents should never see in a brief (for example commission figures or peer comparisons by name).
4. Whether the launch-pipeline report should be filtered to the roster or keep every agent it lists (it currently includes agents outside the 32-person roster).
5. The Thursday stale-listings hour format: one team session, or 1:1s only.

## 9. Gaps that still limit the war room

- Redfin detail pages (price history, full photo sets, listing agent remarks history) remain blocked; the lite path covers facts, remarks, photo counts and comps.
- About one in four team listings cannot be found on Redfin's map search at all (for example 10525 Washington Ave, South Gate, 312 days). Those are likely off-MLS or withdrawn while still "Active" in the deal tool, which is itself a coaching item.
- No market-wide exclusives sheet was provided after October 26; the Early Access tab now leads with the team's own launch pipeline.
- Weekly listing exports exist only for November 22 and December 5 since October 26, so the trend board has a four-week hole in November.
- The city map for the coming-soon crawl covers 99 of 232 cities until Redfin's lookup endpoint returns.
