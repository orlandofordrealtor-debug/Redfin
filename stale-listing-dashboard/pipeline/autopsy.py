"""Listing autopsy: computed market position for every active listing.

Writes data/db/<date>/autopsies/<dealId>.json with the numbers an agent needs to
diagnose a listing against its market: days on market vs the area, price per
square foot vs active and sold peers, direct competition and buyer substitutes,
pricing paths, the open house and launch record, engagement on file, and the
data gaps that the agent must fill. The narrative block (verdict, photo read,
challenges, questions, moves, seller version) is written by Claude afterwards
and merged with --merge-narratives.

  python3 pipeline/autopsy.py --db data/db/2026-12-05 [--min-dom 0] [--refresh]
  python3 pipeline/autopsy.py --db data/db/2026-12-05 --merge-narratives narratives.json --bump

Area statistics come from Redfin's map search (gis-csv) around the listing's
geocode: 2 miles for the area read, 3 miles for buyer substitutes. Results are
cached under data/raw/autopsy/ for the as-of date.
"""
import argparse, csv, datetime as dt, glob, io, json, math, os, statistics, sys, time
sys.path.insert(0, os.path.dirname(__file__))
import fetch_lite as fl  # noqa: E402
from fetch_listings import gis_csv, haversine  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data", "raw", "autopsy")
DEPTH = {"watch": "brief", "stale": "brief", "ultra": "full", "extreme": "full"}


def num(s):
    try:
        return float(str(s).replace(",", "").replace("$", "")) if s not in (None, "") else None
    except ValueError:
        return None


def med(xs):
    xs = [x for x in xs if x is not None]
    return round(statistics.median(xs)) if xs else None


def shape_row(g, lat0, lng0, sold):
    lat, lng = num(g.get("LATITUDE")), num(g.get("LONGITUDE"))
    price, sqft = num(g.get("PRICE")), num(g.get("SQUARE FEET"))
    sd = (g.get("SOLD DATE") or "").strip(); sold_iso = None
    for fmt in ("%B-%d-%Y", "%m/%d/%Y", "%Y-%m-%d"):
        try:
            sold_iso = dt.datetime.strptime(sd, fmt).date().isoformat(); break
        except ValueError:
            pass
    url = g.get("URL (SEE https://www.redfin.com/buy-a-home/comparative-market-analysis FOR INFO ON PRICING)") or g.get("URL")
    return {"address": (g.get("ADDRESS") or "").strip(), "city": g.get("CITY"), "zip": g.get("ZIP OR POSTAL CODE"),
            "price": int(price) if price else None, "sqft": int(sqft) if sqft else None,
            "ppsf": int(num(g.get("$/SQUARE FEET"))) if num(g.get("$/SQUARE FEET")) else (round(price / sqft) if price and sqft else None),
            "beds": num(g.get("BEDS")), "baths": num(g.get("BATHS")), "yearBuilt": int(num(g.get("YEAR BUILT"))) if num(g.get("YEAR BUILT")) else None,
            "dom": int(num(g.get("DAYS ON MARKET"))) if num(g.get("DAYS ON MARKET")) is not None else None,
            "hoa": num(g.get("HOA/MONTH")), "propertyType": g.get("PROPERTY TYPE"), "mlsStatus": g.get("STATUS"),
            "soldDate": sold_iso if sold else None, "url": url, "mls": g.get("MLS#"),
            "lat": lat, "lng": lng, "distance": round(haversine(lat0, lng0, lat, lng), 2) if lat and lng else None,
            "isRedfin": "redfin" in (g.get("SOURCE") or "").lower(), "openHouse": bool((g.get("NEXT OPEN HOUSE START TIME") or "").strip())}


def area_fetch(did, asof, lat, lng, refresh):
    os.makedirs(RAW, exist_ok=True)
    p = os.path.join(RAW, f"{did}-{asof}.json")
    out = json.load(open(p)) if os.path.exists(p) and not refresh else {}
    todo = [k for k in ("active2", "sold2", "active3", "pending2") if k not in out]
    for key in todo:
        miles = 3.0 if key == "active3" else 2.0; sold = 90 if key == "sold2" else None; status = 130 if key == "pending2" else None
        try:
            rows = gis_csv(lat, lng, miles, sold_days=sold, status=status)
            out[key] = [shape_row(r, lat, lng, bool(sold)) for r in rows]
            out.pop(key + "Error", None)
        except Exception as e:  # noqa
            out[key] = None; out[key + "Error"] = str(e)[:80]
        time.sleep(0.4)
    if todo:
        json.dump(out, open(p, "w"))
    return out


def month_buckets(sold, asof):
    """Sold homes grouped into trailing 30-day windows: [0-30, 31-60, 61-90] days before asof."""
    d0 = dt.date.fromisoformat(asof); out = []
    for i, (lo, hi) in enumerate(((0, 30), (31, 60), (61, 90))):
        rows = []
        for x in sold:
            if not x.get("soldDate"):
                continue
            age = (d0 - dt.date.fromisoformat(x["soldDate"])).days
            if lo <= age <= hi:
                rows.append(x)
        out.append({"window": f"{lo}-{hi}d", "label": ["Last 30 days", "31 to 60 days ago", "61 to 90 days ago"][i], "count": len(rows),
                    "medianPpsf": med([x["ppsf"] for x in rows]), "medianPrice": med([x["price"] for x in rows]), "medianDom": med([x["dom"] for x in rows])})
    return out


def position_rows(subject, direct, pendings, solds):
    """One ranked list for the ladder and band map: subject, direct actives, pendings and solds, sorted by price."""
    rows = [{"kind": "subject", **subject}]
    rows += [{"kind": "active", "address": x["address"], "city": x.get("city"), "price": x["price"], "ppsf": x.get("ppsf"), "sqft": x.get("sqft"), "beds": x.get("beds"), "dom": x.get("dom"), "distance": x.get("distance"), "url": x.get("url")} for x in direct]
    rows += [{"kind": "pending", "address": x["address"], "city": x.get("city"), "price": x["price"], "ppsf": x.get("ppsf"), "sqft": x.get("sqft"), "beds": x.get("beds"), "dom": x.get("dom"), "distance": x.get("distance"), "url": x.get("url"), "status": x.get("mlsStatus")} for x in pendings]
    rows += [{"kind": "sold", "address": x["address"], "city": x.get("city"), "price": x["price"], "ppsf": x.get("ppsf"), "sqft": x.get("sqft"), "beds": x.get("beds"), "dom": x.get("dom"), "distance": x.get("distance"), "url": x.get("url"), "soldDate": x.get("soldDate")} for x in solds]
    rows.sort(key=lambda r: (r.get("price") or 0), reverse=True)
    for i, r in enumerate(rows):
        r["rank"] = i + 1
    return rows


def same_type(a, b):
    a, b = (a or "").lower(), (b or "").lower()
    if not a or not b:
        return True
    for k in ("single", "condo", "town", "multi", "mobile", "land"):
        if k in a and k in b:
            return True
    return False


def build(l, ph, oh, ln, co, mk, asof, refresh):
    rf = dict(l.get("redfin") or {})
    did = str(l["dealId"]); dom = l.get("dom") or 0
    # Redfin's map payload tags some attached homes as manufactured; correct from the remarks or shared lot
    t0 = (rf.get("propertyTypeName") or "")
    rm = (rf.get("remarks") or "").lower()
    if "mobile" in t0.lower() and ("townho" in rm or "condo" in rm or (rf.get("lotSize") or 0) > 10000):
        rf["propertyTypeName"] = "Townhouse"; rf["typeCorrected"] = True
    price = l.get("currentPrice"); sqft = rf.get("sqft") or rf.get("totalSqft")
    ppsf = round(price / sqft) if price and sqft else rf.get("pricePerSqft")
    # price history from the weekly sheets
    hist = l.get("history") or []
    reductions = []
    for a, b in zip(hist, hist[1:]):
        if a.get("price") and b.get("price") and b["price"] < a["price"]:
            reductions.append({"between": [a["asOf"], b["asOf"]], "from": a["price"], "to": b["price"], "pct": round((b["price"] / a["price"] - 1) * 100, 1)})
    orig = l.get("originalPrice") or price
    doc = {
        "dealId": did, "asOf": asof, "address": l.get("address"), "city": l.get("city"), "zip": l.get("zip") or rf.get("zip"),
        "agent": l.get("agent"), "tier": l.get("tier"), "depth": DEPTH.get(l.get("tier"), "brief"), "status": l.get("status"),
        "dealUrl": l.get("dealUrl"), "redfinUrl": rf.get("url"),
        "subject": {"price": price, "originalPrice": orig, "totalReductionPct": round((price / orig - 1) * 100, 1) if price and orig else 0,
                    "reductions": reductions, "lastReductionDate": l.get("lastReductionDate"), "dom": dom, "listDate": l.get("listDate"),
                    "expirationDate": l.get("expirationDate"), "daysToExpiration": l.get("daysToExpiration"),
                    "beds": rf.get("beds"), "baths": rf.get("baths"), "sqft": sqft, "ppsf": ppsf, "yearBuilt": rf.get("yearBuilt"), "lot": rf.get("lotSize"),
                    "type": rf.get("propertyTypeName"), "estimate": l.get("redfinEstimate") or rf.get("estimate"), "predictedClose": l.get("predictedClose"),
                    "suggestedPrice": l.get("suggestedPrice"), "hot": bool(l.get("hotHome") or rf.get("isHot")), "photoCount": rf.get("photoCount"),
                    "remarksLength": rf.get("remarksLength"), "remarks": (rf.get("remarks") or "")[:600], "listedBy": rf.get("listedBy")},
        "gaps": [],
    }
    if rf.get("typeCorrected"):
        doc["subject"]["typeNote"] = "Redfin's map data tagged this home as manufactured; treated as a townhouse for comparisons."
    if rf.get("source") == "gis-lite" and not rf.get("ok", True):
        doc["gaps"].append("The home does not appear in Redfin's active map search; verify MLS status and syndication.")
    if "reo" in rm and "home savings" in rm:
        doc["gaps"].append("The Redfin record matched for this address carries stale remarks (an old REO note); verify the match and current listing data.")
    # engagement + open houses
    ev = (oh or {}).get("events") or []
    doc["traffic"] = {
        "openHouses6mo": (oh or {}).get("eventOpens") if oh else None, "openHouseSignIns": (oh or {}).get("eventSignIns") if oh else None,
        "openHouseCost": (oh or {}).get("eventCost") if oh else None, "lastOpenHouse": (oh or {}).get("lastOpen") if oh else None,
        "openHouseEvents": [{"date": e.get("date"), "host": e.get("host"), "role": e.get("role"), "signIns": e.get("signIns"), "cost": e.get("cost")} for e in ev][-8:],
        "nextOpenHouseOnRedfin": bool(rf.get("hasOpenHouse")), "hotHome": doc["subject"]["hot"],
        "views": (co or {}).get("views"), "saves": (co or {}).get("saves"), "showings": (co or {}).get("showings"), "showingsSource": "agent" if (co or {}).get("showings") is not None else None,
        "buyerFeedback": (co or {}).get("buyerFeedback"), "sellerStance": (co or {}).get("sellerStance"),
    }
    if not oh:
        doc["gaps"].append("No open house on record in the last six months.")
    if doc["traffic"]["showings"] is None:
        doc["gaps"].append("Showing count is not on file. Agent to enter showings since list date and last 30 days.")
    if doc["traffic"]["views"] is None:
        doc["gaps"].append("Redfin page views and saves are not available to the pipeline. Agent to pull them from the listing's Owner Dashboard.")
    if not doc["traffic"]["buyerFeedback"]:
        doc["gaps"].append("No buyer-agent or consumer feedback logged.")
    # launch path
    if ln:
        doc["launch"] = {"stage": ln.get("stage"), "preMarketDays": ln.get("preMarketDays"), "usedExclusive": ln.get("usedExclusive"), "usedEarlyAccess": ln.get("usedEarlyAccess"), "usedComingSoon": ln.get("usedComingSoon"), "dates": ln.get("dates")}
    else:
        doc["launch"] = None
    # photos
    th = (ph or {}).get("thumbs") or []
    if th:
        doc["photos"] = {"onRedfin": rf.get("photoCount"), "reviewed": len(th), "meanBrightness": round(statistics.mean(t.get("brightness", 0) for t in th)),
                         "darkShare": round(statistics.mean(t.get("darkShare", 0) for t in th), 2), "lowRes": sum(1 for t in th if (t.get("origW") or 9999) < 700),
                         "leadWidth": th[0].get("origW")}
    else:
        doc["photos"] = {"onRedfin": rf.get("photoCount"), "reviewed": 0}
        doc["gaps"].append("No photos could be pulled from Redfin for review." if not rf.get("photoCount") else "Photos were not cached for review.")
    # area + competition
    lat, lng = rf.get("lat"), rf.get("lng")
    if (lat is None or lng is None) and l.get("address") and l.get("city") and l["address"] not in ("-", ""):
        try:
            lat, lng, _ = fl.geocode(l["address"], l["city"], "CA", did)
        except Exception:
            lat = lng = None
    doc["area"] = None; doc["competition"] = None
    if lat and lng:
        A = area_fetch(did, asof, lat, lng, refresh)
        act = [x for x in (A.get("active2") or []) if same_type(x.get("propertyType"), doc["subject"]["type"]) and x.get("price")]
        act = [x for x in act if not (x["address"].lower().split(" unit")[0].split(" #")[0] == (l.get("address") or "").lower().split(" unit")[0].split(" #")[0] and (x.get("sqft") == sqft or not sqft))]
        sold = [x for x in (A.get("sold2") or []) if same_type(x.get("propertyType"), doc["subject"]["type"]) and x.get("price")]
        act3 = [x for x in (A.get("active3") or []) if x.get("price")]
        pend = [x for x in (A.get("pending2") or []) if same_type(x.get("propertyType"), doc["subject"]["type"]) and x.get("price")]
        a_dom = med([x["dom"] for x in act]); a_ppsf = med([x["ppsf"] for x in act]); s_ppsf = med([x["ppsf"] for x in sold])
        sold_per_month = len(sold) / 3 if sold else 0
        doc["area"] = {
            "pendingCount": len(pend), "pendingMedianPrice": med([x["price"] for x in pend]), "pendingMedianPpsf": med([x["ppsf"] for x in pend]), "pendingMedianDom": med([x["dom"] for x in pend]),
            "absorption": round(len(pend) / (len(pend) + len(act)) * 100) if (pend or act) else None,
            "soldByMonth": month_buckets(sold, asof),
            "miles": 2, "activeCount": len(act), "activeMedianDom": a_dom, "activeMedianPpsf": a_ppsf, "activeMedianPrice": med([x["price"] for x in act]),
            "newLast14": sum(1 for x in act if (x.get("dom") or 999) <= 14), "activeOver60": sum(1 for x in act if (x.get("dom") or 0) >= 60),
            "sold90Count": len(sold), "soldMedianPpsf": s_ppsf, "soldMedianPrice": med([x["price"] for x in sold]),
            "soldMedianDom": med([x["dom"] for x in sold]), "monthsOfSupply": round(len(act) / sold_per_month, 1) if sold_per_month else None,
            "domVsArea": round(dom / a_dom, 1) if a_dom else None, "ppsfVsActivePct": round((ppsf / a_ppsf - 1) * 100, 1) if ppsf and a_ppsf else None,
            "ppsfVsSoldPct": round((ppsf / s_ppsf - 1) * 100, 1) if ppsf and s_ppsf else None,
            "fetchErrors": [k for k in A if k.endswith("Error")],
        }
        if not act and not sold:
            doc["gaps"].append("Redfin map search returned no nearby homes; area statistics unavailable.")
        # direct competition: same type, price within 15%, beds within 1, sorted by closeness of price then distance
        def near(x, band=0.15, bed=1):
            return price and abs(x["price"] / price - 1) <= band and (x.get("beds") is None or doc["subject"]["beds"] is None or abs(x["beds"] - doc["subject"]["beds"]) <= bed)
        direct = sorted([x for x in act if near(x)], key=lambda x: (x.get("distance") or 9, abs(x["price"] - price)))[:8]
        subs = sorted([x for x in act3 if near(x, 0.10, 1) and x["address"] != l.get("address") and x not in direct], key=lambda x: ((x.get("dom") or 999), x["price"]))[:8]
        solds = sorted([x for x in sold if near(x, 0.20, 1)], key=lambda x: (x.get("distance") or 9))[:6]
        pends = sorted([x for x in pend if near(x, 0.20, 1)], key=lambda x: (x.get("distance") or 9))[:6]
        cheaper = sum(1 for x in direct if x["price"] < price); newer = sum(1 for x in direct if (x.get("dom") or 999) < dom)
        doc["competition"] = {
            "direct": direct, "substitutes": subs, "recentSolds": solds, "pendings": pends,
            "position": position_rows({"address": l.get("address"), "city": l.get("city"), "price": price, "ppsf": ppsf, "sqft": sqft, "beds": doc["subject"]["beds"], "dom": dom, "distance": 0}, direct, pends, solds),
            "directCount": len(direct), "cheaperThanSubject": cheaper, "newerThanSubject": newer,
            "redfinListed": sum(1 for x in direct if x.get("isRedfin")), "withOpenHouse": sum(1 for x in direct if x.get("openHouse")),
            "subjectRankByPpsf": (sorted([x["ppsf"] for x in direct if x.get("ppsf")] + [ppsf], reverse=True).index(ppsf) + 1) if ppsf and direct else None,
            "soldAbsorption90": len(solds),
        }
        # pricing paths
        paths = []
        if s_ppsf and sqft:
            paths.append({"name": "Comp-supported", "price": int(round(s_ppsf * sqft, -3)), "basis": f"Sold median ${s_ppsf}/sf within 2 miles, last 90 days, times {sqft:,} sf"})
        if direct:
            low = min(x["price"] for x in direct)
            paths.append({"name": "Re-rank", "price": int(round(low * 0.99, -3)), "basis": f"Just under the cheapest direct competitor (${low:,}) so the home is the value pick of its set"})
        est = doc["subject"]["estimate"] or doc["subject"]["predictedClose"]
        if est:
            paths.append({"name": "Estimate", "price": int(round(est, -3)), "basis": "Redfin Estimate or predicted close on the sheet"})
        for p in paths:
            p["changePct"] = round((p["price"] / price - 1) * 100, 1) if price else None
        doc["pricing"] = {"paths": paths}
    else:
        doc["gaps"].append("Address could not be geocoded; no area or competition read.")
        doc["pricing"] = {"paths": []}
    # market context
    r = (mk or {}).get("rates") or {}
    rate = r.get("rate30")
    if rate and price:
        loan = price * 0.8; m = rate / 1200
        pmt = loan * m / (1 - (1 + m) ** -360)
        yr = r.get("rate30_12mo")
        pmt_prev = (loan * (yr / 1200) / (1 - (1 + yr / 1200) ** -360)) if yr else None
        doc["market"] = {"rate30": rate, "rateAsOf": r.get("asOf"), "rate30YearAgo": yr, "paymentAt20Down": round(pmt), "paymentYearAgo": round(pmt_prev) if pmt_prev else None,
                         "buyingPowerLostPct": round((1 - (1 - (1 + m) ** -360) / m / ((1 - (1 + yr / 1200) ** -360) / (yr / 1200))) * 100, 1) if yr else None}
    else:
        doc["market"] = {"rate30": rate, "rateAsOf": r.get("asOf")}
    # carrying cost of waiting (seller side): monthly price drift + typical carry 0.4% of price
    drift = (mk or {}).get("driftPctPerMonth")
    doc["costOfWaiting"] = {"driftPctPerMonth": drift, "per30Days": round(price * ((abs(drift) if drift else 0) / 100 + 0.004)) if price else None,
                            "basis": "Market drift from the market document plus roughly 0.4% of price per month in carrying cost (mortgage, tax, insurance, HOA, upkeep)."}
    doc["narrative"] = None
    return doc


def build_exclusive(e, mk, asof, refresh):
    """Pre-launch position check for a private exclusive: where would it rank the day it hits the MLS."""
    pid = str(e["propertyId"]); did = "ea-" + pid
    price = e.get("price"); sqft = e.get("sqft"); beds = e.get("beds")
    ppsf = round(price / sqft) if price and sqft else None
    ptype = (e.get("fingerprint") or {}).get("type") or "Home"
    ptype = {"home": "Single Family Residential", "house": "Single Family Residential", "condo": "Condo/Co-op", "townhouse": "Townhouse", "townhome": "Townhouse"}.get(ptype.lower(), ptype)
    if ptype == "Single Family Residential" and ("#" in (e.get("address") or "") or " unit " in (e.get("address") or "").lower()):
        ptype = "Condo/Co-op"
    doc = {"dealId": did, "propertyId": pid, "kind": "exclusive", "asOf": asof, "address": e.get("address"), "city": e.get("city"), "zip": e.get("zip"),
           "agent": None, "tier": "prelaunch", "depth": "prelaunch", "status": e.get("stage"), "redfinUrl": e.get("url"),
           "subject": {"price": price, "beds": beds, "baths": e.get("baths"), "sqft": sqft, "ppsf": ppsf, "type": ptype, "firstSeen": e.get("firstSeen"),
                       "daysPrivate": e.get("daysInEarlyAccess"), "description": e.get("description")},
           "gaps": [], "traffic": None, "launch": {"stage": e.get("stage"), "firstSeen": e.get("firstSeen")}, "photos": {"onRedfin": None, "reviewed": 0}}
    if not price:
        doc["gaps"].append("No price on the exclusives sheet; position check needs a launch price.")
    if sqft and sqft > 4000 and (beds or 0) <= 3:
        doc["gaps"].append(f"Sheet shows {int(sqft):,} sf for a {int(beds or 0)}-bed home; this may be the lot size. Verify living area before pricing.")
    if (e.get("daysInEarlyAccess") or 0) >= 45:
        doc["gaps"].append(f"{e['daysInEarlyAccess']} days private without a launch; private time is counting against momentum even if the MLS clock has not started.")
    lat = lng = None
    try:
        if e.get("address") and e.get("city"):
            lat, lng, _ = fl.geocode(e["address"], e["city"], e.get("state") or "CA", did)
    except Exception:
        lat = lng = None
    doc["area"] = None; doc["competition"] = None; doc["pricing"] = {"paths": []}
    if lat and lng and price:
        A = area_fetch(did, asof, lat, lng, refresh)
        act = [x for x in (A.get("active2") or []) if same_type(x.get("propertyType"), ptype) and x.get("price") and x["address"].lower() != (e.get("address") or "").lower()]
        sold = [x for x in (A.get("sold2") or []) if same_type(x.get("propertyType"), ptype) and x.get("price")]
        act3 = [x for x in (A.get("active3") or []) if x.get("price")]
        pend = [x for x in (A.get("pending2") or []) if same_type(x.get("propertyType"), ptype) and x.get("price")]
        a_dom = med([x["dom"] for x in act]); a_ppsf = med([x["ppsf"] for x in act]); s_ppsf = med([x["ppsf"] for x in sold])
        spm = len(sold) / 3 if sold else 0
        doc["area"] = {"pendingCount": len(pend), "pendingMedianPrice": med([x["price"] for x in pend]), "pendingMedianPpsf": med([x["ppsf"] for x in pend]), "pendingMedianDom": med([x["dom"] for x in pend]),
                       "absorption": round(len(pend) / (len(pend) + len(act)) * 100) if (pend or act) else None, "soldByMonth": month_buckets(sold, asof), "miles": 2, "activeCount": len(act), "activeMedianDom": a_dom, "activeMedianPpsf": a_ppsf, "activeMedianPrice": med([x["price"] for x in act]),
                       "newLast14": sum(1 for x in act if (x.get("dom") or 999) <= 14), "activeOver60": sum(1 for x in act if (x.get("dom") or 0) >= 60),
                       "sold90Count": len(sold), "soldMedianPpsf": s_ppsf, "soldMedianPrice": med([x["price"] for x in sold]), "soldMedianDom": med([x["dom"] for x in sold]),
                       "monthsOfSupply": round(len(act) / spm, 1) if spm else None, "domVsArea": None,
                       "ppsfVsActivePct": round((ppsf / a_ppsf - 1) * 100, 1) if ppsf and a_ppsf else None,
                       "ppsfVsSoldPct": round((ppsf / s_ppsf - 1) * 100, 1) if ppsf and s_ppsf else None, "fetchErrors": [k for k in A if k.endswith("Error")]}
        def near(x, band=0.15, bed=1):
            return abs(x["price"] / price - 1) <= band and (x.get("beds") is None or beds is None or abs(x["beds"] - beds) <= bed)
        direct = sorted([x for x in act if near(x)], key=lambda x: (x.get("distance") or 9, abs(x["price"] - price)))[:8]
        subs = sorted([x for x in act3 if near(x, 0.10, 1) and x not in direct and x["address"].lower() != (e.get("address") or "").lower()], key=lambda x: ((x.get("dom") or 999), x["price"]))[:8]
        solds = sorted([x for x in sold if near(x, 0.20, 1)], key=lambda x: (x.get("distance") or 9))[:6]
        pends = sorted([x for x in pend if near(x, 0.20, 1)], key=lambda x: (x.get("distance") or 9))[:6]
        doc["competition"] = {"direct": direct, "substitutes": subs, "recentSolds": solds, "pendings": pends, "directCount": len(direct),
                              "position": position_rows({"address": e.get("address"), "city": e.get("city"), "price": price, "ppsf": ppsf, "sqft": sqft, "beds": beds, "dom": 0, "distance": 0}, direct, pends, solds),
                              "cheaperThanSubject": sum(1 for x in direct if x["price"] < price), "newerThanSubject": sum(1 for x in direct if (x.get("dom") or 999) <= 14),
                              "redfinListed": sum(1 for x in direct if x.get("isRedfin")), "withOpenHouse": sum(1 for x in direct if x.get("openHouse")),
                              "subjectRankByPpsf": (sorted([x["ppsf"] for x in direct if x.get("ppsf")] + [ppsf], reverse=True).index(ppsf) + 1) if ppsf and direct else None,
                              "soldAbsorption90": len(solds)}
        paths = []
        if s_ppsf and sqft and not any("lot size" in g for g in doc["gaps"]):
            paths.append({"name": "Comp-supported", "price": int(round(s_ppsf * sqft, -3)), "basis": f"Sold median ${s_ppsf}/sf within 2 miles, last 90 days, times {int(sqft):,} sf"})
        if direct:
            low = min(x["price"] for x in direct)
            paths.append({"name": "Re-rank", "price": int(round(low * 0.99, -3)), "basis": f"Just under the cheapest direct competitor (${low:,}) so the launch opens as the value pick"})
        if solds:
            paths.append({"name": "Sold-set median", "price": int(round(med([x["price"] for x in solds]), -3)), "basis": f"Median of {len(solds)} comparable closings within 2 miles in 90 days"})
        for p in paths:
            p["changePct"] = round((p["price"] / price - 1) * 100, 1)
        doc["pricing"] = {"paths": paths}
        if not act and not sold:
            doc["gaps"].append("Redfin map search returned no nearby homes; area statistics unavailable.")
    elif not (lat and lng):
        doc["gaps"].append("Address could not be geocoded; no area or competition read.")
    r = (mk or {}).get("rates") or {}
    rate = r.get("rate30")
    if rate and price:
        loan = price * 0.8; m = rate / 1200
        doc["market"] = {"rate30": rate, "rateAsOf": r.get("asOf"), "paymentAt20Down": round(loan * m / (1 - (1 + m) ** -360))}
    else:
        doc["market"] = {"rate30": rate, "rateAsOf": r.get("asOf")}
    doc["costOfWaiting"] = None; doc["narrative"] = None
    return doc


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", required=True); ap.add_argument("--min-dom", type=int, default=0); ap.add_argument("--refresh", action="store_true")
    ap.add_argument("--only", nargs="*"); ap.add_argument("--merge-narratives"); ap.add_argument("--bump", action="store_true")
    ap.add_argument("--versions", default=os.path.join(ROOT, "data", "db", "versions.json"))
    ap.add_argument("--coaching-dir", help="folder of coaching/<dealId>.json exported from the live database")
    ap.add_argument("--exclusives", action="store_true", help="build pre-launch position checks for private exclusives (earlyaccess stage=exclusive) as autopsies/ea-<propertyId>")
    a = ap.parse_args()
    db = a.db; asof = os.path.basename(db.rstrip("/"))
    out_dir = os.path.join(db, "autopsies"); os.makedirs(out_dir, exist_ok=True)
    if a.merge_narratives:
        nar = json.load(open(a.merge_narratives)); n = 0
        for did, block in nar.items():
            p = os.path.join(out_dir, f"{did}.json")
            if not os.path.exists(p):
                print("no autopsy for", did); continue
            d = json.load(open(p)); d["narrative"] = block; d["narrativeAt"] = asof
            json.dump(d, open(p, "w"), indent=0); n += 1
        print("merged", n, "narratives")
    elif a.exclusives:
        mk_p = os.path.join(ROOT, "data", "market.json"); mk = json.load(open(mk_p)) if os.path.exists(mk_p) else {}
        n = 0
        for f in sorted(glob.glob(f"{db}/earlyaccess/*.json")):
            e = json.load(open(f))
            if e.get("stage") != "exclusive": continue
            if a.only and str(e["propertyId"]) not in a.only: continue
            doc = build_exclusive(e, mk, asof, a.refresh)
            old = os.path.join(out_dir, f"ea-{e['propertyId']}.json")
            if os.path.exists(old):
                prev = json.load(open(old)); doc["narrative"] = prev.get("narrative"); doc["narrativeAt"] = prev.get("narrativeAt")
            json.dump(doc, open(old, "w"), indent=0); n += 1
            ar = doc.get("area") or {}
            print(doc["dealId"], e["address"], e["city"], f"${e.get('price')}", f"area DOM {ar.get('activeMedianDom')}", f"ppsf vs sold {ar.get('ppsfVsSoldPct')}%", f"direct {(doc.get('competition') or {}).get('directCount')}", f"gaps {len(doc['gaps'])}")
        print("wrote", n, "exclusive position checks")
    else:
        mk_p = os.path.join(ROOT, "data", "market.json"); mk = json.load(open(mk_p)) if os.path.exists(mk_p) else {}
        n = 0
        for f in sorted(glob.glob(f"{db}/listings/*.json")):
            l = json.load(open(f)); did = str(l["dealId"])
            if a.only and did not in a.only: continue
            if str(l.get("status", "")).startswith("Removed") or (l.get("dom") or 0) < a.min_dom: continue
            ld = lambda sub: json.load(open(os.path.join(db, sub, f"{did}.json"))) if os.path.exists(os.path.join(db, sub, f"{did}.json")) else None  # noqa
            co = json.load(open(os.path.join(a.coaching_dir, f"{did}.json"))) if a.coaching_dir and os.path.exists(os.path.join(a.coaching_dir, f"{did}.json")) else None
            doc = build(l, ld("photos"), ld("openhouses"), ld("launches"), co, mk, asof, a.refresh)
            old = os.path.join(out_dir, f"{did}.json")
            if os.path.exists(old):
                prev = json.load(open(old)); doc["narrative"] = prev.get("narrative"); doc["narrativeAt"] = prev.get("narrativeAt")
            json.dump(doc, open(old, "w"), indent=0); n += 1
            ar = doc.get("area") or {}
            print(did, l["address"], l["city"], f"DOM {l['dom']}", f"area DOM {ar.get('activeMedianDom')}", f"ppsf vs sold {ar.get('ppsfVsSoldPct')}%", f"direct {len((doc.get('competition') or {}).get('direct') or [])}", f"gaps {len(doc['gaps'])}")
        print("wrote", n, "autopsy docs")
    # batches
    vers = json.load(open(a.versions)) if os.path.exists(a.versions) else {}
    writes = []
    for f in sorted(glob.glob(f"{out_dir}/*.json")):
        did = os.path.basename(f)[:-5]; key = f"autopsies/{did}"
        w = {"op": "set", "collection": "autopsies", "doc_id": did, "file_path": os.path.abspath(f)}
        if key in vers: w["if_version"] = vers[key]
        writes.append(w)
    bdir = os.path.join(db, "batches"); os.makedirs(bdir, exist_ok=True)
    for old in glob.glob(os.path.join(bdir, "batch-ax*.json")): os.remove(old)
    for i in range(0, len(writes), 50):
        json.dump(writes[i:i + 50], open(os.path.join(bdir, f"batch-ax{i // 50:02d}.json"), "w"))
    if a.bump:
        for w in writes:
            key = f"autopsies/{w['doc_id']}"; vers[key] = vers.get(key, 0) + 1
        json.dump(vers, open(a.versions, "w"), indent=0, sort_keys=True)
    print(f"{len(writes)} autopsy writes in {math.ceil(len(writes) / 50)} batch file(s){' (versions bumped)' if a.bump else ''}")


if __name__ == "__main__":
    main()
