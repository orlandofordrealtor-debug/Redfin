# REA: Hercules (hercules.app)

**Date:** 2026-12-25 · **Tier:** T3 Parallel Build · **Source:** https://hercules.app/ (Instagram ad) · **Requested by:** Orlando · **Intent:** "Reverse engineer this product and create something deployable for me given all that you know about my workflow."

## 1. Executive summary

Hercules is an AI app builder. You describe software in plain words, it generates a full app with a database, logins, and hosting, and you publish it with one click. It is aimed at business owners who would otherwise hire a developer.

The idea worth taking is the speed from "I wish we tracked this" to a working shared tool. The parts to leave are putting team and customer data on an outside vendor Redfin has not approved, and a credit meter that can pause every app you have published.

**App Foundry** is the sandbox version for your team. Describe a tracker, pick a blueprint, or paste a spreadsheet, and you get a working shared app with a list, a board, a summary, and a form. It starts with three apps already made for the functions your system map had nothing for: past-client referrals, recruiting, and new-agent onboarding.

Recommendation: run the recruiting pipeline yourself for three weeks, and put one agent-facing app (the request queue or referral tracker) in front of three agents.

## 2. Mechanism map

**The build loop**

| Step | What happens |
|---|---|
| 1. Describe | "Describe it in plain words, and Hercules builds it without a developer" |
| 2. Refine | Chat with it; "Hercules builds it in real time" |
| 3. Publish | One button, pick a Hercules address |
| 4. Share | Live at an `onhercules.app` address; custom domains on paid plans |

**What every app gets.** Logins and roles, database, backend, payments, email, file storage, hosting, search, scheduled jobs, analytics, AI text, image, and speech, and "1,000s of API integrations." The stack is stated: "built on Cloudflare, AWS, and Convex."

**Named features**

- Hercules Cloud: hosting, database, and backend that scale to zero.
- Audits: a cost audit, a security audit ("fix what it finds in one click, or turn on Autopilot"), and an SEO audit after each publish.
- Memory: "Tell Hercules something once, and every new chat knows it."
- Agents: AI agents that run inside your app or in Slack.
- Commerce: take payments.

**Pricing as listed**

| Plan | Price | AI credits | Notes |
|---|---|---|---|
| Free | $0 | 15 a month | Unlimited apps, Hercules address, badge shown |
| Pro | $25 a month, or $255 a year | 50 a month | Custom domains, credit top-ups |
| Business | $199 a month, or $2,040 a year | 50 a month | Teammates, roles, daily backups |
| Enterprise | Custom | Volume | Single sign-on, audit logs, data processing agreement |

**The second meter.** Hosting usage is billed separately from AI credits and the two cannot be swapped. If the hosting balance stays negative for 7 days, "every published app in your organization is paused."

**Lock-in.** "You can download your app's code at any time and self-host it," with no support for doing so.

**Where the claims are soft**

- The home page says everything is "included in your plan." The billing docs describe overages that pause apps.
- "20x Hercules Cloud usage" on Pro does not match the limits table, which works out to roughly 25x and 100x depending on the line (my arithmetic).
- Business costs eight times Pro and includes the same 50 AI credits.
- Terms and privacy pages returned "not found," so data ownership, AI-training use, and refunds are unverified.
- No security certification is stated on any page read.
- The template library lists 4 templates.

**Failure modes for this team**

- Agent and customer data would sit with a vendor Redfin has not reviewed.
- A public app under a Redfin name is a brand and compliance decision above a sales manager.
- An unpaid hosting balance takes every team app offline at once.
- A general builder knows nothing about Fair Housing, RESPA, or contact consent, so it will happily add a "credit score" or "date of birth" field.

## 3. Steal / Adapt / Avoid

| Element | Verdict | Why | Change needed (if Adapt) |
|---|---|---|---|
| Describe it, get a working app | Steal | Removes the gap between idea and tool | Claude drafts the design; you approve before anything is saved |
| Database, sharing, and roles built in | Steal | No setup is the whole value | Owner and editors design apps; contributors add records; viewers read |
| Templates | Adapt | Theirs are generic portfolio sites | Six blueprints for this team's unbuilt functions |
| Refine by chat | Adapt | Faster than a settings screen | Change is drafted, shown as added and removed fields, then saved by you |
| Security and SEO audit after publish | Adapt | A check at the moment of sharing is the right time | "Before you share it" check for protected-class, ID, financial, and contact fields |
| Memory across chats | Adapt | Already exists here | Standing rules live in this repo and load every session |
| Code export | Adapt | An exit matters | Copy all rows for Sheets; copy a build brief when a tracker needs to become a real app |
| Hosting on an outside vendor | Avoid | Unreviewed home for team and customer data | Runs as a private page in your Claude account |
| Payments, public sites, app stores | Avoid | Not a sales manager's lane, and a brand risk | None |
| Two usage meters with an auto-pause | Avoid | One missed bill stops every app | None |
| "Autopilot" fixes | Avoid | Unreviewed changes to a live tool | Every change waits for a save |

## 4. Redfin | Rocket adaptation

**App Foundry** — created as a private artifact: https://claude.ai/artifact/9NMBGMSY6A51ixY28tEgcX

**Three ways to start an app**

| Start from | What happens |
|---|---|
| A description | One sentence in, a designed tracker out, shown for approval before it is created |
| A blueprint | Six ready designs: past-client referrals, recruiting pipeline, new-agent first 30 days, listing launch, open house follow-up, ask-the-manager queue |
| A spreadsheet | Paste the cells from a Sheet or a Tableau export; column types are worked out and up to 500 rows come in |

**What every app has**

- **List:** sortable by deadline, searchable, overdue flagged.
- **Board:** one column per stage; move a card with a menu.
- **Summary:** counts by stage and owner, totals of number fields, a Slack summary to copy.
- **Form:** add and edit records; required fields and number checks enforced.
- **Design:** rename, add, or remove fields; choose which field is the stage, the owner, and the deadline; or describe the change.

**Guardrails Hercules does not have**

- Fields for government IDs, birth date or age, protected classes, credit or bank details, rates, and school or area quality are flagged. An app cannot be created or saved while one is present.
- An app that holds phone numbers or emails is flagged for who can read it and for a missing consent field.
- Blueprints that touch clients carry a consent field and prefer initials.

**Already loaded.** Past-client referral tracker, Recruiting pipeline, New-agent first 30 days. Each is empty and ready for records.

**Buy side and sell side.** Listing launch tracks each listing from signed agreement to live, including a "copy reviewed for Fair Housing" check. Open house follow-up tracks who asked to be contacted and whether it happened.

**Manager view.** Every Summary tab is a manager view: open, overdue, and load by owner.

**Rocket.** No blueprint collects lending details. Rate and loan-term fields are blocked. Rocket attach stays in the referral command center.

**Growing out of it.** When a tracker needs screens, reminders, or connections it cannot do, "Copy build brief for Claude" produces the spec to paste here for a standalone build.

## 5. Parallel-run plan

| Item | Plan |
|---|---|
| Who runs the sandbox version | Orlando on recruiting; three agents on one shared app |
| Cadence and duration | Three weeks, 2026-12-28 to 2027-01-17. Recruiting updated after each conversation; agent app used as work comes up |
| Sample | Every active recruiting conversation; three agents |
| Metrics that decide | (1) Recruiting: every candidate has a next step with a date; overdue stays under 2. (2) Agent app: at least 2 of 3 agents add a record without being asked twice. (3) Minutes from "we should track this" to a working app; target under 10 |
| Review date | 2027-01-18 |
| Kill criteria | You are back in a spreadsheet for recruiting by week two, or no agent adds a record in the first ten days |

## 6. Deliverables

| For | Deliverable | Location |
|---|---|---|
| Orlando | App Foundry, with three apps loaded | https://claude.ai/artifact/9NMBGMSY6A51ixY28tEgcX |
| Orlando | Page source | `app-foundry/index.html`, `foundry-core.js`, `foundry.js` |
| Team channel (copy from the page) | Slack summary per app | Summary tab |
| Sheets (copy from the page) | All rows of any app | Summary tab |
| This thread | Build brief for a standalone app | Summary tab |

**First use**

1. Open App Foundry and open Recruiting pipeline.
2. Add the agents you are talking to now, each with a next step and date.
3. Open the Design tab and change any field to match how you work.
4. On New app, describe one thing you track in your head and create it.
5. When you want agents in an app, share the page from the Share menu and give them Contributor access.

## 7. Compliance flags

- **Customer PII outside Redfin systems.** Records are stored with this page, outside Redfin-controlled systems, and everyone you share the page with can read every app in it. Use initials for customers until Redfin has approved this for customer data.
- **One page, one audience.** Sharing is for the whole page, not per app. Recruiting and agent-facing apps should not live in the same shared page. Keep this one private for recruiting and ask me for a second copy for the team.
- **Recruiting records.** Candidate notes are hiring records. Keep them factual and job-related, and ask HR how long they should be kept.
- **Field guardrail limits.** The check matches field names. It will not catch protected-class or financial details typed into a notes field.
- **Contact consent.** A consent field records that someone agreed; it does not make a call or text compliant on its own. TCPA rules and the 8am to 9pm Pacific window still apply.
- **Describing an app sends the description to Claude.** Pasted spreadsheet rows are not sent; they are read in the browser.
- **Hercules itself.** Not evaluated as a vendor for Redfin. Its terms and privacy pages could not be read.

## 8. Open questions

1. Which app should agents see first: the request queue, the referral tracker, or open house follow-up?
2. Do you want a separate team copy so recruiting stays private?
3. For referrals, do you want closed clients loaded from an export, and is initials-only acceptable?
4. Who else should be able to design apps, if anyone?

## 9. Sources

- hercules.app pages read on 2026-12-25: `/`, `/pricing`, `/templates`, `/blog`, `/docs`, `/docs/apps/quickstart`, `/docs/platform/billing/cloud-credits`. Not found: `/features`, `/product`, `/how-it-works`, `/terms`, `/privacy`. The separate docs site did not resolve.

**Verification on file**

- Full flow run in a test browser with stand-in storage and Claude: describe to design, a planted "Date of birth" field blocked and removed, create, add and edit records, number check, board move, summary, change by description, a "Credit score" field blocked on save, design save keeping existing values, spreadsheet import with type detection, all six blueprints, a view-only visitor, phone width with no sideways scroll, and a run with no services. No script errors.
- Live after creating the page: three apps written and read back at viewer level; a contributor-level attempt to create an app was refused; a viewer-level attempt to add a record was refused; a contributor-level record write succeeded and was then removed.
- Not exercised in the live viewer: the Claude call that designs an app, and the buttons themselves.
