---
name: team-design-kit
description: "Builds any team or client page in Orlando's house styles using the Template Shelf kits, structure specs, and design rules. Use when asked to 'make this look like the shelf', 'build a one-pager', 'weekly scoreboard graphic', '1:1 card', 'agenda', 'recognition card', 'pipeline board', 'pricing one-pager', 'buyer roadmap', 'market card', 'listing flyer', 'recruiting one-pager', or to add a new template to the shelf. Not for the monthly market kit (use la-market-visual-kit) or 9:16 closing campaigns (use redfin-luxury-closing-graphics)."
version: 0.1.0
owner: Orlando Jimenez-Ford
client_facing: true
---

# /team-design-kit — a finished, on-brand page from pasted data

## Outcome
One fixed-size HTML page (artifact or file) in the Market, Luxury, or Operator kit, filled only with the data Orlando supplied, plus a Gaps / Assumptions / Check list.

## Trigger / Not for
- Use when: Orlando pastes a Template Shelf prompt, names one of the ten templates, asks for a new page "in the kit", or asks to add or change a shelf template.
- Not for: monthly market report kits (`la-market-visual-kit`), Just Closed 9:16 campaigns (`redfin-luxury-closing-graphics`), interactive dashboards (Scoreboard Studio).

## Inputs
| Input | Required | Where it comes from | Default |
|---|---|---|---|
| Template | Yes | Named by Orlando or implied by the data | Closest of the ten in `rea/drops/2026-12-23-uberdesigner/prompts/` |
| Kit | No | Orlando | Market for team and client pages, Luxury for listings and closings, Operator for internal dashboards |
| Data | Yes | Pasted export, screenshot, or notes | None. Missing values show an em dash and are listed under Gaps |
| Team details | No | `GLOBAL_FIELDS` in `shelf-core.js` | Brand line, Los Angeles, Orlando Jimenez-Ford, contact slot |

Ask at most one question, and only if the template cannot be inferred.

## Hard rules (compliance + brand)
- Source of truth: `rea/drops/2026-12-23-uberdesigner/template-shelf/shelf-core.js` (kits, base CSS, ten templates, house rules). Style files alone: `rea/drops/2026-12-23-uberdesigner/kits/*.css`.
- Use the kit's style file verbatim. One accent. Display face for headline and numerals only. No third typeface, no gradients, shadows, glows, emoji, or stock icons.
- The headline states a finding in ten words or fewer.
- Sample content in a template is never data. Every name and number comes from what Orlando supplied, echoed exactly.
- The kits are team style. They are not the corporate brand standard and use a text lockup only. Never recreate a logo.
- Fair Housing: property and market facts only. No school, safety, or demographic language.
- Rocket is an option, never a condition. No rates, payments, or approval promises. Cue the affiliated business disclosure on client pages that mention it.
- Any price opinion carries "This is a broker price opinion, not an appraisal."
- Client-facing pages are drafts for a person to review and send, and need brand or broker approval before first use.
- Recruiting pages: no income or production promises; employment terms only as written by recruiting or HR.

## Procedure
1. Read `shelf-core.js` for the template's `spec`, `compliance`, `css`, and `html()`. The structure and class names are the contract.
2. Fill from the supplied data only. Recompute nothing the data does not support.
3. Keep the fixed design size. If content overflows its slot, cut words; never shrink type below 10.5px.
4. For a new template: add one entry to `T` in `shelf-core.js` (id, name, cat, w, h, audience, purpose, fields, dataHint, spec, compliance, css, html), run `node export.js`, render all three kits and confirm nothing overflows, then republish the Template Shelf artifact.

## Output contract
- The page, as an artifact or an `.html` file beside the request.
- Reply with: **Gaps** (every value not supplied), **Assumptions**, **Check before sharing** (one item).
- When a shelf template changes: updated `shelf-core.js`, regenerated `kits/` and `prompts/`, artifact republished.

## Quality checklist + score
- [ ] Every number traces to the supplied data
- [ ] Headline is a finding
- [ ] Nothing overflows at the fixed size in the chosen kit
- [ ] Template compliance lines are present on the page
- [ ] Gaps list is not empty unless every slot was supplied
100% ship · 80–99% fix and ship · 50–79% rework · <50% restart

## Completion report
State Full, Partial/blocked, or Instructions only. List the data source and its date, files written, and Gaps & Caveats.
