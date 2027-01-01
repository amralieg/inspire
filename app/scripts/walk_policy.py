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


def closeout_gaps(walks):
    return [f"REQ-1207 {w['key']} ended: " + ", ".join(g for g, ok in (("results.json not read", w.get("results_read")), ("App not deleted", w.get("app_deleted"))) if not ok)
            for w in walks if w.get("ended") and not (w.get("results_read") and w.get("app_deleted"))]


def unrouted(items):
    return [f"{i['name']}: {i['result']} with no fix dispatched or duplicate-of" for i in items
            if i["result"] in ("FAILED", "RED", "CHANGES") and not (i.get("fix") or i.get("duplicate_of"))]


def fixture_fault(missing_privileges):
    return f"fixture: signed-in user lacks {', '.join(missing_privileges)}" if missing_privileges else None


def missing_privileges(text):
    seen = []
    for m in re.finditer(r"does not have ([A-Z][A-Z_ ]*[A-Z]) on\b", text):
        if m.group(1) not in seen:
            seen.append(m.group(1))
    return seen


DASHBOARD_SIGNIN = re.compile(r"\b401\b[^\n]*/(?:workspaces|telemetry)\b|/(?:workspaces|telemetry)\b[^\n]*\b401\b|accounts\.google\.com", re.IGNORECASE)
SEED_REFUSED = re.compile(r"seed schema[^\n]*(?:refused|denied)|(?:refused|denied)[^\n]*seed schema", re.IGNORECASE)


def blocked_reasons(text):
    out = []
    if DASHBOARD_SIGNIN.search(text):
        out.append("blocked: dashboard host needs a signed-in browser, the SP bearer gets 401")
    if SEED_REFUSED.search(text):
        out.append("fixture: seed schema refused, seed through Discover on samples data")
    return out


def red_reason(script, rc, lines):
    base = f"walk {script} red rc={rc}"
    text = "".join(lines)
    parts = [f for f in [fixture_fault(missing_privileges(text))] + blocked_reasons(text) if f]
    return "; ".join([base] + parts)


GRANT_STATEMENT = re.compile(r"""(?:^|[`'"\s(;])GRANT\s+[A-Z_ ,]+\s+ON\s+(?:ANY|CATALOG|SCHEMA|DATABASE|TABLE|VIEW|VOLUME|FUNCTION|EXTERNAL|STORAGE|CONNECTION|METASTORE|SHARE|RECIPIENT|PROVIDER|MATERIALIZED|MODEL|REGISTERED)\b""", re.I | re.M)
GRANT_ALLOWED = ("restoreGrants.mjs", "walkSql.mjs", "nw6libA.mjs")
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


RAW_MODULE = re.compile(r"""(?:\bfrom|\bimport\s*\(|\brequire\s*\(|\bimport)\s*['"`](?:node:)?(?:http2?|https|net|tls|dgram|worker_threads|cluster|inspector|wasi|_http_\w+|_tls_\w+|_stream_wrap)(?:/\w+)?['"`]""")
BUILT_MODULE_NAME = re.compile(r"""\b(?:import|require)\s*\(\s*(?:['"`][^'"`]*['"`]\s*\+|[^)'"`]*\+)""")
CHILD_PROCESS = re.compile(r"""['"`](?:node:)?child_process['"`]""")
CHILD_NAMES = re.compile(r"""\{([^{}]*)\}\s*(?:=\s*(?:await\s+import|require)\s*\(|from)\s*['"`](?:node:)?child_process['"`]""")
CHILD_ALLOWED = ("python3", "node", "npm")
CHILD_CALLS = ("spawn", "spawnSync", "execFile", "execFileSync", "fork")
LOW_LEVEL = re.compile(r"\bgetBuiltinModule\b|\bprocess\s*\.\s*(?:_linked)?[bB]inding\b|\.createConnection\s*\(|\bnew\s+(?:https?\.)?Agent\s*\(|\bshell\s*:\s*true\b|\bissueSnapshotGrant\b|\bRAW_FETCH\b|\bOWN_BODIES\b|\bexecve\b|\bdlopen\b|\bcreateRequire\b|\bWorker\s*\(|\.\s*prototype\b|__proto__|\b(?:set|get)PrototypeOf\b|\bdefineProperty\b|\bReflect\s*\.\s*set\b")


def joined_strings(src):
    text = re.sub(r"""['"`]\s*\+\s*['"`]""", "", COMMENTS.sub("", src))
    text = re.sub(r"%([0-9a-fA-F]{2})", lambda m: chr(int(m.group(1), 16)), text).replace("\\", "/")
    for _ in range(4):
        text = re.sub(r"/\.(?=/)|/{2,}(?=[^/])", "/", text)
    return text.lower()


def refuse_child_process(name, src):
    if not CHILD_PROCESS.search(src):
        return
    imported = [n.split(":")[0].strip() for m in CHILD_NAMES.finditer(src) for n in m.group(1).split(",") if n.strip()]
    if len(CHILD_NAMES.findall(src)) != len(CHILD_PROCESS.findall(src)) or any(n not in CHILD_CALLS for n in imported):
        raise ValueError(f"walk scripts may only import {', '.join(CHILD_CALLS)} from child_process by name: {name}")
    for n in imported:
        for m in re.finditer(rf"\b{n}\s*\(\s*([^,)]*)", src):
            if m.group(1).strip().strip("'\"`") not in CHILD_ALLOWED or m.group(1).strip()[:1] not in "'\"`":
                raise ValueError(f"walk child processes are limited to {', '.join(CHILD_ALLOWED)}: {name} runs {m.group(1).strip()[:60]}")


def refuse_walk_script(path):
    for p, src in walk_script_files(path).items():
        name = os.path.basename(p)
        if name in GRANT_ALLOWED:
            continue
        refuse_grants(src)
        text = joined_strings(src)
        if "sql/statements" in text:
            raise ValueError(f"walk SQL must go through walkSql.mjs, not /api/2.0/sql/statements: {name}")
        if "unity-catalog/permissions" in text:
            raise ValueError(f"walk scripts never change Unity Catalog permissions: {name}")
        if "GRANT_CHANNEL" in src:
            raise ValueError(f"walk scripts must not use the grant channel outside restoreGrants: {name}")
        if RAW_MODULE.search(src) or BUILT_MODULE_NAME.search(src):
            raise ValueError(f"walk scripts make requests only through fetch, not raw network modules: {name}")
        if LOW_LEVEL.search(src):
            raise ValueError(f"walk scripts must not reach sockets, bindings or the raw SQL channel: {name}")
        refuse_child_process(name, src)


def redispatch_name(name):
    base = name.rstrip("0123456789")
    return base + str(int(name[len(base):] or 1) + 1)


def claim_first_attempt(out):
    claim = os.path.join(out, "attempt.started")
    if os.path.exists(claim):
        return f"a platform retry of a walk that already ran in {out}: refused, so it repeats no build or start the first attempt made"
    os.makedirs(out, exist_ok=True)
    open(claim, "w").close()
    return ""
