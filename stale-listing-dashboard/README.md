# Redfin's Sold Standard

Redfin Powered by Rocket dashboard (the Stale Listing Command Center) for the weekly stale listings hour. It turns the
weekly "active listings" sheet into a tiered, coachable view of every listing,
pulls each property's public Redfin.com page (photos, remarks, price history,
competition), layers on live market context, and produces shareable coaching
output per property.

**Live dashboard:** https://claude.ai/artifact/81ALWMGv7Ku9ATQf1iHA2T

## Tiers

| Tier | Days on market | Posture |
|---|---|---|
| Watch | 1 to 29 | protect the launch window, log traffic weekly |
| Stale | 30 to 59 | diagnose, fix non-price causes, one decisive move before day 60 |
| Ultra Stale | 60 to 89 | second launch: reprice 7 to 10%, new media, financing play |
| Extremely Stale | 90+ | full reset meeting: new band, withdraw and relist, or pause |

## What is in the repo

```
stale-listing-dashboard/
  dashboard.html          the published page (db + Claude + downloads capabilities)
  brand/                  official Redfin Powered by Rocket logo SVGs
  data/
    weekly/<date>.csv     the sheet export for each week
    weekly/openhouse-<date>.csv          trailing-six-month open house sheet (one row per deal)
    weekly/openhouse-events-<date>.csv   optional event-level export (one row per open house: deal id, date, host, host role)
    weekly/exclusives-<date>.csv         private exclusive inventory sheet (address, sqft, beds, baths, price, Redfin URL)
    raw/ea/                              cached city ids and the latest coming-soon crawl (gitignored)
    raw/<dealId>.json     cached Redfin payloads (refetched after 6 days)
    snapshots/<date>.json enriched records for the week
    db/<date>/            documents pushed to the dashboard database
    playbook.json         coaching framework, moves, scripts, stats (sourced)
    market.json           rates, local stats, narrative, talking points (sourced)
  data/team/roster-<date>.csv   the team roster (agent, tenure, team; no contact details) used to scope reports
  data/weekly/launches-<date>.csv       internal Early Access & Coming Soon deal report (launch stages per deal)
  pipeline/
    fetch_listings.py     CSV -> Redfin enrichment -> snapshot (full detail pages; blocked by Redfin since Oct 2026)
    fetch_lite.py         CSV -> geocode -> Redfin map search (facts, remarks, photos, comps) -> snapshot; use while detail pages answer 403
    sheet_snapshot.py     CSV -> snapshot with sheet fields only (backfill weeks, no Redfin calls)
    launches.py           launch report -> launches/ docs + launchweeks/ rollup (exclusive -> Early Access -> coming soon -> live)
    rescope_weeks.py      recompute earlier weeks/<date> docs for a team roster after the report changed scope
    seed_db.py            snapshot -> db documents + manifest (with week-over-week history)
    openhouse.py          open house sheet (+ optional event export) -> openhouses/ docs + weekly rollup
    early_access.py       exclusive sheet + Redfin.com coming-soon crawl -> earlyaccess/ docs + weekly rollup
    pin_batches.py        adds version pins to push batches (data/db/versions.json)
    refetch_photos.py     re-pulls thin photo sets (Redfin CDN index patterns differ by data source) into photos/ docs
    autopsy.py            per-listing market-position dossier -> autopsies/ docs (area 2 mi, direct comps, substitutes, solds, pricing paths, traffic, gaps);
                          --exclusives builds pre-launch checks for private exclusives as autopsies/ea-<propertyId>; --merge-narratives adds Claude's written read
    roster.py             roster CSV -> roster/current document (agent, team, tenure, area, market) for the Command center's team and agent filters
```

## Report scope (since November 2026)

The Listing Details export now covers the South LA team only (about 55 listings, 21 agents) instead of the whole
market. `seed_db.py --scope "South LA team" --scope-agents data/team/roster-<date>.csv` marks earlier listings by
other agents as "outside the report scope" (not "gone"), compares week over week on the same scope, and stamps
`scope` on the week and meta docs. The October weeks were re-scoped to the team with `rescope_weeks.py`; their
market-wide numbers are kept under `marketWide` in each week doc.

## Weekly cycle

1. Export the sheet as CSV into `data/weekly/<date>.csv` (or upload it in the
   dashboard's Weekly upload tab, which updates tiers and history immediately).
2. Enrich: `python3 pipeline/fetch_listings.py --csv data/weekly/<date>.csv --asof <date> --refresh-core`
   (re-pulls price, photos count, remarks and history for every listing; comps and photo sets refresh after 6 days).
   While Redfin's detail endpoints answer 403, use `python3 pipeline/fetch_lite.py --csv data/weekly/<date>.csv --asof <date>`
   instead (Census geocode, map search for facts/remarks/photo count, CDN photos, radius comps); listings the map
   search cannot find keep last week's Redfin block through seed_db's carry-forward.
3. Build docs: `python3 pipeline/seed_db.py --snapshot data/snapshots/<date>.json --prev-db data/db/<previous date> --scope "South LA team" --scope-agents data/team/roster-<date>.csv`
   (writes batches/batch-gone*.json for listings that left or fell outside the scope; run `pin_batches.py` before pushing)
4. Push `data/db/<date>/manifest.json` to the artifact database (Claude does this
   with the ArtifactData batch tool, 50 documents per call).
5. Refresh `data/market.json` rates and stats; it is pushed as `market/current`.
5b. Roster: when the roster changes, `python3 pipeline/roster.py --roster data/team/roster-<date>.csv --asof <date> --extra "Name=Team"`
   and push `data/db/<date>/roster.json` as `roster/current` (sheet agents missing from the roster show as "Not on roster").
6. Open houses: save the trailing-six-month sheet as `data/weekly/openhouse-<date>.csv`
   (and the event-level export as `openhouse-events-<date>.csv` when available), then
   `python3 pipeline/openhouse.py --csv data/weekly/openhouse-<date>.csv --db data/db/<date> [--events ...]`
   and push `batches/batch-oh*.json`; run again with `--bump` after the push to record versions.

7. Early Access: save the exclusive sheet as `data/weekly/exclusives-<date>.csv`, then
   `python3 pipeline/early_access.py --exclusives data/weekly/exclusives-<date>.csv --db data/db/<date> --prev-db data/db/<previous date>`
   (crawls Redfin.com coming soon across the LA market's cities, checks each exclusive against Redfin.com,
   carries first-seen dates forward) and push `batches/batch-ea*.json`; `--bump` after the push.
   A mid-week run on Wednesday keeps the 21-day coming-soon clock current (`--no-photos` is faster).
   The city map in data/raw/ea/cities.json is rebuilt by crawling Redfin city pages when the autocomplete endpoint is blocked.
8. Launch pipeline: save the "Early Access & Coming Soon" deal report as `data/weekly/launches-<date>.csv`, then
   `python3 pipeline/launches.py --csv data/weekly/launches-<date>.csv --db data/db/<date>` and push `batches/batch-ln*.json`;
   `pin_batches.py --bump` records the versions (it covers listing, removal, open house and launch batches; Early Access batches are bumped by `early_access.py --bump`).
9. Open house events: the event-level export (one row per open house) is cleaned to `data/weekly/openhouse-events-<date>.csv`
   (Deal ID, Open House Date, Host, Host Role, Sign Ins, Estimated OH Costs, ...) and passed with `--events`; only events in
   the trailing six months before the sheet date are attached, and paid opens come from associate-hosted events.

10. Autopsies: `python3 pipeline/autopsy.py --db data/db/<date> --coaching-dir <export of live coaching docs>` computes the dossier for every
    active listing: active, pending (status 130) and 90-day sold homes within two miles, the ranked position set, monthly sold trend,
    pricing paths and gaps (map-search results cache in `data/raw/autopsy/`); `--exclusives` adds the pre-launch position checks. Claude then reviews
    the photo contact sheets for every 60+ listing and writes the narratives (headline, verdict, photo read, why stuck, Socratic questions,
    ranked moves, seller version, asks) to `data/narratives/<date>.json`, merged with `--merge-narratives`; push `batches/batch-ax*.json`
    (new docs unpinned, existing ones pinned from versions.json) and bump with `--bump`.
11. Deliverables: on the page, the Deliverables tab builds one weekly brief per agent (HTML email with tier track, price band map, ladder,
    sold trend, pricing paths, cost of waiting, moves and questions; Slack post with text scorecards; PDF with one section per listing), seller packs per stale
    listing (plain-English email, text, one-pager PDF), the pre-launch exclusive briefs and the team brief, all from live data. Orlando
    approves each packet; Claude creates the Gmail drafts and Slack DMs (Orlando copied) and marks them sent, which writes `comms/` docs.
    Wednesday: the Routine tab lists agents with 60+ listings and no feedback logged, with a nudge to copy.

Sending Claude the new sheet links (listings + open houses + exclusives, Sundays) runs steps 1 to 11.

## Command center (the Agents tab)

The sales manager's view. A left rail filters everything on the page by team (from the roster), agent, tier,
city, price band and primary issue; clicking a leaderboard row drills into one agent. The page then shows:
KPI tiles with deltas and sparklines (team rollups from `weeks/` when unfiltered, each listing's own `history[]`
when filtered), a market strip (rate, share of comparable homes in escrow, sold $/sf trend, our $/sf and DOM
against the area), an embedded Leaflet map of the listings (OpenStreetMap tiles; a schematic SVG map takes over
if tiles cannot load), the tier stack and 60+ listings by city, the agent leaderboard (listings, tier mix,
volume, 60+ count and share, average DOM against the area median, health, priced under or over nearby solds,
dark 60+ listings with no open house in six months, feedback logged, commitments kept, packet status, next move),
charts (listings by agent and tier, DOM vs area, twelve-week active vs 60+ trend, primary issue mix, coaching
funnel), the ranked move queue, and the launch pipeline.

## Database layout

| Collection | Written by | Holds |
|---|---|---|
| `listings/<dealId>` | pipeline, CSV upload | sheet fields, Redfin data, competition, derived gaps, `history[]` |
| `photos/<dealId>` | pipeline | up to 8 thumbnails as data URIs |
| `coaching/<dealId>` | the page | engagement entries, action plan, notes, AI coaching, share-out edits, sent log |
| `meta/current` | pipeline, CSV upload | as-of date, tier counts, week-over-week changes |
| `weeks/<date>` | pipeline | one KPI snapshot per week (active, stale 60+, stale %, tiers, volume, DOM, drops); the Overview builds trailing-four-week trends from these |
| `openhouses/<dealId>` | pipeline | trailing-six-month open house record per deal: opens, norm, price-drop opens, sheet cost, paid (associate) vs agent-hosted opens, commission, spend % of commission, active flag, events[] when the event export is loaded |
| `ohweeks/<date>` | pipeline | one open house rollup per week (opens, paid opens, spend, spend per active listing, high-spend count, by tier); feeds tile trends and the inventory trend table |
| `earlyaccess/<propertyId>` | pipeline | one Early Access home: stage (exclusive, redfin, other, live), badge as Redfin.com shows it, facts, up to 6 photos, days used / left, first seen, buyer-match fingerprint, nearby cities, listing agent when Redfin.com shows one |
| `eaweeks/<date>` | pipeline | weekly Early Access rollup (counts by stage and area, pre-market volume, new this week, gone) |
| `eameta/<propertyId>` | the page | editable listing agent, prompt-copy counts, activity tally (matches, outreach, showings, offers), buyer feedback, activity log |
| `launches/<dealId>` | pipeline | one team launch from the internal Early Access & Coming Soon report: stage dates, current stage, days in stage, pre-market days, usedExclusive / usedEarlyAccess / usedComingSoon, match to the active listing |
| `launchweeks/<date>` | pipeline | weekly launch rollup: pre-market now, adoption shares, median pre-market days, by agent, by month |
| `autopsies/<dealId>` | pipeline + Claude | market-position dossier: subject facts and price history, traffic (opens, showings from feedback), launch path, photo stats, area (2 mi active and 90-day sold medians, months of supply, DOM and $/sf vs area), competition (direct, substitutes, recent solds, rank), pricing paths, market (rate, payment, buying power), cost of waiting, gaps, and Claude's `narrative`; `ea-<propertyId>` docs are pre-launch checks for private exclusives |
| `coaching/<dealId>.feedback` | the page | structured agent feedback: showings (30 d, since list), views, saves, buyer-agent / consumer / other-agent feedback, seller stance, agent's read, weekly commitment with status and history |
| `comms/<week>_<kind>_<key>` | the page | deliverables log: agent packets and seller packs with status (draft, approved, sent), approver, channels, timestamps |
| `roster/current` | pipeline | the team roster: agent, team, tenure, business area and market; drives the Command center's Team filter and leaderboard columns |
| `market/current` | Claude | rates, stats, narrative, talking points |
| `playbook/current` | Claude | moves, diagnostics, tier plays, pricing rules, scripts, stats |


## Model assumptions (editable in the page under ⚙ Assumptions)

30-year rate (defaults to the market doc), 20% down, carrying cost 1.8%/yr,
market drift -0.4%/mo, stale discounts 1.5 / 3 / 5% by tier, reprice urgency
premium 0.5%, closing costs 6%. These drive the pricing paths and the cost of
waiting projection. They are planning estimates, not appraisals.

Open house assumptions: norm 4 opens per listing, associate host rate $165 per
open (only associates are paid; the sheet's cost ÷ $165 estimates paid opens until
the event-level export supplies hosts), and the high-spend alert at 10% of the
Redfin commission.

## Open houses

The sheet lists every deal that passed the open house norm in the trailing six
months, active or not, matched to listings by Deal ID. The Overview carries the
executive view (red outliers first, four tiles with hover drill-downs, spend by
tier, time on market vs profitability, three to five direct reads); the Open
Houses tab holds the full breakdown (filters, charts, by-agent and by-listing
tables with deal-room and Redfin links); every listing page shows a header badge
with a hover popup plus an Open houses card, and the diagnosis, health score,
listing filters and Studio agent sections pick up the alerts (spend at or above
the threshold, past the norm, associate-hosted only, listed more than once, 60+
days with no record).

## Early Access

Two kinds of pre-market inventory under one banner. Private exclusives come from the
internal sheet and are matched to Redfin.com by property id: Redfin.com wins, so a home
that shows as an active MLS listing (or matches the week's active sheet) graduates out
of Early Access and its listing page carries the history. Coming-soon homes are crawled
from Redfin.com city by city; Redfin's own carry the red REDFIN COMING SOON badge and
count as exclusive inventory, other brokerages' coming-soon listings sit in a collapsed
list for buyer-side awareness. Each card shows the badge, photos where Redfin has them,
facts, the 21-day clock (green 0 to 7 days used, amber 8 to 14, red 15 to 21) or days in
Early Access for exclusives, an editable listing agent, a buyer-match fingerprint (price
minus 10% to plus 5%, one fewer bed and bath, the city plus nearby cities, type, features
from the remarks), links, and a prompt panel: Ava prompts to find matches, draft outreach,
work the listing agent's own list, a Slack team broadcast, and ready-to-send text and
email. Copies and logged activity (matches, outreach, showings, offers, feedback) are
saved per home so the team can see traction before launch. The page generates the weekly
Slack post, email digest, printable one-pager and an .xlsx for Google Sheets.

`eaScope({stage, area, agents:[...]})` is the Early Access entry point and
`ohScope({agents:[...], status:"active"|"inactive"})` is the single entry point
every open house view uses, so a team-scoped coaching dashboard can reuse the
same functions, filters and insights by passing its agent list.
