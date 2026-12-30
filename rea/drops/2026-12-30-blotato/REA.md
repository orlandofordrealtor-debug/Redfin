# REA: Blotato (blotato.com)

**Date:** 2026-12-30 · **Tier:** T3 Parallel Build · **Source:** https://www.blotato.com/ ("#1 Social Media APIs for AI Agents, ChatGPT, & Claude") · **Requested by:** Orlando · **Intent:** "Reverse engineer this product and create something deployable for me given all that you know about my workflow."

## 1. Executive summary

Blotato is a social publishing service built for AI assistants. You connect your social accounts once, and Claude, ChatGPT, or an automation tool can then write, schedule, and publish to 13 platforms through one key, with no person in the loop.

The idea worth taking is "one source in, every platform out." The part to leave is the core of the product: handing a vendor the keys to post on agents' accounts automatically. For licensed agents under a brokerage, a person has to approve what goes out and a person has to post it.

**Post Relay** is the sandbox version built for a manager with 30 agents. You paste one source, get nine checked drafts, and approve them. Each agent copies a version signed with their own name and DRE number, posts it themselves, and marks it posted. You see who posted what. Nothing is ever posted automatically.

Recommendation: run it with the January market update and one closing, and judge it on how many agents post, not on how good the drafts read.

## 2. Mechanism map

**The core loop**

| Step | What happens |
|---|---|
| 1. Connect | Sign in to each platform through Blotato. "Blotato holds and refreshes the tokens" |
| 2. Create | Web editor, or an AI assistant through the API or the hosted connector. Sources it can ingest: YouTube, articles, X, TikTok, text, audio, PDF, or a search query |
| 3. Publish | Post now, at a set time, or in the "next free slot" of a weekly schedule |
| 4. Confirm | The reply is a receipt id, described as "a receipt, not proof." You poll until it reads published, scheduled, or failed |

**Where it runs.** A web app, a REST API, a hosted connector for AI assistants with 35 tools, and official n8n and Make nodes.

**Platforms (13).** Instagram, Facebook, LinkedIn, X, TikTok, Pinterest, Threads, Bluesky, YouTube, Slack, Discord, Google Business Profile, Telegram. It applies its own daily caps per account, for example 50 a day on Instagram and LinkedIn and 25 on Facebook and TikTok.

**Content creation.** Writing from "a model fine-tuned on viral posts," carousels and quote cards from templates, and AI video using "HeyGen, Veo, Sora, or your own files" with voiceovers "powered by ElevenLabs." Credits are spent only on AI images and video.

**Also sold.** Analytics on 8 platforms, and comment, direct-message, and DM-automation tools on Instagram and Facebook.

**Pricing as listed**

| Plan | Price | Accounts | Credits | Queued posts |
|---|---|---|---|---|
| Solo | $29 a month | 5 | 1,250 | 200 |
| Team | $97 a month | 50 | 7,500 | 1,000 |
| Agency | $197 a month | 100 | 15,000 | 10,000 |

Trial: "7 days, card required," then the plan is charged. The terms say fees "are non-refundable."

**What is missing for a team**

- No approval step. The teardown found no native review gate; approval is whatever happens in the chat.
- "Blotato supports one user per account today, with no team seats."

**Where the claims are soft**

- "#1" in the page title has no source.
- The platform count is 10, 11, or 13 depending on the page.
- A pop-up says "Cancel within 7 days and you pay nothing"; the terms say non-refundable.
- You keep ownership of your content but grant a "perpetual, irrevocable, and fully sub-licensable" license to it.
- The privacy policy lists "access tokens" among what it collects and states no storage method or security certification.
- The terms allow ending features "with or without notice," including "loss of access to your data."

**Failure modes for this team**

- An agent's social logins would sit with a vendor Redfin has not reviewed.
- A post can go out under an agent's license with no person having read it.
- Their own help pages warn that automation on newer accounts risks being "flagged as a bot."
- A model "fine-tuned on viral posts" is tuned for reach. Real estate advertising is judged on accuracy, Fair Housing, and lending rules.
- One login per account means no way to run 30 agents with a manager approving.

## 3. Steal / Adapt / Avoid

| Element | Verdict | Why | Change needed (if Adapt) |
|---|---|---|---|
| One source, every platform | Steal | Removes the rewrite that stops agents from posting | Nine drafts from one paste |
| Per-platform limits enforced before posting | Steal | A post that is too long fails at the worst moment | Limits checked live, with room kept for the signature |
| Ingest any source | Adapt | Useful, but pulling from URLs adds risk | Paste the text; your market kit, a closing, a listing, or a transcript |
| A schedule | Adapt | A date drives the habit | A "post on" date per post and a Due marker; no auto-publish |
| Analytics | Adapt | Reach matters less than whether agents post at all | Adoption by agent and by platform |
| Driven from Claude | Adapt | Already true here | Ask this thread to load a post into Post Relay as a draft |
| Vendor holds account tokens and posts for you | Avoid | Unreviewed vendor, no person in the loop | Each agent posts by hand; "copy and open" links only |
| "Viral" tuning | Avoid | Optimizes for the wrong thing in a regulated trade | Facts-only rules; every number traced to the source |
| DM and comment automation | Avoid | Automated outreach to consumers under an agent's name | None |
| AI avatar video and cloned voices | Avoid | Disclosure and likeness questions | Short script for the agent to read on camera |

## 4. Redfin | Rocket adaptation

**Post Relay** — created as a private artifact: https://claude.ai/artifact/XqzmBG8Znpp27kMyogujSE

**Manager side**

1. Paste a source and choose the kind: market update, just sold, new listing, open house, buyer tip, seller tip, team win, or recruiting.
2. Get nine drafts: LinkedIn, Instagram, Facebook, X, Threads, a short video script, an email, a text message, and a Slack post for the team.
3. Read the checks beside each draft, edit, and approve. Approval is blocked while any draft has a red check.

**What the checks catch**

| Check | Example |
|---|---|
| Over the platform limit | An X post longer than 280 characters with the signature |
| A number that is not in the source | "up 4.5%" when the report never says it |
| Area, school, or "who it is for" language | "safe neighborhood," "great schools," "perfect for families" |
| Rates and lending promises | "rates are at 6.1%," "guaranteed approval" |
| Rocket as a condition | "must use Rocket" |
| Price promises | "will sell for," "guaranteed" |
| Ranking claims and pressure | "#1 agent," "won't last" |

**Agent side**

- Save a name and DRE license number once.
- Open a post, pick a platform, and the text is already signed: name, Redfin, DRE number.
- Copy it, or "copy and open" the platform's own compose screen, and post it.
- Mark it posted. Edits made before copying are checked again.

**Manager view.** Who is set up, who has posted in the last 30 days, and for each post how many agents posted on which platform.

**Buy side and sell side.** Buyer tips close with an offer of a buyer consultation; seller tips and market updates with a pricing conversation. Just-sold and new-listing posts carry a reminder that client names, photos, and addresses need permission.

**Rocket.** No draft quotes a rate. Any mention of Rocket is flagged so the option-not-condition wording is confirmed.

**What stays private.** Drafts and the source text are visible only to you and editors. Agents see approved posts and their own profile. Each agent's posting record is visible to that agent and to you, not to other agents.

## 5. Parallel-run plan

| Item | Plan |
|---|---|
| Who runs the sandbox version | Orlando approves; all agents invited, five asked directly to go first |
| Cadence and duration | Three weeks, 2027-01-04 to 2027-01-24. Two posts a week: one market or tip post, one closing or listing |
| Sample | Six posts, 30 agents |
| Metrics that decide | (1) Agents with a complete signature; target 20 of 30 by week one. (2) Agents who post at least once a week; target 12 by week three. (3) Minutes from source to approved; target under 10. (4) Posts approved with zero edits needed after the fact |
| Review date | 2027-01-25 |
| Kill criteria | Fewer than 5 agents post in week two, or any approved post has to be pulled for a compliance reason the checks missed |

## 6. Deliverables

| For | Deliverable | Location |
|---|---|---|
| Orlando | Post Relay | https://claude.ai/artifact/XqzmBG8Znpp27kMyogujSE |
| Orlando | Page source | `post-relay/index.html`, `relay-core.js`, `relay.js` |
| Agents | Signed, checked copy for eight channels per post | Ready to post, inside the page |
| Team channel | Slack post per approved post | "Copy the team Slack post" on the post |

**Rollout message for the team (copy and paste)**

> 📣 **New this week: Post Relay**
> One link, and your social posts are written, checked, and signed for you.
> 1️⃣ Open the link and save your name and DRE number under My profile (one time, 30 seconds).
> 2️⃣ Open this week's post, pick your platform, tap Copy, and post it yourself.
> 3️⃣ Tap Mark posted.
> You can edit anything before you post. If a check turns red, fix it or ask me. Goal: one post a week from everyone by the end of January.

## 7. Compliance flags

- **Redfin social media and advertising policy.** I have not seen it. Confirm that agent posts built from a shared draft are allowed, and what brand line, disclaimer, or Equal Housing mark is required. The signature today is name, Redfin, DRE number.
- **DRE license number.** California expects the license number on first-contact advertising. Confirm the exact wording your broker wants.
- **The checks are word matches.** They catch common problems and will miss others. You are still the reviewer.
- **Client information.** Just-sold and listing sources can carry client names, addresses, and prices. Approved drafts are visible to everyone the page is shared with. Get client permission and use only what the listing agreement allows.
- **Texts and email.** The text version is for people who agreed to texts, between 8am and 9pm Pacific. Email goes to people who expect it and needs your normal unsubscribe handling.
- **Recruiting posts.** Earnings and production figures need recruiting's approval.
- **Sharing.** Agents need Contributor access to save a profile and mark posts. Their names and DRE numbers are stored with this page, outside Redfin systems.
- **Blotato itself.** Not evaluated as a vendor for Redfin. Connecting agent accounts to it would need IT, legal, and marketing approval.

## 8. Open questions

1. Does Redfin's policy let agents post manager-written content under their own names, and is any disclaimer required?
2. Should the signature carry anything else, such as a team name or a required brand line?
3. Which five agents go first?
4. Do you want this thread to load each month's market kit into Post Relay as a draft for you to approve?

## 9. Sources

- blotato.com pages read on 2026-12-30: home, `/pricing`, `/social-media-api`, `/terms-of-service`, `/privacy-policy`, `/blog`, and help pages for the AI-agent quickstart, the connector's tool list, and social accounts. Not found: `/api`, `/features`. The long agent reference was read only in part, so the endpoint list is partial.
- Platform character limits are the commonly documented ones (X 280, Threads 500, Instagram 2,200, LinkedIn 3,000). The "copy and open" links use each platform's public compose address; if one stops prefilling, the copied text still pastes.

**Verification on file**

- Checks tested against planted problems: an over-length post, two numbers not in the source, area and school language, a rate quote, and a price promise were all caught.
- Full flow run in a test browser as a manager and as an agent: remix, a red check blocking approval, fixing it, save draft, approve (source not stored with the approved post), agent profile, signed copy on every platform, mark posted, an agent's own edit re-checked, the team view, move back to drafts, phone width with no sideways scroll, and a run with no services. No script errors.
- Blind test: the prompt was given to a separate AI with only the fictional sample report. All nine drafts came back within limits, with every number traced to the source and nothing flagged. It also noticed the source was labeled fictional and wrote the Slack post as a hold, which is the right call.
- Live after creating the page, tested at contributor level: drafts are invisible, other people's profiles are invisible, approving a post is refused, and saving one's own profile works. Test records were removed.
- Not exercised in the live viewer: the Claude call that writes the drafts, the copy buttons, and the "copy and open" links.
