#!/usr/bin/env python3
"""
Lite enrichment for weeks when Redfin's listing-detail endpoints answer 403.

Per sheet row: geocode the address (US Census geocoder, Nominatim fallback, cached in data/raw/geo/),
find the listing itself in Redfin's map search around that point (facts, remarks, photo count, MLS id,
coordinates), pull radius comps with the same map search the full pipeline uses, fetch thumbnails from
Redfin's photo CDN, and hand everything to fetch_listings.shape() so the record has the same fields.

  python3 pipeline/fetch_lite.py --csv data/weekly/<date>.csv --asof <date> [--no-photos] [--photo-limit 8]
"""
import argparse, csv, datetime as dt, json, math, os, re, sys, time, urllib.parse, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fetch_listings import shape, SNAP_DIR, BASE, UA, get, gis_csv, thumb_data_uri  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GEO_DIR = os.path.join(ROOT, "data", "raw", "geo")


def norm_addr(s):
    s = (s or "").lower()
    s = re.sub(r"\b(unit|apt|ste|suite|#)\s*", "#", s)
    s = re.sub(r"[.,]", " ", s)
    s = re.sub(r"\b(street|st)\b", "st", s); s = re.sub(r"\b(avenue|ave)\b", "ave", s); s = re.sub(r"\b(boulevard|blvd)\b", "blvd", s)
    s = re.sub(r"\b(drive|dr)\b", "dr", s); s = re.sub(r"\b(road|rd)\b", "rd", s); s = re.sub(r"\b(lane|ln)\b", "ln", s); s = re.sub(r"\b(court|ct)\b", "ct", s)
    s = re.sub(r"\b(place|pl)\b", "pl", s); s = re.sub(r"\b(circle|cir)\b", "cir", s); s = re.sub(r"\b(way)\b", "way", s); s = re.sub(r"\b(terrace|ter)\b", "ter", s)
    s = re.sub(r"\b(north|n)\b", "n", s); s = re.sub(r"\b(south|s)\b", "s", s); s = re.sub(r"\b(east|e)\b", "e", s); s = re.sub(r"\b(west|w)\b", "w", s)
    return re.sub(r"\s+", " ", s).strip()


def street_key(s):
    """house number + street name without the unit"""
    return norm_addr(s).split("#")[0].strip()


def unit_of(s):
    m = re.search(r"#\s*([a-z0-9\-]+)", norm_addr(s))
    return m.group(1) if m else ""


def geocode(address, city, state, deal_id):
    os.makedirs(GEO_DIR, exist_ok=True)
    p = os.path.join(GEO_DIR, f"{deal_id}.json")
    if os.path.exists(p):
        c = json.load(open(p))
        if c.get("lat"):
            return c["lat"], c["lng"], c.get("source")
    q = f"{address}, {city}, {state or 'CA'}"
    lat = lng = None; src = None
    try:
        u = "https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?" + urllib.parse.urlencode({"address": q, "benchmark": "Public_AR_Current", "format": "json"})
        j = json.loads(get(u, timeout=25, retries=2).decode("utf-8", "replace"))
        m = (j.get("result") or {}).get("addressMatches") or []
        if m:
            lat, lng, src = m[0]["coordinates"]["y"], m[0]["coordinates"]["x"], "census"
    except Exception:
        pass
    if lat is None:
        try:
            req = urllib.request.Request("https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&q=" + urllib.parse.quote(q),
                                         headers={"User-Agent": "sold-standard-dashboard/1.0"})
            j = json.loads(urllib.request.urlopen(req, timeout=25).read().decode("utf-8", "replace"))
            if j:
                lat, lng, src = float(j[0]["lat"]), float(j[0]["lon"]), "nominatim"
            time.sleep(1.1)
        except Exception:
            pass
    json.dump({"lat": lat, "lng": lng, "source": src, "query": q, "at": dt.date.today().isoformat()}, open(p, "w"))
    return lat, lng, src


def gis_json(lat, lng, miles=0.6, status=1):
    dlat = miles / 69.0
    dlon = miles / (69.0 * math.cos(math.radians(lat)))
    pts = [(lng - dlon, lat - dlat), (lng + dlon, lat - dlat), (lng + dlon, lat + dlat), (lng - dlon, lat + dlat), (lng - dlon, lat - dlat)]
    poly = ",".join(f"{x:.6f} {y:.6f}" for x, y in pts)
    q = {"al": 1, "market": "socal", "num_homes": 350, "poly": poly, "v": 8, "status": status, "sf": "1,2,3,5,6,7", "uipt": "1,2,3,4,5,6,7,8", "include_nearby_homes": "true", "mpt": 99}
    txt = get(BASE + "/stingray/api/gis?" + urllib.parse.urlencode(q), timeout=40).decode("utf-8", "replace")
    j = json.loads(txt[4:] if txt.startswith("{}&&") else txt)
    p = j.get("payload") or {}
    homes = []
    if isinstance(p, dict):
        if "homes" in p:
            homes += p["homes"]
        for k in ("originalHomes", "nearbyHomes"):
            v = p.get(k)
            if isinstance(v, dict):
                homes += v.get("homes") or []
            elif isinstance(v, list):
                homes += v
    return homes


def v(h, k):
    x = h.get(k)
    return x.get("value") if isinstance(x, dict) else x


def find_subject(homes, address, city):
    key = street_key(address); unit = unit_of(address)
    cands = []
    for h in homes:
        sl = v(h, "streetLine") or ""
        if street_key(sl) == key:
            u = (v(h, "unitNumber") or "")
            cands.append((0 if unit_of(sl + " #" + str(u)) == unit or not unit else 1, h))
    if not cands:
        # allow a house-number-only match when the street spelling differs
        num = key.split(" ")[0] if key else None
        for h in homes:
            sl = v(h, "streetLine") or ""
            if num and sl.lower().startswith(num + " ") and (h.get("city") or "").lower() == (city or "").lower():
                cands.append((2, h))
    cands.sort(key=lambda c: c[0])
    return cands[0][1] if cands else None


def photo_urls(h, limit):
    mls = (h.get("mlsId") or {}).get("value") if isinstance(h.get("mlsId"), dict) else h.get("mlsId")
    ds = h.get("dataSourceId")
    n = h.get("numPictures") or 0
    if not mls or ds is None:
        return []
    return [f"https://ssl.cdn-redfin.com/photo/{ds}/mbphoto/{str(mls)[-3:]}/genMid.{mls}_{i}{'' if i == 0 else '_0'}.jpg" for i in range(min(n, limit))]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", required=True)
    ap.add_argument("--asof", default=dt.date.today().isoformat())
    ap.add_argument("--no-photos", action="store_true")
    ap.add_argument("--photo-limit", type=int, default=8)
    ap.add_argument("--limit", type=int, default=0)
    a = ap.parse_args()
    rows = list(csv.DictReader(open(a.csv, newline="", encoding="utf-8-sig")))
    if a.limit:
        rows = rows[: a.limit]
    os.makedirs(SNAP_DIR, exist_ok=True)
    out = os.path.join(SNAP_DIR, f"{a.asof}.json")
    records = []; t0 = time.time(); ok_n = 0
    for i, row in enumerate(rows, 1):
        raw = {}
        address, city, state = row["Street Address"].strip().rstrip(","), row["City"].strip(), row["State Code"].strip()
        did = row["Deal Id"].strip()
        if address in ("", "-") or city in ("", "-"):
            raw["error"] = "no address in sheet"
        else:
            lat, lng, src = geocode(address, city, state, did)
            if lat is None:
                raw["error"] = "address could not be geocoded"
            else:
                raw["geo"] = {"lat": lat, "lng": lng, "source": src}
                h = None; homes = []
                for st in (1, 130, 131):  # active; pending/contingent; everything on the market
                    try:
                        homes = gis_json(lat, lng, 0.6, st)
                    except Exception as e:  # noqa
                        homes = []; raw["error"] = f"Redfin search failed: {str(e)[:60]}"; break
                    h = find_subject(homes, address, city) if homes else None
                    if h:
                        raw["searchStatus"] = st; break
                    time.sleep(0.3)
                if h:
                    ll = v(h, "latLong") or {}
                    hlat, hlng = ll.get("latitude", lat), ll.get("longitude", lng)
                    n_pics = h.get("numPictures") or 0
                    tor = v(h, "timeOnRedfin")
                    raw.update({
                        "url": h.get("url", ""), "propertyId": h.get("propertyId"), "listingId": h.get("listingId"),
                        "remarks": h.get("listingRemarks") or "", "listedBy": "", "source": "gis-lite",
                        "atf": {"addressSectionInfo": {
                            "status": {"displayValue": h.get("mlsStatus")}, "priceInfo": {"amount": v(h, "price")},
                            "sqFt": {"value": v(h, "sqFt")}, "pricePerSqFt": v(h, "pricePerSqFt"), "beds": h.get("beds"), "baths": h.get("baths"),
                            "yearBuilt": v(h, "yearBuilt"), "lotSize": v(h, "lotSize"), "zip": h.get("zip") or h.get("postalCode"),
                            "latLong": {"latitude": hlat, "longitude": hlng},
                            "cumulativeDaysOnMarket": int(tor / 86400000) if isinstance(tor, (int, float)) and tor > 1e9 else v(h, "dom"),
                            "daysOnMarketLabel": "days on Redfin", "isHot": bool(h.get("isHot")), "hasOpen": bool(h.get("openHouseStart")),
                            "isRedfin": bool(h.get("isRedfin")), "avmInfo": {}, "propertyType": h.get("propertyType"),
                        }, "mediaBrowserInfo": {"photos": [{"photoType": "listing", "width": 1024, "height": 768} for _ in range(n_pics)]}, "openHouseInfo": {}},
                        "btf": {"publicRecordsInfo": {"basicInfo": {"propertyTypeName": {1: "Single Family Residential", 2: "Condo/Co-op", 3: "Townhouse", 4: "Multi-Family (2-4 Unit)", 5: "Vacant Land", 6: "Single Family Residential", 13: "Mobile/Manufactured Home"}.get(h.get("propertyType"), "")}}},
                    })
                    try:
                        raw["gisActive"] = gis_csv(hlat, hlng, 1.0)
                        time.sleep(0.3)
                        raw["gisSold"] = gis_csv(hlat, hlng, 1.0, sold_days=180)
                    except Exception as e:  # noqa
                        raw["gisError"] = str(e)[:80]
                    if not a.no_photos:
                        th = []
                        misses = 0
                        for k, pu in enumerate(photo_urls(h, a.photo_limit)):
                            t = None
                            for cand in ((pu, pu.replace("_0.jpg", ".jpg"), pu.replace("_0.jpg", "_1.jpg")) if k else (pu,)):
                                try:
                                    t = thumb_data_uri(cand, 960 if k == 0 else 480, 70)
                                    if t:
                                        break
                                except Exception:
                                    t = None
                            if t:
                                t["origW"], t["origH"] = t.pop("w", None), t.pop("h", None); th.append(t)
                            else:
                                misses += 1
                                if k == 0 or misses >= 2:
                                    break
                            time.sleep(0.1)
                        raw["thumbs"] = th
                else:
                    raw["error"] = "not found in Redfin search near the geocoded address" if homes else raw.get("error") or "no homes returned"
                    raw["geoOnly"] = True
                    try:  # competition still works from the point
                        raw["gisActive"] = gis_csv(lat, lng, 1.0); time.sleep(0.3); raw["gisSold"] = gis_csv(lat, lng, 1.0, sold_days=180)
                    except Exception as e:  # noqa
                        raw["gisError"] = str(e)[:80]
        rec = shape(row, raw, a.asof)
        rf = rec["redfin"]
        if raw.get("geo"):
            rf.setdefault("lat", raw["geo"]["lat"]); rf.setdefault("lng", raw["geo"]["lng"]); rf["geoSource"] = raw["geo"]["source"]
        if rf.get("ok"):
            rf["source"] = "gis-lite"; rf["liteNote"] = "facts and remarks from Redfin search; price history unavailable while detail pages are blocked"
            ok_n += 1
        records.append(rec)
        print(f"[{i}/{len(rows)}] {did} {address}, {city} dom={rec['dom']} -> {'ok' if rf.get('ok') else 'skip'} {raw.get('error','')} comps={len(raw.get('gisActive') or [])}/{len(raw.get('gisSold') or [])} photos={len(raw.get('thumbs') or [])}", flush=True)
        time.sleep(0.4)
    json.dump({"asOf": a.asof, "count": len(records), "records": records, "source": "gis-lite"}, open(out, "w"))
    print(f"wrote {out} in {time.time()-t0:.0f}s; {ok_n}/{len(records)} matched on Redfin search")


if __name__ == "__main__":
    main()
