# Standing context

Durable facts about Orlando's business, tools, and preferences. Read at the start of every session. Update when something durable is learned. Keep facts, assumptions, and open items separate.

## Role and team (confirmed)

- Orlando Jimenez-Ford, Sales Manager, Redfin | Powered by Rocket, Los Angeles / Southern California.
- Leads a team of about 30 agents (W-2 brokerage model, round-robin customer distribution).
- Uses AI as a strategic partner for leadership, agent coaching, performance analysis, client communication, transaction guidance, market interpretation, recruiting, training, branding, prompt engineering, and operations.

## Workflows already understood (from existing skills in Orlando's environment)

| Workflow | What it is | Skill that runs it |
|---|---|---|
| AICR routing analysis | Redfin AI Contact Routing tour-routing data (Sankey, T_Sankey, Tableau exports) → executive analysis + meeting dashboard. Claim rates, push notifications, scheduling categories, waves. | `aicr-routing-report` |
| Cancelled-tour recapture | Cancelled Tour Details export → recapture analysis, coaching dashboard, per-agent Slack and Gmail coaching messages. | `recapture-command-center` |
| Rocket referral cycle | Rocket referral report → command center with one coaching email per agent, customer links, Agent Tools screenshots, 3-Way Text resource, execution playbook. | `rocket-referral-command-center` |
| Weekly customer assignment | Even round-robin of unassigned customers across the 30-agent roster using the Unassigned Customer Tool, Contact Load Management, Team Dashboard. | `weekly-customer-assignment` |
| Monthly market kit | Housing market report (Reports On Housing / LA County Sold Reports) → branded visual kit, scripts, captions, deployment calendar. | `la-market-visual-kit` |
| Closing graphics | Closed transaction → ten premium 9:16 "Just Closed" graphics. | `redfin-luxury-closing-graphics` |

## Tools and connectors available in this environment

Gmail, Google Calendar, Google Drive, Slack, Docusign, Gamma, Higgsfield (image, video, voice), Claude Docs, GitHub, QuickBooks, Tactiq and Wispr Flow (meeting transcripts), PDF viewer, web search and fetch, published artifacts (interactive HTML with optional shared database).

## Preferences (from Orlando's stated preferences)

- Senior consultant, sales strategist, operator, data analyst, leadership coach. Clear, direct, polished, immediately usable.
- Executive structure: summary, insights, meaning, risks and opportunities, actions, coaching language, follow-ups, copy/paste templates, tables and scorecards.
- Team-facing: motivational, action-oriented, accountability without negativity. Emojis fine for Slack.
- Client-facing: plain English, confident, trustworthy, flag risks and questions to ask the right professional.
- No fabricated facts, numbers, quotes, policies, or market data. Say what needs verification.
- Clarifying questions only when truly necessary; otherwise state assumptions and deliver the strongest first draft.

## Research on file

- `research/real-estate-ai-teardown/`: 15 open-source real estate AI repos reverse engineered. Ranked patterns, compliance landmines, 12-skill roadmap, listing-data field dictionary.

## Decisions and standing rules (confirmed by Orlando 2026-10-12)

- **REA means Reverse Engineer Anything.** The thread is a sandbox for reverse engineering parts of the business and running improved versions in parallel.
- **"Run it parallel" means a personal team operating system.** Orlando is rebuilding the parts of the business he touches as his own system for his 30 agents, independent of what corporate ships. Every drop should therefore land somewhere in `rea/OS.md` (the function map) and move a function from "corporate only" toward "sandbox version live." Metrics and shadow comparisons are still produced, but the goal is a working system, not just an experiment.
- **Link types: all four.** Internal Redfin tools (screenshots and exports only), competitor and vendor products, content and ideas (video, podcasts, articles, posts, frameworks, prompts), software and repos.
- **Default destinations: published artifacts, repo files, and Google Drive / Docs / Sheets.** Interactive products go out as artifacts. Teardowns, scripts, prompts, and templates are committed here. Documents and spreadsheets meant for editing inside Redfin's Google Workspace go to Drive. Gamma decks only on request.
- **Data: real names everywhere.** Real agent and customer names are used in every output, including published artifacts and files sent to external generators. Orlando chose speed over anonymization. Artifacts are private by default; flag once per drop when a deliverable carries customer PII outside Redfin-controlled systems so the sharing decision is deliberate.
- Compliance floor in `rea/PLAYBOOK.md` §5 applies to all agent- and client-facing output.

## Work Ledger (2026-12-21)

- Shared record of work between Orlando and this thread: https://claude.ai/artifact/P6p9hSGYYFcRKt524u3dS8 (private). Collections `items` and `decisions` in the artifact store; this thread reads and writes them with the ArtifactData tool. Claude marks steps **reported**, never verified. Questions for Orlando go to `decisions` as open cards. When Orlando says "post it to the ledger," write findings, questions, and output links to the item's activity.
- Spaces map to OS.md functions: Coaching, Pipeline ops, Rocket attach, Listings, Marketing, Recruiting, Admin.

## Template Shelf and house kits (2026-12-23)

- Artifact: https://claude.ai/artifact/9Z5Y8Rd2WRP9ZndcnghEMc (private). Source in `rea/drops/2026-12-23-uberdesigner/template-shelf/`; `shelf-core.js` is the source of truth for kits, templates, and prompt rules. Republish with `publish_files` after any change, then run `node export.js`.
- Three kits. Market (paper #F7F4EE, ink #131A2E, red #C2222C, Barlow Condensed + Archivo) matches `la-market-visual-kit`. Luxury (dark #1C1A19, gold #C5A059, Playfair Display + Montserrat) follows `redfin-luxury-closing-graphics`. Operator (grey #F4F5F8, navy #1B3A8A, Archivo + IBM Plex Sans) is the internal-tools look.
- Any new page for Orlando starts from these kits (`skills/team-design-kit/SKILL.md`). The kits are team style with a text lockup, not the corporate brand standard.
- Prompt lessons from blind testing: sample text must never travel as the user's own (blank fields say "write from my data"); ▲ means better, ▼ means worse; the headline rule defers to the template's structure.

## Recap Desk (2026-12-25)

- Artifact: https://claude.ai/artifact/4sKNTEx7qqNWeMBvK5oqY3 (private; slug 1f51ece1-63fd-4a72-bcf4-997e497790b8). Source in `rea/drops/2026-12-25-read-ai/recap-desk/`.
- Data is private per viewer under `data/users/<id>`: documents with `kind: "meeting"` plus one `settings` document. Transcripts are never stored. Claude can read Orlando's recaps with the artifact db tools to answer "what did I promise X" or to post items to the Work Ledger.
- Standing design rules from this drop: no recording bots; all-party consent confirmed before any transcript is used; no sentiment or personality scores on people; every extracted action item carries a source quote that is checked; follow-ups are drafts.
- Orlando's Google Calendar (personal account) receives his Redfin calendar events, so it is a usable view of his work day. Wispr Flow has no recorded meetings.
- Tactiq is connected (2026-12-25) and is where Orlando's meeting transcripts live: agent 1:1s titled "Redfin - 1:1 Agent Connect (Name)", regional leadership meetings, trainings. Recap Desk imports from it. Transcripts carry speaker names and seconds, in pages. 1:1s include personal check-ins: keep health, family, and personal details out of every recap, summary, and follow-up.

## App Foundry (2026-12-25)

- Artifact: https://claude.ai/artifact/9NMBGMSY6A51ixY28tEgcX (private; slug 43c429b7-5c79-4085-935d-fb741c0b2ae0). Source in `rea/drops/2026-12-25-hercules/app-foundry/`.
- Data: `apps/<id>` holds `{kind:"app", spec, at, by}` (owner and editors write); `records/<id>` holds `{app, v, by, at, up}` (contributors write). Loaded apps: `referrals`, `recruiting`, `onboarding`. Claude can add an app by writing a spec built with `FOUNDRY.cleanSpec`, and can read or load records with the artifact db tools.
- Standing rule from this drop: a small tracker goes in App Foundry first; a standalone artifact is built only when the tracker cannot do the job. Sharing is per page, so recruiting stays in the private copy.

## Post Relay (2026-12-30)

- Artifact: https://claude.ai/artifact/XqzmBG8Znpp27kMyogujSE (private; slug f9c97528-d242-44f7-8308-66b27dfe20ef). Source in `rea/drops/2026-12-30-blotato/post-relay/`.
- Data: `drafts/<id>` (manager and editors only; holds source and key facts), `drops/<id>` (approved; team reads; `{kind:"drop", type, title, link, asset, postOn, drafts{linkedin,instagram,facebook,x,threads,reel,email,emailSubject,text,slack}, allowed[], at, approvedAt}`), `people/<uid>` (each person's name, DRE, phone, and `done` map; that person writes, manager reads). Claude can load a post by writing a `drafts/<id>` document; Orlando approves it in the page.
- Standing rules from this drop: no tool posts to social accounts for anyone; a manager approves and each agent posts by hand; every number in a post must trace to its source; agent posts are signed name, Redfin, DRE number.

## Open items

- Scoreboard Studio (2026-12-20): export source, attach-rate denominator, Google Sheet as live layer, Q1 targets. Now posted as four open decisions in the Work Ledger Review queue.
- Post Relay (2026-12-30): Redfin social media and advertising policy on shared drafts and required disclaimers; signature wording; first five agents; whether the monthly market kit should be loaded as a draft each month.
- App Foundry (2026-12-25): which app agents see first; whether to make a separate team copy; closed-client load for referrals; who else may design apps.
- Recap Desk (2026-12-25): whether people on Tactiq-transcribed calls know and whether Tactiq is Redfin-approved; Redfin policy on AI notetakers and recording; whether agents get their own desk; talk-share targets.
- Template Shelf (2026-12-23): which pages matter most after scoreboard and 1:1 card; whether a team Brand & Compliance doc exists; contact line and DRE for client pages; whether to add CSV drop-in; whether agents get access.
- Work Ledger (2026-12-21): who gets Contributor access (in Review); Rocket referral cycle cadence (seeded weekly); whether the Friday week summary should auto-post to Slack.
