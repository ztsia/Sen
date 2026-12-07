#!/usr/bin/env python3
"""The golden file's oracle (B09 U2). Not an engine: it fills or checks what is derived, never what is expected.

It recomputes each template's skeleton, skeletonHash and id (the template namespace of packages/core), each
booking's templateId, and each transaction's id (the TXN namespace in packages/db/src/ids.ts), and checks the
normalise pairs against the contract's normalise. Everything else in golden.json is hand-written.

  python3 fixtures/parse/oracle.py           check only; exit 1 on any mismatch
  python3 fixtures/parse/oracle.py --write   fill skeleton, skeletonHash, id, templateId and txn ids, then check
"""
import hashlib
import json
import os
import re
import sys
import unicodedata
import uuid

TEMPLATE_NAMESPACE = uuid.UUID("35d79533-c1a6-4c1b-90ff-b9e15b86c4bc")  # packages/core: TEMPLATE_NAMESPACE
TXN_NAMESPACE = uuid.UUID("190709cc-cb32-4ded-b5e8-236da7755252")  # packages/db/src/ids.ts: TXN_NAMESPACE

CURLY = str.maketrans({"‘": "'", "’": "'", "ʼ": "'", "′": "'"})
# U+0009-U+000D, U+0020, U+0085, U+00A0, U+1680, U+2000-U+200A, U+2028, U+2029, U+202F, U+205F, U+3000, U+FEFF
WS_RUN = re.compile(
    "[\u0009-\u000d \u0085   -     　﻿]+"
)

GOLDEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), "golden.json")
problems = []


def fail(msg):
    problems.append(msg)


def normalise(s):
    if s is None or s == "":
        return ""
    s = unicodedata.normalize("NFC", s)
    s = s.translate(CURLY)
    s = WS_RUN.sub(" ", s)
    return s.strip(" ")


def skeleton(title, text):
    return normalise(title) + "\n" + normalise(text)


def skeleton_hash(sk):
    return hashlib.sha256(sk.encode("utf-8")).hexdigest()


def template_id(user, package, sh):
    return str(uuid.uuid5(TEMPLATE_NAMESPACE, f"{user}:{package}:{sh}"))


def txn_id(event_id, index):
    return str(uuid.uuid5(TXN_NAMESPACE, f"{event_id}:{index}"))


def fill_or_check(doc, write):
    user = doc["user"]
    templates = doc["templates"]
    by_key = {}
    ids_seen = {}
    for t in templates:
        if t["key"] in by_key:
            fail(f"duplicate template key {t['key']}")
        by_key[t["key"]] = t
        sk = skeleton(t["title"], t["text"])
        sh = skeleton_hash(sk)
        tid = template_id(user, t["package"], sh)
        if write:
            t["skeleton"], t["skeletonHash"], t["id"] = sk, sh, tid
        else:
            for field, want in (("skeleton", sk), ("skeletonHash", sh), ("id", tid)):
                if t[field] != want:
                    fail(f"template {t['key']}: {field} is {t[field]!r}, want {want!r}")
        if tid in ids_seen:
            fail(f"templates {ids_seen[tid]} and {t['key']} share id {tid}")
        ids_seen[tid] = t["key"]

    event_ids = set()
    for e in doc["events"]:
        name = e["name"]
        try:
            uuid.UUID(e["id"])
        except (ValueError, TypeError):
            fail(f"event {name}: id {e['id']!r} is not a UUID")
        if e["id"] in event_ids:
            fail(f"event {name}: id {e['id']} repeats")
        event_ids.add(e["id"])
        if not isinstance(e["when"], int) or isinstance(e["when"], bool):
            fail(f"event {name}: when must be an integer")

        ex = e["expect"]
        key, status, result, booking = ex["template"], ex["status"], ex["result"], ex["booking"]
        if key is None:
            if status not in ("skipped", "unparsed"):
                fail(f"event {name}: no template but status {status}")
            if result is not None or booking is not None:
                fail(f"event {name}: no template, yet a result or booking")
            continue
        if key not in by_key:
            fail(f"event {name}: unknown template key {key}")
            continue
        t = by_key[key]
        want_status = {"ignore": "ignored"}.get(t["kind"], "parsed")
        if status != want_status:
            fail(f"event {name}: status {status}, want {want_status} for kind {t['kind']}")
        if result is None:
            fail(f"event {name}: template set but result is null")
        else:
            if result["kind"] != t["kind"]:
                fail(f"event {name}: result kind {result['kind']} != template kind {t['kind']}")
            for field, v in result.items():
                if isinstance(v, str) and "{any}" in v:
                    fail(f"event {name}: {{any}} appears in result.{field}")
        if booking is None:
            fail(f"event {name}: template set but booking is null")
            continue
        want_tid = t["id"]
        if write:
            booking["templateId"] = want_tid
        elif booking["templateId"] != want_tid:
            fail(f"event {name}: templateId {booking['templateId']!r}, want {want_tid!r}")
        has_txn = booking["txn"] is not None
        if t["kind"] in ("ignore", "hold", "context"):
            if has_txn:
                fail(f"event {name}: kind {t['kind']} must book no transaction")
            if booking["eventStatus"] != want_status:
                fail(f"event {name}: eventStatus {booking['eventStatus']} for kind {t['kind']}")
            continue
        if not has_txn:
            fail(f"event {name}: kind {t['kind']} must book a transaction")
            continue
        want_txn = txn_id(e["id"], 0)
        if write:
            booking["txn"]["id"] = want_txn
        elif booking["txn"]["id"] != want_txn:
            fail(f"event {name}: txn id {booking['txn']['id']!r}, want {want_txn!r}")


# Events where several active templates read the same event: the expected winner is recomputed here from the
# candidates' ids (the lowest id as a plain string comparison of the lowercase uuid), so it can't drift.
TIES = {"mypb-tie-break": ["tie-merchant", "tie-name"]}


def check_ties(doc, by_key):
    events = {e["name"]: e for e in doc["events"]}
    for name, keys in TIES.items():
        if name not in events:
            fail(f"tie event {name} is missing")
            continue
        winner = min(keys, key=lambda k: by_key[k]["id"])
        got = events[name]["expect"]["template"]
        if got != winner:
            fail(f"tie event {name}: template {got}, want {winner} (lowest id)")


def check_normalise(doc):
    for pair in doc["normalise"]:
        src, want = pair
        got = normalise(src)
        if got != want:
            fail(f"normalise({src!r}) is {got!r}, want {want!r}")


def check_placeholders(doc):
    for t in doc["templates"]:
        for field in ("skeleton", "skeletonHash", "id"):
            if not t[field]:
                fail(f"template {t['key']}: {field} is empty; run with --write")


def main():
    write = "--write" in sys.argv[1:]
    with open(GOLDEN, encoding="utf-8") as f:
        doc = json.load(f)
    check_normalise(doc)
    if not write:
        check_placeholders(doc)
    fill_or_check(doc, write)
    by_key = {t["key"]: t for t in doc["templates"]}
    check_ties(doc, by_key)
    if problems:
        for p in problems:
            print("oracle:", p, file=sys.stderr)
        print(f"oracle: {len(problems)} problem(s); golden.json not written" if write else
              f"oracle: {len(problems)} problem(s)", file=sys.stderr)
        sys.exit(1)
    if write:
        with open(GOLDEN, "w", encoding="utf-8") as f:
            json.dump(doc, f, indent=2, ensure_ascii=False)
            f.write("\n")
        print(f"oracle: wrote {GOLDEN}")
    else:
        print("oracle: golden.json matches")


if __name__ == "__main__":
    main()
