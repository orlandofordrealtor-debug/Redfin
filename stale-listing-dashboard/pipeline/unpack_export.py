"""Unpack a database export (one JSON array per collection) into the repo's data/db/<date>/ layout
and/or write ArtifactData batch files for loading the export into a new artifact's database.

    python3 pipeline/unpack_export.py --export <folder with <collection>.json files> --asof 2026-12-05 \
        [--db-out data/db/2026-12-05] [--batches-out data/db/2026-12-05/batches-import]

Each export file is a JSON array of {"id": <doc id>, "version": <n>, "data": {...}} objects; photos may be
split across photos-part1.json ... photos-partN.json. --db-out writes data/db/<asof>/<collection>/<id>.json
(singletons meta, market, playbook, roster as <collection>.json) so seed_db.py --prev-db works on the next
week. --batches-out writes batch-NN.json files of at most 50 writes each, which Claude pushes with the
ArtifactData batch action (no if_version pins: the new database is empty).
"""
import argparse, glob, json, os, re

ap = argparse.ArgumentParser()
ap.add_argument("--export", required=True)
ap.add_argument("--asof", required=True)
ap.add_argument("--db-out")
ap.add_argument("--batches-out")
a = ap.parse_args()

SINGLETONS = {"meta", "market", "playbook", "roster"}
ORDER = ["playbook", "market", "roster", "weeks", "meta", "listings", "photos", "openhouses", "ohweeks",
         "earlyaccess", "eaweeks", "eameta", "launches", "launchweeks", "autopsies", "coaching", "comms"]

colls = {}
for f in sorted(glob.glob(os.path.join(a.export, "*.json"))):
    name = re.sub(r"-part\d+$", "", os.path.basename(f)[:-5])
    if name.upper() == name or name.startswith("LOAD"):
        continue
    with open(f) as fh:
        docs = json.load(fh)
    if not isinstance(docs, list):
        continue
    colls.setdefault(name, []).extend(docs)

if a.db_out:
    for name, docs in colls.items():
        if name in SINGLETONS:
            d = next((x for x in docs if x["id"] == "current"), docs[0] if docs else None)
            if d:
                json.dump(d["data"], open(os.path.join(a.db_out, f"{name}.json"), "w"), indent=1)
            continue
        if name == "weeks":
            for d in docs:
                if d["data"].get("asOf") == a.asof:
                    json.dump(d["data"], open(os.path.join(a.db_out, "week.json"), "w"), indent=1)
        os.makedirs(os.path.join(a.db_out, name), exist_ok=True)
        for d in docs:
            json.dump(d["data"], open(os.path.join(a.db_out, name, f"{d['id']}.json"), "w"), indent=1)
    print(f"wrote repo layout under {a.db_out}: " + ", ".join(f"{k} {len(v)}" for k, v in colls.items()))

if a.batches_out:
    os.makedirs(a.batches_out, exist_ok=True)
    writes = []
    for name in ORDER + [c for c in colls if c not in ORDER]:
        for d in colls.get(name, []):
            writes.append({"op": "set", "collection": name, "doc_id": d["id"], "data": d["data"]})
    n = 0
    for i in range(0, len(writes), 50):
        chunk = writes[i:i + 50]
        # keep each batch body under 1 MiB by splitting photo-heavy chunks
        parts, cur, size = [], [], 0
        for w in chunk:
            s = len(json.dumps(w))
            if cur and size + s > 900_000:
                parts.append(cur); cur, size = [], 0
            cur.append(w); size += s
        if cur:
            parts.append(cur)
        for p in parts:
            n += 1
            json.dump({"writes": p}, open(os.path.join(a.batches_out, f"batch-{n:03d}.json"), "w"))
    print(f"wrote {n} batch files ({len(writes)} writes) under {a.batches_out}")
