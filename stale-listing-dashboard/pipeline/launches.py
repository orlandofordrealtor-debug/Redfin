#!/usr/bin/env python3
"""
Launch pipeline: the team's own listings moving through Private Exclusive -> Redfin Early Access ->
MLS Coming Soon -> public launch (the internal "Early Access & Coming Soon" deal report).

  python3 pipeline/launches.py --csv data/weekly/launches-<date>.csv --db data/db/<date> [--bump]

Input columns (year-to-date, one row per deal):
  Deal Id, Full Address, Agent Name, Listing Type, Exclusive Start Dt, Redfin Early Access Dt,
  MLS Coming Soon Dt, Redfin Launch Date, Public Launch Dt

Writes data/db/<date>/launches/<dealId>.json, launchweek.json (-> launchweeks/<asOf>), launch-manifest.json
and batches/batch-ln*.json (pinned from data/db/versions.json; --bump records the pushed versions).
"""
import argparse, csv, datetime as dt, glob, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STAGES = ["exclusive", "earlyaccess", "comingsoon", "live"]
STAGE_LABEL = {"exclusive": "Private exclusive", "earlyaccess": "Redfin Early Access", "comingsoon": "MLS coming soon", "live": "Live on the MLS"}


def pdate(s):
    s = (s or "").strip()
    if not s:
        return None
    for fmt in ("%Y-%m-%d", "%m/%d/%Y", "%m/%d/%y"):
        try:
            return dt.datetime.strptime(s[:10] if fmt == "%Y-%m-%d" else s, fmt).date()
        except ValueError:
            pass
    return None


def norm_key(k):
    return re.sub(r"[^a-z0-9]", "", (k or "").lower())


def split_address(full):
    parts = [p.strip() for p in (full or "").split(",")]
    street = parts[0] if parts else ""
    city = parts[1] if len(parts) > 1 else ""
    m = re.search(r"\b(9\d{4})\b", full or "")
    return street, city, (m.group(1) if m else "")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", required=True)
    ap.add_argument("--db", required=True)
    ap.add_argument("--versions", default=os.path.join(ROOT, "data", "db", "versions.json"))
    ap.add_argument("--bump", action="store_true")
    a = ap.parse_args()

    meta = json.load(open(os.path.join(a.db, "meta.json")))
    asof = meta["asOf"]
    today = dt.date.fromisoformat(asof)
    listings = {}
    for f in os.listdir(os.path.join(a.db, "listings")):
        d = json.load(open(os.path.join(a.db, "listings", f)))
        listings[str(d["dealId"])] = d

    with open(a.csv, newline="", encoding="utf-8-sig") as f:
        rd = csv.DictReader(f)
        cols = {norm_key(c): c for c in rd.fieldnames or []}
        g = lambda r, k: (r.get(cols.get(k, ""), "") or "").strip()
        rows = list(rd)
    docs = {}
    for r in rows:
        did = g(r, "dealid")
        if not did:
            continue
        full = g(r, "fulladdress")
        street, city, zc = split_address(full)
        d = {
            "dealId": did, "asOf": asof, "address": street, "city": city, "zip": zc, "fullAddress": full,
            "agent": g(r, "agentname"), "listingType": g(r, "listingtype"),
            "dealUrl": f"https://www.redfin.com/tools/new/deals/sell/{did}",
            "dates": {"exclusiveStart": g(r, "exclusivestartdt") or None, "earlyAccess": g(r, "redfinearlyaccessdt") or None,
                      "mlsComingSoon": g(r, "mlscomingsoondt") or None, "redfinLaunch": g(r, "redfinlaunchdate") or None,
                      "publicLaunch": g(r, "publiclaunchdt") or None},
        }
        ex, ea, cs, rl, pl = (pdate(d["dates"][k]) for k in ("exclusiveStart", "earlyAccess", "mlsComingSoon", "redfinLaunch", "publicLaunch"))
        # current stage: the latest milestone on or before the as-of date wins
        stage = None
        if pl and pl <= today:
            stage, since = "live", pl
        elif cs and cs <= today:
            stage, since = "comingsoon", cs
        elif ea and ea <= today:
            stage, since = "earlyaccess", ea
        elif ex and ex <= today:
            stage, since = "exclusive", ex
        elif rl and rl <= today:
            stage, since = "live", rl
        else:
            stage, since = "scheduled", min([x for x in (ex, ea, cs, rl, pl) if x] or [today])
        d["stage"] = stage
        d["stageLabel"] = STAGE_LABEL.get(stage, "Scheduled")
        d["stageSince"] = since.isoformat()
        d["daysInStage"] = (today - since).days if since <= today else -(since - today).days
        first = min([x for x in (ex, ea, cs) if x] or [rl or pl or today])
        d["firstVisible"] = first.isoformat()
        d["usedExclusive"] = bool(ex)
        d["usedEarlyAccess"] = bool(ea)
        d["usedComingSoon"] = bool(cs)
        d["preMarketDays"] = ((pl or today) - first).days if (ex or ea or cs) else 0
        d["exclusiveDays"] = ((ea or cs or pl or today) - ex).days if ex else 0
        d["earlyAccessDays"] = ((cs or pl or today) - ea).days if ea else 0
        d["comingSoonDays"] = ((pl or today) - cs).days if cs else 0
        d["launchMonth"] = (pl or rl or first).isoformat()[:7]
        L = listings.get(did)
        d["active"] = bool(L)
        if L:
            d["dom"] = L.get("dom"); d["tier"] = L.get("tier"); d["currentPrice"] = L.get("currentPrice"); d["listingAgent"] = L.get("agent")
            d["redfinUrl"] = (L.get("redfin") or {}).get("url")
        docs[did] = d

    out_dir = os.path.join(a.db, "launches")
    if os.path.isdir(out_dir):
        for f in glob.glob(os.path.join(out_dir, "*.json")):
            os.remove(f)
    os.makedirs(out_dir, exist_ok=True)
    manifest = []
    for did, d in docs.items():
        json.dump(d, open(os.path.join(out_dir, f"{did}.json"), "w"))
        manifest.append({"collection": "launches", "doc_id": did, "file": f"launches/{did}.json"})

    # weekly rollup
    arr = list(docs.values())
    pre = [d for d in arr if d["stage"] in ("exclusive", "earlyaccess", "comingsoon")]
    launched = [d for d in arr if d["stage"] == "live"]
    d30 = today - dt.timedelta(days=30); d90 = today - dt.timedelta(days=90)
    recent30 = [d for d in launched if pdate(d["dates"]["publicLaunch"] or d["dates"]["redfinLaunch"]) and pdate(d["dates"]["publicLaunch"] or d["dates"]["redfinLaunch"]) >= d30]
    recent90 = [d for d in launched if pdate(d["dates"]["publicLaunch"] or d["dates"]["redfinLaunch"]) and pdate(d["dates"]["publicLaunch"] or d["dates"]["redfinLaunch"]) >= d90]
    def share(xs, key):
        return round(sum(1 for x in xs if x[key]) / len(xs) * 100, 1) if xs else 0
    def median(vals):
        vals = sorted(vals); return vals[len(vals) // 2] if vals else None
    by_agent = {}
    for d in arr:
        b = by_agent.setdefault(d["agent"], {"agent": d["agent"], "launches": 0, "exclusive": 0, "earlyAccess": 0, "comingSoon": 0, "preMarketNow": 0, "preMarketDays": [], "active": 0})
        b["launches"] += 1; b["exclusive"] += int(d["usedExclusive"]); b["earlyAccess"] += int(d["usedEarlyAccess"]); b["comingSoon"] += int(d["usedComingSoon"])
        b["preMarketNow"] += int(d["stage"] in ("exclusive", "earlyaccess", "comingsoon")); b["active"] += int(d["active"])
        if d["usedExclusive"] or d["usedEarlyAccess"] or d["usedComingSoon"]:
            b["preMarketDays"].append(d["preMarketDays"])
    for b in by_agent.values():
        b["medianPreMarketDays"] = median(b["preMarketDays"]); b["preMarketShare"] = round(sum(1 for x in arr if x["agent"] == b["agent"] and (x["usedExclusive"] or x["usedEarlyAccess"] or x["usedComingSoon"])) / max(b["launches"], 1) * 100, 1)
        del b["preMarketDays"]
    by_month = {}
    for d in arr:
        m = by_month.setdefault(d["launchMonth"], {"launches": 0, "exclusive": 0, "earlyAccess": 0, "comingSoon": 0})
        m["launches"] += 1; m["exclusive"] += int(d["usedExclusive"]); m["earlyAccess"] += int(d["usedEarlyAccess"]); m["comingSoon"] += int(d["usedComingSoon"])
    week = {
        "asOf": asof, "total": len(arr), "live": len(launched), "preMarketNow": len(pre),
        "byStage": {s: sum(1 for d in arr if d["stage"] == s) for s in STAGES + ["scheduled"]},
        "usedExclusivePct": share(arr, "usedExclusive"), "usedEarlyAccessPct": share(arr, "usedEarlyAccess"), "usedComingSoonPct": share(arr, "usedComingSoon"),
        "anyPreMarketPct": round(sum(1 for d in arr if d["usedExclusive"] or d["usedEarlyAccess"] or d["usedComingSoon"]) / max(len(arr), 1) * 100, 1),
        "medianPreMarketDays": median([d["preMarketDays"] for d in arr if d["usedExclusive"] or d["usedEarlyAccess"] or d["usedComingSoon"]]),
        "medianExclusiveDays": median([d["exclusiveDays"] for d in arr if d["usedExclusive"]]),
        "medianEarlyAccessDays": median([d["earlyAccessDays"] for d in arr if d["usedEarlyAccess"]]),
        "launched30": len(recent30), "launched90": len(recent90),
        "launched90PreMarketPct": round(sum(1 for d in recent90 if d["usedExclusive"] or d["usedEarlyAccess"] or d["usedComingSoon"]) / max(len(recent90), 1) * 100, 1),
        "preMarketIds": [d["dealId"] for d in pre], "byAgent": sorted(by_agent.values(), key=lambda b: -b["launches"]), "byMonth": dict(sorted(by_month.items())),
        "activeMatched": sum(1 for d in arr if d["active"]), "activeListings": len(listings),
        "activeWithoutLaunchRow": [did for did in listings if did not in docs],
    }
    json.dump(week, open(os.path.join(a.db, "launchweek.json"), "w"), indent=1)
    manifest.append({"collection": "launchweeks", "doc_id": asof, "file": "launchweek.json"})
    json.dump(manifest, open(os.path.join(a.db, "launch-manifest.json"), "w"), indent=1)

    # batches
    vers = json.load(open(a.versions)) if os.path.exists(a.versions) else {}
    writes = []
    for m_ in manifest:
        w = {"op": "set", "collection": m_["collection"], "doc_id": m_["doc_id"], "file_path": os.path.abspath(os.path.join(a.db, m_["file"]))}
        key = f'{w["collection"]}/{w["doc_id"]}'
        if key in vers:
            w["if_version"] = vers[key]
        if a.bump:
            vers[key] = vers.get(key, 0) + 1
        writes.append(w)
    # deals that dropped out of the report since the last push (the page shows every launches doc)
    current = set(docs)
    dels = [{"op": "delete", "collection": "launches", "doc_id": k.split("/", 1)[1], "if_version": v}
            for k, v in list(vers.items()) if k.startswith("launches/") and k.split("/", 1)[1] not in current]
    if a.bump:
        for d in dels:
            vers.pop(f"launches/{d['doc_id']}", None)
    bdir = os.path.join(a.db, "batches"); os.makedirs(bdir, exist_ok=True)
    for f in glob.glob(os.path.join(bdir, "batch-ln*.json")):
        os.remove(f)
    chunks = [writes[i:i + 50] for i in range(0, len(writes), 50)] + [dels[i:i + 50] for i in range(0, len(dels), 50)]
    for i, b in enumerate(chunks):
        json.dump(b, open(os.path.join(bdir, f"batch-ln{i:02d}.json"), "w"), separators=(",", ":"))
    if a.bump:
        json.dump(vers, open(a.versions, "w"), indent=0, sort_keys=True)
    print(f"{len(arr)} launch docs: {len(pre)} pre-market now ({week['byStage']}), {len(launched)} live, {week['anyPreMarketPct']}% used a pre-market stage, "
          f"median pre-market days {week['medianPreMarketDays']}; {len(recent30)} launched in 30 days; {(len(writes) + 49) // 50} batch file(s){' (versions bumped)' if a.bump else ''}")


if __name__ == "__main__":
    main()
