#!/usr/bin/env python3
"""
Build a weekly snapshot from the sheet alone (no Redfin detail calls), for weeks when Redfin's
detail endpoints are blocked or for backfilling history. seed_db.py then carries each listing's
previous Redfin block forward and gis_enrich.py refreshes facts and competition from the search API.

  python3 pipeline/sheet_snapshot.py --csv data/weekly/<date>.csv --asof <date>
"""
import argparse, csv, datetime as dt, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fetch_listings import shape, SNAP_DIR  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", required=True)
    ap.add_argument("--asof", default=dt.date.today().isoformat())
    ap.add_argument("--reason", default="Redfin detail endpoints blocked; sheet-only snapshot")
    a = ap.parse_args()
    rows = list(csv.DictReader(open(a.csv, newline="", encoding="utf-8-sig")))
    os.makedirs(SNAP_DIR, exist_ok=True)
    records = [shape(row, {"error": a.reason}, a.asof) for row in rows if (row.get("Deal Id") or "").strip()]
    out = os.path.join(SNAP_DIR, f"{a.asof}.json")
    json.dump({"asOf": a.asof, "count": len(records), "records": records, "source": "sheet-only"}, open(out, "w"))
    print(f"wrote {out}: {len(records)} records from the sheet (no Redfin data)")


if __name__ == "__main__":
    main()
