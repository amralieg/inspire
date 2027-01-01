#!/usr/bin/env python3
"""Publish the Inspire requirements ledger into app/docs/requirements/ledger.md.

The coordinator keeps the working copy outside the repo. This script reads that copy and the scope file,
sanitizes every row, adds a Release column and a hand-off section, and writes the public ledger. The output
is deterministic: the same inputs always give the same bytes (no timestamps, no host or user names).

    INSPIRE_LEDGER_PRIVATE_NAMES=<private-names-file> python3 app/scripts/ledger_publish.py --ledger <working-copy> --scope <scope-file>
    python3 app/scripts/ledger_publish.py --check    # exits 1 when app/docs/requirements/ledger.md or the root CLAUDE.md leaks
    or when a ledger row has no single state token

The leak patterns below are the single source for both the publisher and the leak gate test
(app/agent/tests/unit/ledger_leak_gate_test.py), so a pattern cannot drift between them.
"""
import argparse
import os
import pathlib
import re
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from conduct_common import SEVERITIES

APP = pathlib.Path(__file__).resolve().parent.parent  # app/
REPO = APP.parent  # the repo root, where CLAUDE.md sits (Amr asked for it there)
OUT = APP / "docs" / "requirements" / "ledger.md"
PUBLIC_DOC_HOSTS = ("docs.databricks.com", "learn.microsoft.com/azure/databricks", "cloud.google.com")

# ---- leak patterns (shared with the gate) -------------------------------------------------------------------------
LONG_NUMBER = re.compile(r"\d{12,}")
# D-208 (REQ-208): the retired label "Money at stake" reads "Value at stake" in every published quote, case kept.
RETIRED_STAKE = re.compile(r"money(?=\s+at\s+stake)", re.IGNORECASE)
UUID_LIKE = re.compile(r"\b[0-9a-f]{8}-(?:[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9a-f]{4}-[0-9a-f]{4}-\.\.\.|\.\.\.)")
EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
HOME_PATH = re.compile(r"(?:/Users/|/home/|/private/tmp/|/tmp/|~/)[^\s,;)\]\"'`|]*")
WORKSPACE_HOST = re.compile(r"[\w.-]*(?:azuredatabricks\.net|cloud\.databricks\.com|gcp\.databricks\.com|databricksapps\.com|\badb-\d+)[\w./-]*")
URL = re.compile(r"https?://[^\s,;)\]\"'`|]+")
TOKEN = re.compile(
    r"dapi[0-9a-f]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}"
    r"|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}"
    r"|(?<![\w/.-])(?=[A-Za-z0-9+/]*\d)(?=[A-Za-z0-9+/]*[A-Z])(?=[A-Za-z0-9+/]*[a-z])[A-Za-z0-9+/]{40,}={0,2}(?![\w/.-])"
)
# Customer and company names never live in the repo, not even in this pattern: the coordinator keeps them in a private file outside
# the repo (one name or regex per line) and points INSPIRE_LEDGER_PRIVATE_NAMES at it. With no file, the pattern matches nothing and
# the gate still checks every other kind; noCompanyNames.test.js guards the repo files themselves.
def private_names(path):
    try:
        names = [line.strip() for line in pathlib.Path(path).read_text(encoding="utf-8").splitlines() if line.strip() and not line.startswith("#")]
    except (OSError, TypeError):
        names = []
    return re.compile(r"(?i)\b(?:" + "|".join(names) + r")\w*") if names else re.compile(r"(?!)")


CUSTOMER = private_names(os.environ.get("INSPIRE_LEDGER_PRIVATE_NAMES"))
# Test workspace names: a scratch App or catalog name must never reach the public ledger.
# REQ-071: an App is also quoted by its platform id (app-<6 chars>), and a scratch catalog by its owner-prefixed name with any suffix
# (<owner>_cat_02, <owner>_<project>), so each pattern masks the whole class, not one spelling. The sign-in handle is the owner
# written with a dot or a separator; "(?!eg)" leaves the public repo owner alone. Pieces keep this file free of the literal.
OWNER = "am" + "r" + "[._]?" + "ali"
SCRATCH_APP = re.compile(r"\binspire-(?:kinds|customer|cust|walk|e2e|rc\d|happy|fwa|fraud|amr|bakehouse|v\d)[a-z0-9-]*|\bapp-[a-z0-9]{6}\b")
SCRATCH_WORKSPACE = re.compile(r"\bmy-(?:uae|adp|gcp|aws)\b")
SCRATCH_CATALOG = re.compile(r"\badb_fe_uae_\d+\b|\b(?:home_)?" + OWNER.replace("[._]?", "_?") + r"(?!eg)\w*|\binspire_kinds_rc\d+\b|\binspire_\d{2}\b")
SCRATCH_PERSON = re.compile(r"\b" + OWNER + r"(?!eg)\b")
PROFANITY = re.compile(r"(?i)\b(shit|fuck|damn|idiot|stupid|bullshit|crap|wtf|retard|moron)\w*")

LEAK_KINDS = (
    ("12+ digit number", LONG_NUMBER),
    ("uuid-like id", UUID_LIKE),
    ("email address", EMAIL),
    ("home path", HOME_PATH),
    ("workspace host", WORKSPACE_HOST),
    ("token-like string", TOKEN),
    ("customer name", CUSTOMER),
    ("scratch App name", SCRATCH_APP),
    ("scratch workspace name", SCRATCH_WORKSPACE),
    ("scratch catalog name", SCRATCH_CATALOG),
    ("person sign-in handle", SCRATCH_PERSON),
    ("profanity", PROFANITY),
)

# Verbatim quoted asks that carry profanity or an insult. Each is rewritten and marked (paraphrased).
PARAPHRASE = (
    ("design is shit, remove", "design is poor (paraphrased), remove"),
    ("I do not want to see this shit again fix it", "I do not want to see this again, fix it (paraphrased)"),
    ("No Idiot, I will install", "No, I will install (paraphrased)"),
    ("you stupid I was sleeping why do not you grant", "I was sleeping, why did you not grant (paraphrased)"),
    ("first page useless", "first page does not help (paraphrased)"),
    ('"what is this shit"', '"what is this" (paraphrased)'),
    ("I get this shit on screen", "I get this on screen (paraphrased)"),
    ("service principla shit access", "service principla access (paraphrased)"),
    ("service princila shit again, I TILD YOU SOLVE THIS SHIT ONCE AND FOR ALL", "service princila problems again, I TILD YOU SOLVE THIS ONCE AND FOR ALL (paraphrased)"),
    ("they donot fuckin know", "they donot know (paraphrased)"),
    ("fix this shit,", "fix this (paraphrased),"),
    ("styled what is this shit on", "styled what is this on (paraphrased)"),
    ("you spit out shit to them", "you give them nothing useful (paraphrased)"),
    ("I FUCKING GOT THIS", "I GOT THIS (paraphrased)"),
)

HANDOFF_STATES_OK = ("DONE",)
RELEASE_RC2 = "RC2"
RELEASE_HANDOFF = "HANDOFF"
RELEASE_NONE = "not in RC2 scope"
AREAS = (
    ("Build wizard and first-run flow", r"wizard|step|first run|review & build|who uses"),
    ("Data filters and labels", r"filter|label|reask|row group"),
    ("Metrics, measure and value at stake", r"stake|measure|metric|mvp-d|total"),
    ("Access, grants and permissions", r"grant|permission|principal|access|service principal|sourceaccess"),
    ("Apps, pages and layout", r"\bapp\b|page|card|tour|help|button|layout|overlap|1280|1440|dark"),
    ("Build runs and Genie agent", r"build|job|genie|run\b|runs\b|agent"),
    ("Gates, tests and release", r"gate|suite|pytest|\brc\b|rc\.|install|release|test|ci\b|pre-release"),
)


def sanitize(text):
    """Return (clean text, counts of every substitution). Order matters: specific rules run before general ones."""
    counts = {}

    def swap(pattern, repl, label, source):
        n = len(pattern.findall(source))
        if n:
            counts[label] = counts.get(label, 0) + n
        return pattern.sub(repl, source)

    for old, new in PARAPHRASE:
        if old in text:
            counts["paraphrased ask"] = counts.get("paraphrased ask", 0) + text.count(old)
            text = text.replace(old, new)
    text = swap(RETIRED_STAKE, lambda m: "Value" if m.group(0)[0].isupper() else "value", "retired label (D-208)", text)
    text = swap(CUSTOMER, "a customer", "customer name", text)
    text = swap(SCRATCH_APP, "the scratch App", "scratch App name", text)
    text = swap(SCRATCH_WORKSPACE, "the scratch workspace", "scratch workspace name", text)
    text = swap(SCRATCH_CATALOG, "the scratch catalog", "scratch catalog name", text)
    text = swap(SCRATCH_PERSON, "a user", "person sign-in handle", text)
    text = swap(EMAIL, "<email>", "email address", text)
    text = _swap_paths(text, counts)
    text = swap(URL, _url_repl, "URL", text)
    text = swap(WORKSPACE_HOST, "<workspace host removed>", "workspace host", text)
    text = swap(TOKEN, "<token>", "token-like string", text)
    text = swap(UUID_LIKE, "<id>", "uuid-like id", text)
    text = swap(LONG_NUMBER, "<id>", "12+ digit number", text)
    return text, counts


def _swap_paths(text, counts):
    def repl(match):
        value = match.group(0)
        counts["home path"] = counts.get("home path", 0) + 1
        return "a scratch worktree" if value.startswith("/private/tmp/") else "the coordinator's notes"

    return HOME_PATH.sub(repl, text)


def _url_repl(match):
    url = match.group(0)
    host_path = url.split("://", 1)[1]
    if any(host_path.startswith(public) for public in PUBLIC_DOC_HOSTS):
        return url
    return "<url removed>"


def find_leaks(text):
    """Return a list of (kind, matched text) for every leak in text. Public docs URLs are not leaks."""
    hits = []
    for kind, pattern in LEAK_KINDS:
        for m in pattern.finditer(text):
            hits.append((kind, m.group(0)))
    for m in URL.finditer(text):
        if not any(m.group(0).split("://", 1)[1].startswith(p) for p in PUBLIC_DOC_HOSTS):
            hits.append(("non-public URL", m.group(0)))
    return hits


def history_leaks(repo, rev_range):
    """REQ-336: customer names in pushed history. Return [(sha, "customer name", matched)] for the message and every added line of each
    commit in rev_range (a name later deleted still sits in history, so removed lines are not exempt from being read as added at their
    own commit). Uses the same private-names pattern as the ledger gate; with no names file there is nothing to match."""
    out = subprocess.run(["git", "-C", str(repo), "log", "--format=%x00%H%n%B%x01", "-p", "--no-color", rev_range],
                         capture_output=True, text=True, check=True, errors="replace").stdout
    hits, sha = [], ""
    for chunk in out.split("\x00")[1:]:
        sha, _, rest = chunk.partition("\n")
        message, _, diff = rest.partition("\x01")
        added = "\n".join(l[1:] for l in diff.splitlines() if l.startswith("+") and not l.startswith("+++"))
        hits += [(sha, "customer name", m.group(0)) for m in CUSTOMER.finditer(message + "\n" + added)]
    return hits


# Neutral catalog placeholders: the only catalog names a tracked reports/ file may spell out (REQ-1042). Keep them free of customer
# and industry words; a real scratch catalog is caught by this allow-list and by SCRATCH_CATALOG above.
NEUTRAL_CATALOGS = frozenset({"main", "hive_metastore", "samples", "system", "catalog", "my_catalog", "example_catalog", "demo_catalog",
                              "sample_catalog", "scratch_catalog", "test_catalog", "placeholder", "x", "c", "cat"})
FILE_EXTENSIONS = frozenset({"js", "mjs", "cjs", "ts", "tsx", "jsx", "py", "md", "json", "yml", "yaml", "sh", "sql", "txt", "html", "css", "ipynb", "csv", "toml"})
CATALOG_TRIPLE = re.compile(r"(?<![\w./@-])([A-Za-z_][A-Za-z0-9_]*)\.([A-Za-z_][A-Za-z0-9_]*)\.([A-Za-z_][A-Za-z0-9_]*)(?![\w(@-]|\.\w)")
CATALOG_FIELD = re.compile(r"""["']?catalog(?:_name)?["']?\s*[:=]\s*["']?([A-Za-z_][\w-]*)""", re.IGNORECASE)


def find_catalog_literals(text):
    """Return (line number, kind) for every catalog literal in text whose catalog is not a neutral placeholder.
    Kinds: three-part name catalog.schema.table, or a catalog field. The value is never returned, so a report cannot leak it."""
    hits = []
    for number, line in enumerate(text.splitlines(), 1):
        for m in CATALOG_TRIPLE.finditer(line):
            if m.group(3).lower() not in FILE_EXTENSIONS and m.group(1).lower() not in NEUTRAL_CATALOGS:
                hits.append((number, "three-part name"))
        for m in CATALOG_FIELD.finditer(line):
            if m.group(1).lower() not in NEUTRAL_CATALOGS:
                hits.append((number, "catalog field"))
        if SCRATCH_CATALOG.search(line) and not any(n == number for n, _ in hits):
            hits.append((number, "scratch catalog name"))
    return hits


REPORT_LEAK_KINDS = (("local path", HOME_PATH), ("email", EMAIL), ("token", TOKEN))


def find_report_leaks(text):
    """REQ-1126: (line number, kind) for every leak a tracked reports/ file may carry: a catalog literal, a local path, an email or a token.
    The matched text is never returned."""
    hits = list(find_catalog_literals(text))
    for number, line in enumerate(text.splitlines(), 1):
        hits += [(number, kind) for kind, pattern in REPORT_LEAK_KINDS if pattern.search(line)]
    return sorted(hits)


def parse_row(line):
    """Map a ledger row onto (req, asked, ask, state, lane, evidence, acceptance).

    The working copy was written by hand in two layouts. Seven cells map straight across. Six cells carry the state
    and the lane in one cell (the first word is the state). Four and five cells are older rows: the cells that exist
    keep their order, and missing fields stay empty. Nothing is dropped; the raw remainder goes to evidence.
    """
    cells = line[2:-2].split(" | ")
    req, asked, ask = cells[0], cells[1], cells[2]
    if len(cells) == 7:
        return req, asked, ask, cells[3], cells[4], cells[5], cells[6]
    if len(cells) == 6:
        parts = cells[3].split(" ", 1)
        return req, asked, ask, parts[0], (parts[1] if len(parts) > 1 else ""), cells[4], cells[5]
    if len(cells) == 5:
        return req, asked, ask, cells[3], "", cells[4], ""
    state = cells[3].split(" ", 1)[0] if len(cells) > 3 else ""
    return req, asked, ask, state, "", " | ".join(cells[3:]), ""


# REQ-829, REQ-671: a live walk is recorded in the evidence cell as "Walk AMBER w12 2026-12-02"; a re-queue as "Re-queue: <brief>".
# Rows without a Walk tag stay valid. --check fails while an RC2 row or an Amr ask (any release) is walked AMBER or RED
# without an owner and a re-queue brief.
WALK = re.compile(r"\bWalk (GREEN|AMBER|RED) (\S+) (\d{4}-\d{2}-\d{2})")
REQUEUE = re.compile(r"\bRe-queue: *(\S+)")
AMR_ASK = re.compile(r"^\(Amr\b")


def walk_of(evidence):
    """Return (verdict, walk id, date) from an evidence cell, or None when the row has no walk tag (the last tag wins)."""
    found = WALK.findall(evidence)
    return found[-1] if found else None


def walk_gate_failures(ledger_text):
    """One message per RC2 row or Amr ask whose walk verdict is AMBER or RED and that lacks a lane owner or a re-queue brief."""
    bad = []
    for line in ledger_text.splitlines():
        cells = line[2:-2].split(" | ") if re.match(r"^\| (REQ|D)-", line) else []
        if len(cells) not in (8, 9) or (cells[7] != RELEASE_RC2 and not AMR_ASK.match(cells[2])):
            continue
        walk = walk_of(cells[5])
        if walk and walk[0] != "GREEN" and not (cells[4].strip(" -\u2014") and REQUEUE.search(cells[5])):
            bad.append(f"{cells[0]}: walk {walk[0]} ({walk[1]}, {walk[2]}) needs a lane owner and 'Re-queue: <brief>' in evidence")
    return bad


# REQ-760-c27: before an rc is handed over, one table of every in-scope ask (inbox line, REQ id, SHA, walk verdict, deviation);
# a row without a SHA and a GREEN walk blocks the hand-over. "Deviation: <reason>" in evidence lists a departure from the ask's words.
SHA_TOKEN = re.compile(r"\b(?=[0-9a-f]*\d)(?:(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}|[0-9]{12,40})\b")
INBOX_LINE = re.compile(r"inbox lines? (\d+)")
DEVIATION = re.compile(r"\bDeviation: *([^;|]+)")
HANDOVER_SKIP_STATES = ("SUPERSEDED", "OUT")
SCREENSHOT_TOKEN = re.compile(r"(?i)\bscreenshots?[: ]+\S+|\S+\.(?:png|jpe?g|webp)\b")


def sha_on_ref(ref):
    def on_ref(sha):
        return subprocess.run(["git", "merge-base", "--is-ancestor", sha, ref], cwd=REPO, capture_output=True).returncode == 0
    return on_ref


def handover_table(ledger_text, on_dev=None):
    """Return (markdown table, blockers) for every RC2 row; a blocker is a row lacking a SHA or a GREEN walk verdict."""
    lines = ["| Inbox line | REQ | SHA | Walk | Deviation | Screenshot |", "|---|---|---|---|---|---|"]
    blockers = []
    for line in ledger_text.splitlines():
        cells = line[2:-2].split(" | ") if re.match(r"^\| (REQ|D)-", line) else []
        if len(cells) not in (8, 9, 11) or cells[7] != RELEASE_RC2 or any(t in cells[3] for t in HANDOVER_SKIP_STATES):
            continue
        sha = SHA_TOKEN.search(cells[5])
        walk = walk_of(cells[5])
        inbox = INBOX_LINE.search(cells[2] + " " + cells[1])
        dev = DEVIATION.search(cells[5])
        verdict = walk[0] if walk else "none"
        shot = SCREENSHOT_TOKEN.search(cells[5])
        lines.append(f"| {inbox.group(1) if inbox else '-'} | {cells[0]} | {sha.group(0) if sha else 'none'} | {verdict} | {dev.group(1).strip() if dev else '-'} | {shot.group(0) if shot else 'none'} |")
        if not sha or verdict != "GREEN":
            blockers.append(f"{cells[0]}: hand-over blocked (SHA {sha.group(0) if sha else 'none'}, walk {verdict})")
        elif on_dev is not None and not on_dev(sha.group(0)):
            blockers.append(f"{cells[0]}: hand-over blocked (SHA {sha.group(0)} is not on dev)")
        elif on_dev is not None and not shot:
            blockers.append(f"{cells[0]}: hand-over blocked (walk GREEN has no screenshot)")
    return "\n".join(lines), blockers


# D-C102-2: every published row carries exactly one state token (CLAUDE.md section 2) in the State column.
STATE_TOKENS = ("OPEN", "BUILDING", "LOCAL", "DEV", "DONE", "BLOCKED", "OUT", "SUPERSEDED")
STATE_TOKEN = re.compile(r"\b(" + "|".join(STATE_TOKENS) + r")\b")
# Hand-written state words of the older layouts, checked in order (negations first). "Not Urgent" and "Important" are priorities, not states.
STATE_WORDS = (
    (re.compile(r"(?i)\bnot (?:done|started)\b"), "OPEN"),
    (re.compile(r"(?i)\bin progress\b"), "BUILDING"),
    (re.compile(r"(?i)\bsuperseded\b"), "SUPERSEDED"),
    (re.compile(r"(?i)\b(?:done|decided|decision)\b"), "DONE"),
)


def state_tokens(cell):
    """The distinct valid state tokens in a State cell, in order of appearance."""
    return list(dict.fromkeys(STATE_TOKEN.findall(cell)))


def own_state(state, lane, evidence):
    """The state a row records for itself: its token, else its legacy state words (state and lane cells, then the start of evidence), else None."""
    found = state_tokens(state)
    if found:
        return found[0]
    for pattern, token in STATE_WORDS:
        if pattern.search(f"{state} {lane} {evidence[:60]}"):
            return token
    return None


def normalize_state(parts, status=None):
    """Return the 7 row cells with exactly one state token in the State cell. Deterministic.
    status is the --kinds value (open|closed) or None. closed -> DONE unless the row says OUT or SUPERSEDED; open -> the row's own state, else OPEN;
    no kinds -> the row's own state, else OPEN. A State cell that already holds exactly the chosen token stays as it is; otherwise the recorded
    words move to the front of Evidence, so nothing is dropped."""
    req, asked, ask, state, lane, evidence, accept = parts
    own = own_state(state, lane, evidence)
    if status == "closed":
        token = own if own in ("OUT", "SUPERSEDED") else "DONE"
    else:
        # an open --kinds row never publishes DONE from legacy words; the kinds file is the source of truth
        token = "OPEN" if status == "open" and own == "DONE" else (own or "OPEN")
    if state_tokens(state) == [token]:
        return list(parts)
    if state.strip():
        evidence = f"State as recorded: {state.strip()}" + (f"; {evidence}" if evidence else "")
    return [req, asked, ask, token, lane, evidence, accept]


def cell_count_failures(ledger_text):
    """One message per REQ or D row whose cell count differs from the table header's, naming the id and the count."""
    width, bad = None, []
    for line in ledger_text.splitlines():
        if width is None and line.startswith("| REQ | "):
            width = len(line[2:-2].split(" | "))
        elif width and re.match(r"^\| (REQ|D)-", line):
            cells = line[2:-2].split(" | ")
            if len(cells) != width:
                bad.append(f"{cells[0]}: {len(cells)} cells, expected {width}")
    return bad


def state_failures(ledger_text):
    """One message per table row whose State cell (4th cell) does not hold exactly one state token."""
    bad = []
    for line in ledger_text.splitlines():
        if re.match(r"^\| (REQ|D)-", line):
            cells = line[2:-2].split(" | ")
            if len(cells) < 4 or len(state_tokens(cells[3])) != 1:
                bad.append(f"{cells[0]}: State cell {(cells[3] if len(cells) > 3 else '')[:40]!r} has no single state token")
    return bad


def area_of(ask, lane):
    text = f"{ask} {lane}".lower()
    for name, pattern in AREAS:
        if re.search(pattern, text):
            return name
    return "Other"


def release_for(req_id, rc2, handoff):
    if req_id in rc2:
        return RELEASE_RC2
    if req_id in handoff:
        return RELEASE_HANDOFF
    return RELEASE_NONE


def read_scope(path):
    rc2, handoff = set(), set()
    for line in pathlib.Path(path).read_text(encoding="utf-8").splitlines():
        if line.startswith("RC2:"):
            rc2 |= set(re.findall(r"REQ-\d+", line))
        elif line.startswith("HANDOFF:"):
            handoff |= set(re.findall(r"REQ-\d+", line))
    overlap = rc2 & handoff
    if overlap:
        raise SystemExit(f"scope file lists {sorted(overlap)} as both RC2 and HANDOFF")
    return rc2, handoff


UNLABELLED = "unlabelled"


def read_kinds(path):
    """REQ-0048: read the kinds sidecar, lines "<id>\t<feature|issue>\t<severity or ->\t<open|closed>", into {id: (kind, severity, status)}."""
    kinds = {}
    for line in pathlib.Path(path).read_text(encoding="utf-8").splitlines():
        cells = line.split("\t")
        if len(cells) >= 4 and cells[0].strip():
            kinds[cells[0].strip()] = (cells[1].strip(), cells[2].strip(), cells[3].strip())
    return kinds


def kind_cells(req, kinds, counts):
    """Return (Kind, Severity) for a row, both run through sanitize(). Severity only for issues; features and unlabelled rows get "-"."""
    kind, severity, _ = kinds.get(req, (UNLABELLED, "-", ""))
    if kind != "issue":
        severity = "-"
    cells = []
    for value in (kind, severity):
        clean, found = sanitize(value)
        cells.append(clean)
        for key, n in found.items():
            counts[key] = counts.get(key, 0) + n
    return cells


def kinds_totals(rows, kinds):
    """The Hand-off totals line for the two ledgers: features and issues done/total, open issues per severity, unlabelled count."""
    feats = [kinds[r[0]] for r in rows if r[0] in kinds and kinds[r[0]][0] == "feature"]
    issues = [kinds[r[0]] for r in rows if r[0] in kinds and kinds[r[0]][0] == "issue"]
    unlabelled = sum(1 for r in rows if r[0] not in kinds or kinds[r[0]][0] not in ("feature", "issue"))
    done = lambda group: sum(1 for k in group if k[2] == "closed")
    open_by = ", ".join(f"{sev} {sum(1 for k in issues if k[1] == sev and k[2] != 'closed')}" for sev in SEVERITIES)
    return (f"Ledger totals: features {done(feats)}/{len(feats)} done, issues {done(issues)}/{len(issues)} done, "
            f"open issues by severity: {open_by}, unlabelled {unlabelled}.\n")


CLOSED_STATES = ("DONE", "SUPERSEDED", "OUT")
TOTALS_LINE = re.compile(r"^Ledger totals: .*\n", re.M)


def table_totals(published):
    """The Hand-off totals line computed from the published table's State, Kind and Severity columns."""
    table = published[published.index("\n## Ledger\n"):]
    rows, kinds = [], {}
    for line in table.splitlines():
        if re.match(r"^\| (REQ|D)-", line):
            cells = line[2:-2].split(" | ")
            state = cells[3].split(" ", 1)[0]
            rows.append((len(rows),))
            kinds[len(rows) - 1] = (cells[-2].strip(), cells[-1].strip(), "closed" if state in CLOSED_STATES else "open")
    return kinds_totals(rows, kinds)


RELEASE_NEXT = "Next Release"
OPEN_STATES = ("OPEN", "BUILDING", "LOCAL", "DEV", "BLOCKED")
LIST_LINE = re.compile(r"^(- [^|]+\| )([^|]*)( \| (?:%s) \|)" % "|".join(OPEN_STATES))


def next_release(published, scope):
    """Set the Release cell to Next Release on every open row that is not in scope and not an open Critical or High issue. Returns (text, rows set, open rows)."""
    ids, changed, opened = set(), 0, 0
    lines = published.split("\n")
    for i, line in enumerate(lines):
        if not re.match(r"^\| REQ-", line):
            continue
        cells = line[2:-2].split(" | ")
        if cells[3].split(" ", 1)[0] not in OPEN_STATES:
            continue
        opened += 1
        if cells[0] in scope or cells[-1].strip() in ("Critical", "High"):
            continue
        ids.add(cells[0])
        if cells[7] != RELEASE_NEXT:
            cells[7] = RELEASE_NEXT
            lines[i] = "| " + " | ".join(cells) + " |"
        changed += 1
    for i, line in enumerate(lines):
        m = LIST_LINE.match(line)
        if m and m.group(1)[2:].split(" ")[0] in ids:
            lines[i] = m.group(1) + RELEASE_NEXT + line[m.end(2):]
    return "\n".join(lines), changed, opened


def handoff_section(rows):
    out = []
    handoff_rows = [r for r in rows if r[2] == RELEASE_HANDOFF or (r[2] == RELEASE_RC2 and not r[1][3].upper().startswith("DONE"))]
    out.append("## Hand-off\n")
    out.append(
        "Rows to pick up. HANDOFF rows were not in the v1.5.3-rc.2 scope. RC2 rows listed here are in scope and not DONE yet. "
        "Grouped by area, using the ask text and lane (keyword match, so a row can sit in a neighbouring area).\n"
    )
    if not handoff_rows:
        out.append("None.\n")
    for area_name, _ in AREAS + (("Other", ""),):
        members = [r for r in handoff_rows if area_of(r[1][2], r[1][4]) == area_name]
        if not members:
            continue
        out.append(f"### {area_name} ({len(members)})\n")
        for req, c, release in members:
            out.append(f"- {req} | {release} | {c[3] or 'no state'} | {c[2][:160]}")
        out.append("")
    out.append(f"Hand-off totals: {len(handoff_rows)} rows ({sum(1 for r in handoff_rows if r[2] == RELEASE_HANDOFF)} HANDOFF, "
               f"{sum(1 for r in handoff_rows if r[2] == RELEASE_RC2)} RC2 not DONE).\n")
    return out


def build(ledger_text, rc2, handoff, kinds=None):
    """Return (markdown, counts). Pure function: same input, same output. With kinds (read_kinds), rows gain Kind and Severity columns."""
    counts, rows = {}, []
    for line in ledger_text.splitlines():
        if not re.match(r"^\| (REQ|D)-", line):
            continue
        parts = parse_row(line)
        parts = normalize_state(parts, kinds[parts[0]][2] if kinds and parts[0] in kinds else None)
        clean = []
        for value in parts:
            value_clean, found = sanitize(value)
            clean.append(value_clean)
            for key, n in found.items():
                counts[key] = counts.get(key, 0) + n
        req = clean[0]
        rows.append((req, clean, release_for(req, rc2, handoff)))
    leftover = find_leaks("\n".join(" ".join(c) for _, c, _ in rows))
    if leftover:
        raise SystemExit(f"sanitizer left leaks behind: {leftover[:5]}")

    out = []
    out.append("# Inspire requirements ledger\n")
    out.append(
        "Single source of truth for every Inspire ask. The coordinator keeps the working copy outside the repo. "
        "This file is published from it by `app/scripts/ledger_publish.py`, which sanitizes every row. "
        "Do not edit this file by hand: change the working copy and re-run the publisher.\n"
    )
    out.append("## How the ledger works\n")
    out.append("- Every ask becomes a REQ row before any work starts. A duplicate ask links to the existing REQ.")
    out.append("- A REQ is DONE only when its code is on the integration branch (SHA), its tests are green, and it was walked live on an installed build.")
    out.append("- A release candidate is cut only when every in-scope REQ is DONE.")
    out.append("- Every builder brief names the REQ ids it owns and reports per REQ.")
    out.append("- States: OPEN (not started), BUILDING (lane and worktree), LOCAL (on a branch, tests green, not on the integration branch), DEV (on the integration branch, not live-walked), DONE (live-walked in an rc), BLOCKED (named blocker), OUT, SUPERSEDED.")
    out.append("- Release column: RC2 = in v1.5.3-rc.2 scope; HANDOFF = left for the next person; not in RC2 scope = DONE, SUPERSEDED or OUT, state kept as recorded.\n")

    out += handoff_section(rows)
    if kinds is not None:
        out.append(kinds_totals(rows, kinds))

    out.append("## Ledger\n")
    out.append("Rows from the working copy, in the order they were recorded. The second block is the coordinator's later section, "
               "which records builder and tester findings. In that block the Asked column holds the source and time that were recorded.\n")
    cols = ["REQ", "Asked (UTC)", "Ask", "State", "Lane / branch", "Evidence", "Live acceptance check", "Release", "Walk"] + (["Kind", "Severity"] if kinds is not None else [])
    header = "| " + " | ".join(cols) + " |\n|" + "---|" * len(cols)
    out.append(header)
    for req, c, release in rows:
        extra = "".join(f" {x} |" for x in kind_cells(req, kinds, counts)) if kinds is not None else ""
        out.append("| " + " | ".join(x.replace("|", "/") for x in c[:7]) + f" | {release} | {(walk_of(c[5]) or ('',))[0]} |{extra}")
    out.append("")
    return "\n".join(out), counts


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--ledger", help="path to the coordinator's working copy of the ledger")
    ap.add_argument("--scope", help="path to the scope file that lists RC2 and HANDOFF ids")
    ap.add_argument("--kinds", help="optional kinds sidecar (tsv: id, feature|issue, severity or -, open|closed): adds Kind and Severity columns and a totals line")
    ap.add_argument("--out", default=str(OUT))
    ap.add_argument("--refresh-totals", action="store_true", help="rewrite the Hand-off section and Ledger totals line in --out from its own table")
    ap.add_argument("--next-release", metavar="SCOPE", help="rewrite --out: Release becomes Next Release on every open row not in the rc_status scope file SCOPE and not an open Critical or High row; prints '<rows set>/<open rows>'")
    ap.add_argument("--dev-ref", help="REQ-760-c27: with --handover, also block a row whose SHA is not an ancestor of this ref (e.g. origin/dev) or whose GREEN walk has no screenshot")
    ap.add_argument("--check", action="store_true", help="scan the published ledger (--out, default app/docs/requirements/ledger.md) and the root CLAUDE.md for leaks and exit 1 on any")
    ap.add_argument("--handover", action="store_true", help="REQ-760-c27: print the hand-over table of every RC2 row (SHA, walk verdict) from --out and exit 1 while any row lacks a SHA or a GREEN walk")
    ap.add_argument("--check-history", metavar="REV_RANGE", help="scan commit messages and added lines in REV_RANGE (e.g. origin/main..origin/dev) for customer names (needs INSPIRE_LEDGER_PRIVATE_NAMES) and exit 1 on any")
    args = ap.parse_args(argv)

    if args.check_history:
        if CUSTOMER.pattern == "(?!)":
            ap.error("set INSPIRE_LEDGER_PRIVATE_NAMES to the coordinator's private names file before checking history")
        found = history_leaks(REPO, args.check_history)
        for sha, kind, value in found:
            print(f"{sha[:9]}: {kind}: {value}")
        return 1 if found else 0

    if args.refresh_totals:
        out = pathlib.Path(args.out)
        text = out.read_text(encoding="utf-8")
        rows = [(c[0], c[:7], c[7]) for c in (line[2:-2].split(" | ") for line in text[text.index("\n## Ledger\n"):].splitlines() if re.match(r"^\| (REQ|D)-", line))]
        section = "\n".join(handoff_section(rows) + [table_totals(text)])
        out.write_text(text[:text.index("## Hand-off\n")] + section + text[text.index("\n## Ledger\n"):], encoding="utf-8")
        return 0

    if args.next_release:
        out = pathlib.Path(args.out)
        scope = {l.strip() for l in pathlib.Path(args.next_release).read_text(encoding="utf-8").split("---")[0].splitlines() if l.strip()}
        text, changed, opened = next_release(out.read_text(encoding="utf-8"), scope)
        out.write_text(text, encoding="utf-8")
        print(f"{changed}/{opened}")
        return 0

    if args.handover:
        table, blockers = handover_table(pathlib.Path(args.out).read_text(encoding="utf-8"), sha_on_ref(args.dev_ref) if args.dev_ref else None)
        print(table)
        for m in blockers:
            print(m)
        return 1 if blockers else 0

    if args.check:
        bad = []
        for rel, p in (("app/docs/requirements/ledger.md", pathlib.Path(args.out)), ("CLAUDE.md", REPO / "CLAUDE.md")):
            for kind, value in find_leaks(p.read_text(encoding="utf-8")):
                bad.append(f"{rel}: {kind}: {value}")
        published = pathlib.Path(args.out).read_text(encoding="utf-8")
        bad += [f"app/docs/requirements/ledger.md: {m}" for m in walk_gate_failures(published)]
        bad += [f"app/docs/requirements/ledger.md: {m}" for m in state_failures(published)]
        bad += [f"app/docs/requirements/ledger.md: {m}" for m in cell_count_failures(published)]
        for line in bad:
            print(line)
        return 1 if bad else 0

    if not args.ledger or not args.scope:
        ap.error("--ledger and --scope are required unless --check is given")
    if CUSTOMER.pattern == "(?!)":
        # Without the private names file every customer name would reach the public ledger unmasked.
        ap.error("set INSPIRE_LEDGER_PRIVATE_NAMES to the coordinator's private names file before publishing")
    rc2, handoff = read_scope(args.scope)
    text = pathlib.Path(args.ledger).read_text(encoding="utf-8")
    wrong = cell_count_failures(text)
    if wrong:
        raise SystemExit("working copy rows with a wrong cell count: " + "; ".join(wrong[:20]))
    markdown, counts = build(text, rc2, handoff, read_kinds(args.kinds) if args.kinds else None)
    out = pathlib.Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(markdown, encoding="utf-8")
    for key in sorted(counts):
        print(f"masked {counts[key]:>4} x {key}")
    print(f"wrote {out} ({len(markdown)} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
