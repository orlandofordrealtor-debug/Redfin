"""Re-download listing photos for docs whose photo set is thin.

Redfin's CDN names photos inconsistently per data source
(genMid.<mls>_<i>_0.jpg, genMid.<mls>_<i>.jpg, genMid.<mls>_<i>_1.jpg), so the
first lite run sometimes cached only the lead photo. This script finds each
subject again on the map search (geocode cache + gis poly), tries every known
pattern per index, and rewrites photos/<dealId>.json with up to --limit thumbs.

  python3 pipeline/refetch_photos.py --db data/db/2026-12-05 --min-dom 60 --below 4 --limit 12
"""
import argparse, glob, json, os, sys, time
sys.path.insert(0, os.path.dirname(__file__))
import fetch_lite as fl  # noqa: E402
from fetch_listings import thumb_data_uri  # noqa: E402

PATTERNS = ("{b}/genMid.{m}_{i}_0.jpg", "{b}/genMid.{m}_{i}.jpg", "{b}/genMid.{m}_{i}_1.jpg")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", required=True); ap.add_argument("--min-dom", type=int, default=60)
    ap.add_argument("--below", type=int, default=4); ap.add_argument("--limit", type=int, default=12)
    ap.add_argument("--only", nargs="*")
    a = ap.parse_args()
    done = 0
    for f in sorted(glob.glob(f"{a.db}/listings/*.json")):
        l = json.load(open(f)); did = str(l["dealId"])
        if a.only and did not in a.only: continue
        if (l.get("dom") or 0) < a.min_dom or (l.get("status") or "").startswith("Removed"): continue
        pf = f"{a.db}/photos/{did}.json"
        ph = json.load(open(pf)) if os.path.exists(pf) else {"dealId": did, "asOf": l.get("asOf"), "thumbs": []}
        n_have = len(ph.get("thumbs") or []); total = (l.get("redfin") or {}).get("photoCount") or 0
        if n_have >= a.below or total <= n_have: continue
        try:
            lat, lng, _ = fl.geocode(l["address"], l["city"], "CA", did)
            homes = fl.gis_json(lat, lng, 0.6, 1); h = fl.find_subject(homes, l["address"], l["city"])
        except Exception as e:
            print(did, "lookup failed", str(e)[:60]); continue
        if not h: print(did, "subject not found"); continue
        mls = (h.get("mlsId") or {}).get("value") if isinstance(h.get("mlsId"), dict) else h.get("mlsId")
        ds = h.get("dataSourceId"); n = h.get("numPictures") or total
        if not mls or ds is None: print(did, "no mls id"); continue
        b = f"https://ssl.cdn-redfin.com/photo/{ds}/mbphoto/{str(mls)[-3:]}"
        th = []; misses = 0
        for i in range(min(n, a.limit)):
            t = None
            cands = [f"{b}/genMid.{mls}_0.jpg"] if i == 0 else [p.format(b=b, m=mls, i=i) for p in PATTERNS]
            for u in cands:
                try:
                    t = thumb_data_uri(u, 960 if i == 0 else 480, 70)
                    if t: break
                except Exception:
                    t = None
            if t:
                t["origW"], t["origH"] = t.pop("w", None), t.pop("h", None); th.append(t)
            else:
                misses += 1
                if misses >= 3: break
            time.sleep(0.15)
        if len(th) > n_have:
            ph["thumbs"] = th; ph["asOf"] = l.get("asOf"); ph["mlsId"] = str(mls); ph["dataSourceId"] = ds
            json.dump(ph, open(pf, "w")); done += 1
            print(did, l["address"], f"{n_have} -> {len(th)} of {n}")
        else:
            print(did, l["address"], f"still {n_have} of {n}")
    print("rewrote", done, "photo docs")


if __name__ == "__main__":
    main()
