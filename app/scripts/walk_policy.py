#!/usr/bin/env python3
import os
import re


VIEWPORTS = ("1440x900", "1280x800")


def walk_pass(results):
    return all(str(results.get(v, "")).upper() == "PASS" for v in VIEWPORTS)


def evidence_gaps(rec):
    return [g for g, ok in (("asset hash not compared", rec.get("asset_hash_compared")), ("screenshots not viewed", rec.get("pngs_viewed"))) if not ok]


def walk_state(rec):
    return "DONE" if walk_pass(rec.get("results", {})) and not evidence_gaps(rec) else "DEV"


class InFlight:
    def __init__(self):
        self.keys = set()

    def begin(self, key):
        if key in self.keys:
            return 409
        self.keys.add(key)
        return 200

    def end(self, key):
        self.keys.discard(key)


def clean_walk(w):
    return walk_pass(w.get("results", {})) and w.get("console_errors", 1) == 0 and w.get("http_errors", 1) == 0


def chips_answered(chips):
    return f"{sum(1 for c in chips if c.get('answer'))}/{len(chips)} chips answered"


def merge_target(apps, install_id):
    return [a["name"] for a in apps if a.get("created_by_install") == install_id]


def foreign_page_tables(tables, principal):
    return [t["name"] for t in tables if t.get("owner") not in (None, principal)]


def unclean(walks):
    gate, out = InFlight(), []
    for w in walks:
        code = gate.begin(w["key"])
        if code != 200 or not clean_walk(w):
            out.append(f"{w['key']} {code} {walk_state(w) if code == 200 else 'DUPLICATE'} not clean")
    return out


def fixture_fault(missing_privileges):
    return f"fixture: signed-in user lacks {', '.join(missing_privileges)}" if missing_privileges else None


def missing_privileges(text):
    seen = []
    for m in re.finditer(r"does not have ([A-Z][A-Z_ ]*[A-Z]) on\b", text):
        if m.group(1) not in seen:
            seen.append(m.group(1))
    return seen


def red_reason(script, rc, lines):
    base = f"walk {script} red rc={rc}"
    fault = fixture_fault(missing_privileges("".join(lines)))
    return f"{base}; {fault}" if fault else base


GRANT_STATEMENT = re.compile(r"""(?:^|[`'"\s(;])GRANT\s+[A-Z_ ,]+\s+ON\s+(?:ANY|CATALOG|SCHEMA|DATABASE|TABLE|VIEW|VOLUME|FUNCTION|EXTERNAL|STORAGE|CONNECTION|METASTORE|SHARE|RECIPIENT|PROVIDER|MATERIALIZED|MODEL|REGISTERED)\b""", re.I | re.M)
GRANT_ALLOWED = ("restoreGrants.mjs", "walkSql.mjs")
COMMENTS = re.compile(r"/\*[\s\S]*?\*/|(?<![:\w'\"`])//[^\n]*")


def grant_statements(script_text):
    return [m.group(0).strip(" `'\"(;") for m in GRANT_STATEMENT.finditer(COMMENTS.sub("", script_text))]


def refuse_grants(script_text):
    found = grant_statements(script_text)
    if found:
        raise ValueError(f"walk scripts must not GRANT: {found[0]}")


def walk_script_files(path):
    seen, todo, files = set(), [os.path.abspath(path)], {}
    while todo:
        p = todo.pop()
        if p in seen or not os.path.isfile(p):
            continue
        seen.add(p)
        src = open(p, encoding="utf-8").read()
        files[p] = src
        todo += [os.path.join(os.path.dirname(p), m) for m in re.findall(r"""(?:from\s+|import\s*\(\s*)['"]\./([\w.\-]+\.mjs)['"]""", src)]
    return files


def walk_script_text(path):
    return "\n".join(walk_script_files(path).values())


def refuse_walk_script(path):
    for p, src in walk_script_files(path).items():
        if os.path.basename(p) in GRANT_ALLOWED:
            continue
        refuse_grants(src)
        if "/api/2.0/sql/statements" in src:
            raise ValueError(f"walk SQL must go through walkSql.mjs, not /api/2.0/sql/statements: {os.path.basename(p)}")
        if "GRANT_CHANNEL" in src:
            raise ValueError(f"walk scripts must not use the grant channel outside restoreGrants: {os.path.basename(p)}")
