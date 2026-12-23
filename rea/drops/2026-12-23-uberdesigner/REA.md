# REA: uberdesigner.ai

**Date:** 2026-12-23 · **Tier:** T3 Parallel Build · **Source:** https://uberdesigner.ai/ (Instagram ad, hook "3 Claude skills / 3D dashboards") · **Requested by:** Orlando · **Intent:** "Reverse engineer this product and create something deployable for me given all that you know about my workflow."

## 1. Executive summary

uberdesigner sells a subscription library of finished website and interface designs, each packaged as a long copy-paste prompt that makes an AI coding tool rebuild that exact design. The product is not the designs. It is the packaging: a designer does the taste work once, and the prompt carries it to anyone. The pitch is "so what you ship never looks like slop."

The same move solves a real problem on this team. Every Claude-built deliverable so far (market kit, closing graphics, Scoreboard Studio, Work Ledger) was designed from scratch, so each one looks a little different and each one costs design time. **Template Shelf** is the sandbox version: ten finished pages for the work you actually ship, in three house styles lifted from your existing skills, each with a live editor and a prompt that rebuilds the page with your numbers.

Recommendation: run it for three weeks on the two pages with the highest weekly volume, the weekly scoreboard and the 1:1 card, and keep it if the first output is usable without a redesign round.

## 2. Mechanism map

**What a customer buys**

| Piece | What it is | Why it matters |
|---|---|---|
| Template | One finished design, shown as a live preview | The buyer picks with their eyes, not with adjectives |
| Prompt | A long instruction block (their demo shows "+418 lines") pasted into Claude Code, Codex, or Cursor | Carries structure, styling, and motion so the AI reproduces rather than invents |
| Project | The same design as a Vite + React project | For developers who would rather start from code |
| Figma file | Editable source for a small subset | For designers |
| One-file HTML | A single-page version for chat apps | Lets non-coders use it |

**How the loop runs:** browse library → open a template → copy prompt → paste into an AI tool → get the design rebuilt → replace content.

**The quality claim:** "Every prompt is tested by rebuilding its template from the prompt alone before it goes live." This is the mechanism worth the most. A prompt that has never been run blind is a guess.

**Around the library**

- **Connector for AI tools** (remote MCP server, account sign-in). Tools include browsing the library, fetching a template, a **brand kit** tool ("your site, logo, colours and fonts turned into one style file and a kit of buttons, type, cards and motion"), deployment, and image utilities.
- **Studio**, a free open-source visual editor that runs beside Claude Code. Sliders and color pickers change the page live at zero AI cost; only structural changes go back to the model. Their claim is about 5× fewer tokens per change.
- **Pricing:** free tier (3 free prompts a day, personal use), Monthly $29, Yearly $249, with heavy promotional discounts. 14-day refund only if no paid prompt was copied.
- **License:** no resale, sharing, competing libraries, or AI training. Prompts carry "an invisible identifier linked to your account."

**Where the claims are soft**

- The library counts disagree between pages (147 websites on the home page, 454 on pricing; "2,740 templates" elsewhere).
- "Used by 15,350 builders" with no testimonials or named customers.
- The ad promises "3D dashboards" and "Claude skills." The site itself sells neither as a category. 3D appears inside individual templates; dashboards are one component type.

**Failure modes for a team like ours**

- The templates are landing pages and SaaS screens. None is a real estate deliverable, and none knows Fair Housing, RESPA, or "not an appraisal."
- "Award level" motion and 3D are built for a marketing site visitor. On a meeting screen or a seller's kitchen table they are a distraction, and they do not print.
- The license forbids sharing prompts, so a 30-agent team would need 30 seats.
- A prompt that reproduces a design does nothing to protect the data. Nothing stops the AI from keeping the sample numbers.

## 3. Steal / Adapt / Avoid

| Element | Verdict | Why | Change needed (if Adapt) |
|---|---|---|---|
| Finished design first, prompt second | Steal | Picking a finished page is faster and more reliable than describing one | |
| Prompt carries the full style file and the finished markup | Steal | The AI copies instead of inventing; this is what removes the generic look | |
| Blind rebuild test before a prompt ships | Steal | The only honest proof a prompt works | Report how many were actually tested |
| Brand kit as one style file | Adapt | One file that every page reads is how a team stays consistent | Three kits taken from looks you already use, not generated from a website |
| Zero-token live tweaks | Adapt | Typing details and switching style should not need the AI | Built into the page: fields, kit switcher, accent picker |
| One-file HTML version | Steal | Works anywhere, prints, attaches | |
| Connector that serves templates to AI tools | Adapt | Useful, but a server is more than this needs | A repo skill (`team-design-kit`) that points every future session at the same kits |
| Web and SaaS template catalog | Avoid | Wrong deliverables for a sales team | Ten real estate pages instead |
| Heavy motion and 3D everywhere | Avoid | Hurts readability and print | One 3D page, for the meeting screen, with every number also in a table |
| Per-seat license with tracked prompts | Avoid | Blocks team sharing | Yours to share |
| Inflated and inconsistent counts | Avoid | Erodes trust | Ten templates, three tested, stated plainly |

## 4. Redfin | Rocket adaptation

**Template Shelf** — created as a private artifact: https://claude.ai/artifact/9Z5Y8Rd2WRP9ZndcnghEMc

**The ten pages**

| Page | Size | Audience | OS function |
|---|---|---|---|
| Weekly scoreboard | 1200 square | Agents, Slack or meeting screen | 14, 15 |
| Agent 1:1 card | Letter | Manager and one agent | 13 |
| Team meeting agenda | Letter | Agents | 14 |
| Recognition card | 1080 square | Team channel; social with permission | 14 |
| 3D pipeline board | 1600 × 900 | Meeting screen | 15 |
| Seller pricing one-pager | Letter | Seller at the listing consult | 8 |
| Buyer roadmap | Letter | Buyer at the first consult | 4 |
| Market update card | 1080 × 1350 | Clients and sphere | 14 |
| Listing flyer | Letter | Open house visitors | 9 |
| Recruiting one-pager | Letter | Agents you are recruiting | 16 |

**The three kits**

| Kit | Source | Use |
|---|---|---|
| Market | Your `la-market-visual-kit` look: warm paper, navy bar, one red, Barlow Condensed + Archivo | Team and client pages |
| Luxury | Your `redfin-luxury-closing-graphics` look: dark ground, champagne gold, serif display | Listings and closings |
| Operator | Scoreboard Studio and Work Ledger family: cool grey, navy accent | Internal dashboards and coaching |

In the Market kit, "behind target" is never drawn in the accent red; it uses a separate deep tone with ▼ so brand color and bad news do not read as the same thing.

**What each prompt carries**

1. Role and the page's purpose and audience
2. Your details. A blank field tells the AI to write it from your data or mark a gap. Sample text never travels as yours.
3. A slot for your pasted data
4. Structure, top to bottom
5. Seven design rules (one accent, two typefaces, headline is a finding, cut words before shrinking type)
6. Data rules (replace every placeholder, echo numbers exactly, em dash for missing values, flag disagreements)
7. Compliance for that page plus the standing floor
8. The full style file and the finished markup
9. A required reply: Gaps, Assumptions, Check before sharing

**Buy side:** the buyer roadmap puts the buyer representation agreement, the financing choice, and the Rocket option language on one take-home page.
**Sell side:** the pricing one-pager makes the three-position pricing conversation visual and carries the "not an appraisal" line; the listing flyer holds the description to property facts.
**Manager view:** scoreboard, 1:1 card, agenda, and pipeline board share one look, so Monday's Slack post, Tuesday's meeting, and the week's 1:1s read as one system.
**Rocket:** the buyer roadmap states option-not-condition, the affiliated business disclosure cue, and no rates. The 1:1 card and the recruiting page reference Rocket intro behavior without client-facing claims.

## 5. Parallel-run plan

| Item | Plan |
|---|---|
| Who runs the sandbox version | Orlando |
| Cadence and duration | Three weeks, 2026-12-28 to 2027-01-16. Weekly scoreboard each Monday; 1:1 card for each scheduled 1:1 |
| Sample | 3 scoreboards and at least 6 1:1 cards, built from the same export you already pull |
| Metrics that decide | (1) Minutes from export to a page you would post. (2) Share of first outputs used with no redesign round; target 8 in 10. (3) Whether agents react to the scoreboard post more than to the current text post (replies and reactions, same channel) |
| Review date | 2027-01-18 |
| Kill criteria | More than 3 in 10 outputs need a redesign round, or any output ships a sample number as real |

Client-facing pages (pricing, roadmap, market card, flyer) stay out of the run until brand or broker review clears them.

## 6. Deliverables

| For | Deliverable | Location |
|---|---|---|
| Orlando | Template Shelf (gallery, editor, copy prompt, copy finished HTML) | https://claude.ai/artifact/9Z5Y8Rd2WRP9ZndcnghEMc |
| Orlando | Page source | `template-shelf/index.html`, `shelf-core.js`, `shelf-app.js` |
| Any AI tool | Ten ready prompts, Market kit, data slot open | `prompts/*.txt` |
| Any AI tool | Three style files | `kits/market.css`, `kits/luxury.css`, `kits/operator.css` |
| Future Claude sessions | `team-design-kit` skill: build or extend pages in the same kits | `skills/team-design-kit/SKILL.md` |
| Maintenance | Regenerates kits and prompts after a template change | `export.js` |

**How to use it Monday**

1. Open Template Shelf, choose Weekly scoreboard, keep the Market kit.
2. Set the period. Leave headline and focus blank.
3. Paste the export rows into Your data.
4. Copy prompt, paste into Claude.
5. Read the three-line reply (Gaps, Assumptions, Check) before posting.

## 7. Compliance flags

- **Brand.** The kits are team style built from looks you already use. They are not the corporate brand standard, and they use a text lockup, not a logo. Client-facing pages need brand or broker approval before first use.
- **Fair Housing.** The listing flyer, market card, and pricing page prompts restrict copy to property and market facts and forbid school, safety, and demographic language. A person still reads every output.
- **RESPA.** The buyer roadmap carries option-not-condition, the affiliated business disclosure cue, and no rates. Do not edit those lines out.
- **Price opinions.** The pricing one-pager footer carries "This is a broker price opinion, not an appraisal." Net figures are labeled estimates.
- **Recruiting.** No income or production promises. The three reason tiles hold proof slots, not claims; fill them only with figures recruiting has approved.
- **Recognition card.** Client names, photos, addresses, and sale prices appear only with written client permission.
- **Customer PII.** Pasting an export into the page keeps it in your browser. Pasting the copied prompt into any AI tool sends that data to that tool. Use initials for customers unless the tool is one Redfin has approved for customer data.
- **License.** Nothing was copied from uberdesigner. No template, prompt, or code of theirs was downloaded; the teardown used public marketing, pricing, and license pages only.

## 8. Open questions

1. Which two pages matter most beyond the scoreboard and 1:1 card? That decides what gets tested and refined next.
2. Is there a team Brand & Compliance document or a corporate template the kits should defer to?
3. What goes in the contact line and DRE slot for client pages: yours, or each agent's?
4. Should the shelf read a weekly export directly (drop a CSV, get the page) so the prompt step disappears for the team pages?
5. Do you want the shelf shared with agents so they can produce their own flyers and roadmaps, or kept as a manager tool?

## 9. Sources

- uberdesigner.ai pages read in full on 2026-12-23: `/`, `/pricing`, `/mcp`, `/skill`, `/license`, `/refunds`. Not read: `/library`, `/tools`, individual template pages, the Studio GitHub repository.
- Brand references, read-only: `la-market-visual-kit/references/design-system.md`, `redfin-luxury-closing-graphics/references/design-dna.md`.

**Verification on file**

- All ten templates rendered in all three kits at design size: no overflow, no script errors. Gallery checked at desktop width and 400px phone width with no sideways scroll.
- Blind rebuild, 3 of 10 prompts, each given to a separate AI with no other context and different test data:
  - 3D pipeline board (Market): all six counts and five conversions correct, slab sizes correct, structure and style kept. It also caught that the headline disagreed with the data.
  - Agent 1:1 card (Operator): every number correct; a metric missing from the data showed an em dash and was listed under Gaps. It replaced the agent's name with a finding as the headline, and it carried a sample "gap" line that contradicted the data. Both were prompt defects, fixed the same day: blank fields now say "write from my data," and the headline rule now defers to the structure.
  - Weekly scoreboard (Luxury), run after the fix with headline and focus left blank: every total, change, and agent row correct; it wrote its own headline from the data ("Tours fell to 32; only two agents hit target."), used ▲ for the faster response time, and showed an em dash for the one thing the data did not explain. No sample text leaked.
- Not tested: the other seven prompts; the copy buttons inside the live viewer; printing to paper.
