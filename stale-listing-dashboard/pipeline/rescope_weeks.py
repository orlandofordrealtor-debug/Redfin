#!/usr/bin/env python3
"""
Re-scope earlier weekly KPI docs to a team so the trend board compares like with like after the
listings report changed from market-wide to team-only.

  python3 pipeline/rescope_weeks.py --db data/db/2026-10-07 data/db/2026-10-13 data/db/2026-10-26 \
      --agents data/team/roster-2026-11-29.csv --extra-agents "Erik Miles" --scope "South LA team" [--bump]

For each db folder it recomputes week.json from the listings docs whose agent is in scope, keeps the
original numbers under "marketWide", and writes batches/batch-week.json (a pinned "set" of weeks/<asOf>).
"""
import argparse, csv, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def tier_counts(recs):
    out = {"watch": 0, "stale": 0, "ultra": 0, "extreme": 0, "unknown": 0}
    for r in recs:
        out[r.get("tier") or "unknown"] = out.get(r.get("tier") or "unknown", 0) + 1
    return out


def week_doc(asof, recs, prev):
    stale60 = [r for r in recs if (r.get("dom") or 0) >= 60]
    stale30 = [r for r in recs if (r.get("dom") or 0) >= 30]
    doms = [r["dom"] for r in recs if r.get("dom") is not None]
    ch = {"newStale": 0, "newUltra": 0, "newExtreme": 0, "priceDrops": 0, "added": 0, "gone": 0}
    ids = {r["dealId"] for r in recs}
    for r in recs:
        old = prev.get(r["dealId"])
        if not old:
            ch["added"] += 1; continue
        ot, nt = old.get("tier"), r.get("tier")
        if ot == "watch" and nt == "stale": ch["newStale"] += 1
        if ot in ("watch", "stale") and nt == "ultra": ch["newUltra"] += 1
        if ot != "extreme" and nt == "extreme": ch["newExtreme"] += 1
        if old.get("currentPrice") and r.get("currentPrice") and r["currentPrice"] < old["currentPrice"]: ch["priceDrops"] += 1
    ch["gone"] = sum(1 for k in prev if k not in ids)
    return {"asOf": asof, "active": len(recs), "tiers": tier_counts(recs),
            "stale60": len(stale60), "stale60Pct": round(len(stale60) / max(len(recs), 1) * 100, 1),
            "stale30": len(stale30), "stale30Pct": round(len(stale30) / max(len(recs), 1) * 100, 1),
            "volume": sum(r.get("currentPrice") or 0 for r in recs), "staleVolume": sum(r.get("currentPrice") or 0 for r in stale30),
            "avgDom": round(sum(doms) / max(len(doms), 1), 1), "medianDom": sorted(doms)[len(doms) // 2] if doms else None,
            "priceDrops": sum(1 for r in recs if r.get("priceDrop")), "hot": sum(1 for r in recs if r.get("hotHome")),
            "added": ch["added"] if prev else 0, "gone": ch["gone"], "newStale": ch["newStale"], "newUltra": ch["newUltra"], "newExtreme": ch["newExtreme"], "weekPriceDrops": ch["priceDrops"],
            "agents": len({r.get("agent") for r in recs}),
            "expiring45": sum(1 for r in recs if r.get("daysToExpiration") is not None and 0 <= r["daysToExpiration"] <= 45)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", nargs="+", required=True, help="data/db/<date> folders in chronological order")
    ap.add_argument("--agents", required=True)
    ap.add_argument("--extra-agents", nargs="*", default=[])
    ap.add_argument("--scope", required=True)
    ap.add_argument("--versions", default=os.path.join(ROOT, "data", "db", "versions.json"))
    ap.add_argument("--bump", action="store_true")
    a = ap.parse_args()
    with open(a.agents, newline="", encoding="utf-8-sig") as fh:
        agents = {(r.get("Agent") or r.get("Agent Name") or "").strip() for r in csv.DictReader(fh)}
    agents |= set(a.extra_agents); agents.discard("")
    vers = json.load(open(a.versions)) if os.path.exists(a.versions) else {}
    prev = {}
    for db in a.db:
        recs = []
        for f in os.listdir(os.path.join(db, "listings")):
            d = json.load(open(os.path.join(db, "listings", f)))
            if (d.get("agent") or "") in agents:
                recs.append(d)
        wp = os.path.join(db, "week.json")
        orig = json.load(open(wp))
        asof = orig["asOf"]
        w = week_doc(asof, recs, prev)
        w["scope"] = a.scope
        w["marketWide"] = orig.get("marketWide") or {k: v for k, v in orig.items() if k not in ("marketWide", "scope")}
        json.dump(w, open(wp, "w"), indent=1)
        key = f"weeks/{asof}"
        write = {"op": "set", "collection": "weeks", "doc_id": asof, "file_path": os.path.abspath(wp)}
        if key in vers:
            write["if_version"] = vers[key]
        if a.bump:
            vers[key] = vers.get(key, 0) + 1
        bdir = os.path.join(db, "batches"); os.makedirs(bdir, exist_ok=True)
        json.dump([write], open(os.path.join(bdir, "batch-week.json"), "w"), separators=(",", ":"))
        print(f"{asof}: {w['active']} team listings ({orig.get('active')} market-wide), stale 60+ {w['stale60']} ({w['stale60Pct']}%), tiers {w['tiers']}")
        prev = {r["dealId"]: r for r in recs}
    if a.bump:
        json.dump(vers, open(a.versions, "w"), indent=0, sort_keys=True)


if __name__ == "__main__":
    main()
