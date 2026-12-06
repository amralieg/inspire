"""REQ-806 drill harness: inventory shape, diff finds a planted leftover, grants flags a planted extra privilege."""
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "release"))
from drill import core  # noqa: E402
from drill.__main__ import main  # noqa: E402


class FakeClient:
    def __init__(self, tables=("t1", "t2"), extra_grant=None, flags=(), counts=None):
        self._tables, self._extra, self._flags = tables, extra_grant, flags
        self.counts = counts or {}

    def app(self, name):
        return {"name": name, "url": "https://x", "sp_client_id": "sp-1", "sp_name": "app-sp"}

    def jobs(self, name_contains=""):
        return [{"job_id": 1, "name": "inspire-discovery", "run_as": None}]

    def schemas(self, catalog):
        return ["inspire", "information_schema"]

    def tables(self, catalog, schema):
        return [{"name": t, "type": "MANAGED"} for t in self._tables]

    def volumes(self, catalog, schema):
        return ["vol"]

    def secret_scopes(self):
        return ["inspire-scope", "other"]

    def effective_grants(self, kind, name, principal):
        base = {"catalog": ["USE_CATALOG"], "schema": ["SELECT", "USE_SCHEMA"]}.get(kind, [])
        if self._extra and (kind, name) == self._extra[:2]:
            base = base + [self._extra[2]]
        return sorted(base)

    def principal_flags(self, principal):
        return list(self._flags)

    def sql(self, statement):
        if "COUNT(*)" in statement and "GROUP BY" not in statement:
            return [{"n": self.counts.get("src", 5)}]
        return []


ALLOW = {"allow": ["CATALOG:USE_CATALOG", "SCHEMA:SELECT", "SCHEMA:USE_SCHEMA"]}


def inv(client, **kw):
    return core.inventory(client, "inspire-ai", "cat", **kw)


def test_inventory_shape():
    r = inv(FakeClient(), count_tables=["a.b.src"])
    assert set(r) >= {"app", "jobs", "schemas", "tables", "volumes", "secret_scopes", "grants", "row_counts"}
    assert r["schemas"] == ["cat.inspire"] and r["tables"] == ["cat.inspire.t1", "cat.inspire.t2"]
    assert r["volumes"] == ["cat.inspire.vol"] and r["secret_scopes"] == ["inspire-scope"]
    assert "CATALOG cat USE_CATALOG" in r["grants"] and r["row_counts"] == {"a.b.src": 5}


def test_diff_finds_planted_leftover_and_missing():
    before = inv(FakeClient())
    assert core.diff(before, inv(FakeClient()))["ok"]
    left = core.diff(before, inv(FakeClient(tables=("t1", "t2", "stray"))))
    assert left["leftovers"]["tables"] == ["cat.inspire.stray"] and not left["ok"]
    assert core.diff(before, inv(FakeClient(tables=("t1",))))["missing"]["tables"] == ["cat.inspire.t2"]
    assert core.diff(before, inv(FakeClient()), expect_empty=True)["leftovers"]["tables"]


def test_diff_flags_changed_source_row_count():
    b, a = inv(FakeClient(), count_tables=["a.b.src"]), inv(FakeClient(counts={"src": 4}), count_tables=["a.b.src"])
    assert core.diff(b, a)["row_count_changes"] == {"a.b.src": {"before": 5, "after": 4}}


def dump(client):
    i = inv(client)
    return core.grant_rows(client, "sp-1", "cat", ["inspire"], i["tables"], i["volumes"])


def test_grants_ok_then_flags_planted_extra_privilege():
    assert core.check_grants(dump(FakeClient()), core.load_allow(ALLOW))["ok"]
    bad = core.check_grants(dump(FakeClient(extra_grant=("schema", "cat.inspire", "ALL_PRIVILEGES"))), core.load_allow(ALLOW))
    assert not bad["ok"] and bad["extra"] == ["SCHEMA cat.inspire ALL_PRIVILEGES"] and bad["forbidden"] == bad["extra"]
    flagged = core.check_grants(dump(FakeClient(flags=["METASTORE_OWNER"])), core.load_allow(ALLOW))
    assert flagged["flags"] == ["METASTORE_OWNER"] and not flagged["ok"]


class AuditFake(FakeClient):
    def __init__(self, labels, rows=3):
        super().__init__()
        self.labels, self.rows = labels, rows

    def sql(self, s):
        if s.startswith("DESCRIBE TABLE"):
            return [{"col_name": "session_id"}, {"col_name": "domain"}]
        if s.startswith("DESCRIBE DETAIL"):
            return [{"sizeInBytes": 10}]
        if "GROUP BY" in s:
            return [{"label": k, "n": v} for k, v in self.labels.items()]
        return [{"n": self.rows}]


def test_audit_run_flags_blank_label_and_count_mismatch():
    ok = core.audit_run(AuditFake({"a": 2, "b": 1}), "c", "s", "7", expect_usecases=3)
    assert ok["ok"], ok["problems"]
    bad = core.audit_run(AuditFake({"a": 2, "": 1}), "c", "s", "7", expect_usecases=4)
    assert not bad["ok"] and any("empty domain" in p for p in bad["problems"]) and any("!= expected 4" in p for p in bad["problems"])


def test_cli_exit_codes(tmp_path):
    a, b = tmp_path / "a.json", tmp_path / "b.json"
    main(["--out", str(a), "inventory", "--app", "x", "--catalog", "cat"], client=FakeClient())
    main(["--out", str(b), "inventory", "--app", "x", "--catalog", "cat"], client=FakeClient(tables=("t1", "t2", "stray")))
    assert main(["diff", str(a), str(a)]) == 0 and main(["diff", str(a), str(b)]) == 1
    allow = tmp_path / "allow.json"
    allow.write_text(json.dumps(ALLOW))
    assert main(["grants", "--app", "x", "--catalog", "cat", "--allow", str(allow)], client=FakeClient()) == 0
    assert main(["grants", "--app", "x", "--catalog", "cat", "--allow", str(allow)],
                client=FakeClient(extra_grant=("catalog", "cat", "ALL_PRIVILEGES"))) == 1
