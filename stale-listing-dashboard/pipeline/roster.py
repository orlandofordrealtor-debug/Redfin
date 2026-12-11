"""Build the roster document the dashboard's Command center uses for team filters.

    python3 pipeline/roster.py --roster data/team/roster-2026-11-29.csv --asof 2026-12-05 \
        [--extra "Erik Miles=South Los Angeles"]

Writes data/db/<asof>/roster.json (document roster/current): agent, team, tenure, business
area and market. No contact details are read or written. Agents on the weekly sheet but not
on the roster show as "Not on roster" in the page unless --extra names their team.
"""
import argparse, csv, json, os, sys

ap = argparse.ArgumentParser()
ap.add_argument("--roster", required=True)
ap.add_argument("--asof", required=True)
ap.add_argument("--extra", action="append", default=[], help='"Agent Name=Team" for sheet agents missing from the roster')
a = ap.parse_args()

agents = []
with open(a.roster, newline="", encoding="utf-8-sig") as f:
    for r in csv.DictReader(f):
        name = (r.get("Agent") or "").strip()
        if not name:
            continue
        agents.append({"name": name, "team": (r.get("Team") or "").strip() or None,
                       "tenure": (r.get("Tenure") or "").strip() or None,
                       "area": (r.get("Business Area") or "").strip() or None,
                       "market": (r.get("Business Market") or "").strip() or None})
for x in a.extra:
    name, _, team = x.partition("=")
    agents.append({"name": name.strip(), "team": team.strip() or None, "tenure": None, "area": None, "market": None, "extra": True})

teams = sorted({x["team"] for x in agents if x["team"]})
doc = {"asOf": a.asof, "source": os.path.basename(a.roster), "teams": teams, "agents": agents}
out = os.path.join("data", "db", a.asof, "roster.json")
os.makedirs(os.path.dirname(out), exist_ok=True)
json.dump(doc, open(out, "w"), indent=1)
print(f"{out}: {len(agents)} agents, {len(teams)} teams: {', '.join(teams)}", file=sys.stderr)
