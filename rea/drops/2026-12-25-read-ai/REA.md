# REA: Read AI (read.ai)

**Date:** 2026-12-25 · **Tier:** T3 Parallel Build · **Source:** https://www.read.ai/content-signup-no-cc (Instagram ad, theme "stop taking notes / zero notes typed") · **Requested by:** Orlando · **Intent:** "Reverse engineer this product and create something deployable for me given all that you know about my workflow."

## 1. Executive summary

Read AI is a meeting notetaker. A bot joins your Zoom, Meet, or Teams call from your calendar, records it, and returns a summary, action items, key questions, and talk metrics. Around that it sells search across meetings, email, and chat, plus coaching scores for sentiment, engagement, and "charisma."

The useful part is the loop: prep before the meeting, capture during, follow-through after. The risky parts are the recording bot (California requires every party's consent), the report auto-shared to attendees, and the scores it puts on people.

**Recap Desk** is the sandbox version built for how you actually meet: 1:1s with about 30 agents, team meetings, and consults that happen in person. It never joins or records anything. It works from a transcript you already have, your notes, or a two-minute spoken debrief, and it keeps one thing Read AI does not: a running ledger of who owes what across every agent.

Recommendation: run it on every 1:1 for two weeks. Judge it on whether commitments close on time, not on how good the summaries read.

## 2. Mechanism map

**How Read AI gets in**

| Path | What happens |
|---|---|
| Calendar sync | "Read will automatically join the meetings you choose" |
| Assistant bot | "automatically joins meetings, records, and generates notes" on Zoom, Google Meet, Microsoft Teams |
| Desktop and mobile apps | Capture on the device, including in-person meetings |
| Chrome extension, file upload | Other ways to feed it audio or video |

**What comes out**

- Meeting report: "summary, topics, action items, and key questions," with a speaker-attributed transcript.
- Live notes and metrics during the meeting. The site says its tools "measure sentiment, engagement, and talk time as the meeting happens."
- Speaker coaching on "talking speed, filler words, bias, and charisma."
- Ask Read (also called Search Copilot): question answering with citations across meetings, email, chat, and documents.
- Pre-meeting context drawn from calendar, email, CRM, and past meetings.
- Pushes to Slack, Teams, Notion, HubSpot, Salesforce, Gmail, Google Docs, and others.

**How it spreads.** Owners "can share a report automatically with meeting participants." Each shared report is an invitation to sign up. Onboarding asks for calendar access, and the extension install also creates an account.

**Pricing as listed**

| Plan | Price shown | Limits |
|---|---|---|
| Free | $0 | 5 meeting transcripts and 5 reports a month, 1-hour cap |
| Pro | $15 to $19.75 per user per month | Unlimited transcripts, 4-hour cap |
| Enterprise | $22.50 to $29.75 | Adds video playback and highlights |
| Enterprise+ | $29.75 to $39.75, 5 licenses minimum | Adds HIPAA, SSO, custom retention |

The page shows two prices per plan with "billed annually" beside them and does not say clearly which is monthly. "While we don't offer refunds."

**Privacy claims.** "Read announces itself at the start of every meeting and requires host approval before joining." Participants "can opt out of Read at any time." AI training is "opt-in... off by default." SOC 2 Type II. No page read discusses recording-consent law.

**Where the claims are soft**

- No page defines how sentiment, engagement, or charisma are computed.
- The free limit is "5 meetings / month" on the signup page and "30 meetings measured per month" in a pricing footnote.
- "HIPAA compliant" on the signup page, "HIPAA on Enterprise+" on the home page.
- "Requires host approval before joining" sits beside "automatically join."
- The ad's "zero notes typed" does not appear on the site. The signup page says "Stop Taking Notes Start Getting Things Done."

**Failure modes for this team**

- Listing and buyer consults happen at a kitchen table or in a car. A bot cannot join, and recording a client in California without consent is a legal problem, not a settings choice.
- A report auto-shared with attendees sends an unreviewed AI summary to clients and agents.
- Scoring an agent's sentiment or charisma is not a coaching fact. It is an opinion from a model about a person.
- 1:1 content would live in a third-party system Redfin has not approved.
- It summarizes each meeting well and does little about the thing a manager needs: across 30 people, who owes what, and is it late.

## 3. Steal / Adapt / Avoid

| Element | Verdict | Why | Change needed (if Adapt) |
|---|---|---|---|
| Fixed report shape: summary, actions, questions | Steal | The same four boxes every time makes recaps scannable | Added decisions and "left unclear" |
| Prep before, capture during, follow-through after | Steal | The loop is the product | Prep brief is built from your own past recaps |
| Talk time | Adapt | A real, countable coaching signal | Words and questions only, with your own target per meeting type |
| Ask across past meetings | Adapt | Useful once there are 20 or more recaps | Answers from saved recaps only and names the recap |
| Calendar as the front door | Adapt | Removes typing the title and attendees | Reads the calendar; you choose which meeting to recap |
| Follow-up pushed to other tools | Adapt | Saves the rewrite | Draft only: copy, or save as a Gmail draft. You send |
| Recording bot that joins calls | Avoid | All-party consent in California; no approved vendor | Transcript you already have, notes, or a spoken debrief |
| Auto-share report to attendees | Avoid | Unreviewed AI text to clients and agents | Nothing leaves without you |
| Sentiment, engagement, charisma scores | Avoid | Unverifiable, and risky when used on employees | None |
| Keeping the recording and transcript | Avoid | The liability is the stored recording | Transcript is used once and not saved |
| Trusting the summary | Avoid | Summaries invent commitments | Every item must quote the source; the page checks the quote and flags misses |

## 4. Redfin | Rocket adaptation

**Recap Desk** — created as a private artifact: https://claude.ai/artifact/4sKNTEx7qqNWeMBvK5oqY3

**Three ways in, none of them a new bot**

| Source | When to use it |
|---|---|
| Transcript from Tactiq | Tap "Pull a transcript from Tactiq," choose one of your 12 most recent meetings, and the transcript, title, date, and attendees load. Added 2026-12-25 once Tactiq was connected |
| Transcript, pasted | Any Zoom, Meet, or Teams transcript. Either way the page asks you to confirm everyone knew it was on before it will build |
| My notes | Anything you typed during or after |
| Spoken debrief | Tap the mic after a consult or a hallway conversation and talk for two minutes |

**What each recap holds**

- Summary in three to five sentences.
- **Who owes what:** owner, action, due date, and the exact words from the source that prove it. The page checks each quote against the source and marks any it cannot find.
- Decisions, open questions, and what the conversation left unclear.
- **Talk share:** words, questions, and longest turn per speaker, against your target for that meeting type.
- A coaching note to self: what worked, one gap, one thing to try next time.
- **Words to review:** a pattern match for area and school language, rate or approval statements, Rocket as a condition, and price promises.
- A follow-up draft matched to the meeting type.
- A link back to the Tactiq meeting when the transcript came from there.

**Private matters stay out.** Your 1:1s include personal check-ins. The recap is instructed to record no details of anyone's health, family, or personal circumstances, to say at most that a personal check-in happened, and to keep all of it out of the follow-up.

**What sits across recaps**

| View | What it answers |
|---|---|
| Today | What is on the calendar, what I owe, what is overdue |
| Commitments | Every open item, grouped by who owes it, with a check-in message to copy |
| People | Per agent: what they owe, what I owe them, my talk share over our 1:1s, my last coaching note |
| Prep brief | One block to read before the next 1:1, or to paste into the Template Shelf 1:1 card |
| Recaps | Filter by word, or ask a question across all of them |

**Buy side and sell side.** After a consult, the agent or you speaks a debrief. The follow-up draft thanks the client, restates what was covered, and lists next steps, under the standing rules: property and market facts only, no rates, Rocket as an option, price opinions not appraisals.

**Manager view.** The Commitments and People views are the manager layer Read AI does not have. They turn 30 separate conversations into one accountability list.

**Rocket.** The review-word scan flags any "have to use Rocket" phrasing in a transcript, and the follow-up rules keep Rocket as an option. Whether the three-way text was offered shows up as a commitment with a date.

**Privacy by construction.** Recaps are stored in your private space on the page. If you share the page with agents, each person gets their own empty desk and cannot see yours.

## 5. Parallel-run plan

| Item | Plan |
|---|---|
| Who runs the sandbox version | Orlando |
| Cadence and duration | Two weeks, 2026-12-28 to 2027-01-10. One recap per 1:1 and per team meeting, built the same day |
| Sample | At least 10 1:1s and 2 team meetings |
| Metrics that decide | (1) Share of 1:1s with a recap saved within 24 hours; target 9 in 10. (2) Share of commitments closed by their due date. (3) Minutes from meeting end to follow-up sent. (4) Items marked "not found in source"; target under 1 in 10 |
| Review date | 2027-01-11 |
| Kill criteria | More than 1 in 5 items fail the source check, or you stop opening it before a 1:1 by the second week |

Client consults stay out of the run until your broker or compliance contact has seen the follow-up draft and the consent step.

## 6. Deliverables

| For | Deliverable | Location |
|---|---|---|
| Orlando | Recap Desk | https://claude.ai/artifact/4sKNTEx7qqNWeMBvK5oqY3 |
| Orlando | Page source | `recap-desk/index.html`, `desk-core.js`, `desk.js` |
| Agents (copy from the page) | Check-in message per person; follow-up draft per meeting | Commitments and recap views |
| Team channel (copy from the page) | Slack recap of a team meeting | Recap view |
| Work Ledger | "Copy for Work Ledger" block, posted as reported, not verified | Recap view |

**First use**

1. Open Recap Desk. Confirm your name in Setup.
2. On Today, choose "Show today and tomorrow" and allow the calendar.
3. Open New recap, tap "Pull a transcript from Tactiq," and choose a recent 1:1. Answer the consent question and build.
4. Fix owners and dates, save, then copy the follow-up.
5. Before the following 1:1, tap Prep.

A fictional sample transcript is one tap away on the New recap screen if you want to see a full recap first.

## 7. Compliance flags

- **Tactiq is already recording.** Your Tactiq account holds transcripts of agent 1:1s, regional leadership meetings, and at least one meeting that looks personal rather than work. Recap Desk does not change what Tactiq captures; it only reads what you choose. The consent and vendor-approval question now applies to Tactiq itself.
- **Recording consent.** California requires the consent of every party to record a confidential conversation. Recap Desk does not record. For transcripts it asks you to confirm everyone knew, and it stops if you are not sure. Confirm Redfin's own policy on recording and AI notetakers before using any transcript of a client conversation.
- **Agent and customer PII outside Redfin systems.** Recaps name agents and may name customers, and they are stored with this page, outside Redfin-controlled systems. Pasted text is sent to Claude to write the recap. Use initials for customers until Redfin has approved this for customer data.
- **Coaching records.** 1:1 recaps are personnel-adjacent. Keep the page private. Ask HR whether notes like these count as part of a personnel record.
- **Scores on people.** The desk produces no sentiment, engagement, or personality score. Talk share is a word count. California has rules on automated decision tools in employment; I have not verified how they apply here. Ask HR before any talk metric is used in a performance decision.
- **Fair Housing, RESPA, price opinions.** The follow-up rules and the review-word scan cover these. The scan is a word match, not a legal finding, and it will miss things.
- **TCPA.** If a follow-up goes by text, the consent and 8am to 9pm Pacific rules apply. The desk sends nothing.
- **Read AI itself.** Not evaluated as a vendor for Redfin. Using it at work would need IT and legal approval.

## 8. Open questions

1. Answered 2026-12-25: transcripts live in Tactiq, and the import is built.
2. Tactiq is already transcribing your 1:1s and leadership meetings. Do the people on those calls know, and is Tactiq approved by Redfin? That is the consent question the page asks each time.
3. Does Redfin have a written policy on AI notetakers and recording?
4. Should agents get their own desk for consult debriefs, or is this a manager tool?
5. Are the talk-share targets (40% in a 1:1, 45% in a consult, 50% in a team meeting) where you want them? They are starting points, not standards.

## 9. Sources

- read.ai pages read on 2026-12-25: `/content-signup-no-cc`, `/`, `/plans-pricing`, `/meetings`, `/search-copilot`, `/integrations`, `/privacy`. Not reachable: `/meeting-notes` and `/security` (not found), the support site (blocked). Metric definitions and consent articles were therefore not read.
- Connector shapes checked from this session: Google Calendar `list_events` (one read), Gmail `create_draft` (schema only, not called), Tactiq `list_recent_meetings` and `get_transcript` (one read each). Wispr Flow has no recorded meetings.

**Verification on file**

- Parsers tested on four transcript formats (timestamped lines, Zoom-style captions, name-then-time blocks, plain notes).
- Full flow run in a test browser with stand-in storage, Claude, calendar, and Gmail: calendar prefill, consent stop, build, quote check (four found, one planted fake caught), save to the private path only, Gmail draft call, commitments, people, prep brief, ask, phone width with no sideways scroll, and a run with no services available. No script errors.
- Live after creating the page: a settings document written to and read back from your private space; a viewer-level read of other people's space returned nothing.
- Tactiq (2026-12-25): this session listed your recent meetings and read one transcript page to confirm access and format. The import was then run in a test browser against stand-in data: list, a refused transcript handled with a plain message, a two-part transcript joined, prefill, consent stop, build, source link. The earlier full flow was re-run with no errors.
- Not exercised in the live viewer (now also the Tactiq buttons): the Claude call that writes the recap, the calendar and Gmail calls, and dictation. Those ask your permission on first use and could not be run from here.
