"""Leak gate for the public requirements ledger and CLAUDE.md.

The leak patterns live in app/scripts/ledger_publish.py and are shared with the publisher, so the publisher and this gate
cannot drift apart. The gate fails when app/docs/requirements/ledger.md or the root CLAUDE.md carries a 12-plus digit number, an email
address, a workspace host, a home path, a token-like string, a customer name, a scratch App or catalog name, or a profanity.
Must-fail cases plant each leak and must be caught. Must-keep cases show that public docs URLs and short ids pass.
"""
import pathlib
import sys

import pytest

APP = pathlib.Path(__file__).resolve().parents[3]  # app/
REPO = APP.parent  # the repo root, where CLAUDE.md sits
sys.path.insert(0, str(APP / "scripts"))
import os  # noqa: E402
import tempfile  # noqa: E402

# The gate plants made-up company names; the real list lives outside the repo (INSPIRE_LEDGER_PRIVATE_NAMES).
_NAMES = tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False)
_NAMES.write("contoso\nfabrikam\nnorthwind\n" + (pathlib.Path(os.environ["INSPIRE_LEDGER_PRIVATE_NAMES"]).read_text(encoding="utf-8")
                                                if os.environ.get("INSPIRE_LEDGER_PRIVATE_NAMES") else ""))
_NAMES.close()
os.environ["INSPIRE_LEDGER_PRIVATE_NAMES"] = _NAMES.name
import ledger_publish as lp  # noqa: E402

PUBLIC_FILES = (APP / "docs" / "requirements" / "ledger.md", REPO / "CLAUDE.md")


def kinds(text):
    return sorted({kind for kind, _ in lp.find_leaks(text)})


def test_public_ledger_and_claude_md_have_no_leaks():
    leaks = {}
    for rel in PUBLIC_FILES:
        found = lp.find_leaks(rel.read_text(encoding="utf-8"))
        if found:
            leaks[str(rel)] = found[:10]
    assert leaks == {}


@pytest.mark.parametrize(
    "planted, kind",
    [
        ("run 40478529397665 failed", "12+ digit number"),
        ("job 712d7c96-0000-0000-0000-000000000000 failed", "uuid-like id"),
        ("ask the owner at someone.example@example.com", "email address"),
        ("working in /Users/someone/work/inspire", "home path"),
        ("working in /private/tmp/inspire_scratch/wt/x", "home path"),
        ("reads ~/claude/inspire/notes.md", "home path"),
        ("workspace adb-1234 is up", "workspace host"),
        ("the host name ws.cloud.databricks.com", "workspace host"),
        ("token dapi" + "0123456789abcdef" * 2, "token-like string"),
        ("token ghp_" + "A1b2C3d4E5f6G7h8I9j0K1l2M3n4", "token-like string"),
        ("key " + "Zm9vYmFyYmF6cXV4" * 3 + "Q1ZyMw==", "token-like string"),
        ("the Contoso programme", "customer name"),
        ("the Fabrikam account", "customer name"),
        ("the Northwind renewal", "customer name"),
        ("the scratch App inspire-customer-fraud-v2", "scratch App name"),
        ("workspace my-uae is up", "scratch workspace name"),
        ("catalog adb_fe_uae_01.default.t", "scratch catalog name"),
        ("the shit design", "profanity"),
        ("you stupid", "profanity"),
    ],
)
def test_must_fail_planted_leak_is_caught(planted, kind):
    assert kind in kinds(planted), f"{kind!r} must be caught in {planted!r}"


@pytest.mark.parametrize(
    "text",
    [
        "see https://docs.databricks.com/en/data-governance/unity-catalog/index.html",
        "see https://learn.microsoft.com/azure/databricks/getting-started",
        "a short id 4321 and a sha f80540dd9 are fine",
        "the version v1.5.3-rc.2 is fine",
        "Tokyo Tidbits and the bakehouse and nyctaxi samples are fine",
        "a plain 11-digit 12345678901 stays",
    ],
)
def test_must_keep_public_text_passes(text):
    assert lp.find_leaks(text) == [], f"must keep {text!r}"


OWNER = "am" + "r"  # pieces: this file adds no real handle to the diff it guards
HANDLES = {
    "dotted sign-in handle": OWNER + "." + "ali",
    "underscored catalog with suffix": OWNER + "_" + "ali_cat_02",
    "joined catalog with project suffix": OWNER + "ali_project",
}


@pytest.mark.parametrize("name", sorted(HANDLES))
def test_req071_owner_handle_and_catalog_variants_are_masked(name):
    """REQ-071: the publisher masked only one spelling, so dotted handles, suffixed catalogs and App ids reached the public ledger."""
    planted = f"Ask {HANDLES[name]} to grant it; the App (app-zq9x4k) reads {HANDLES[name]}.sales.orders"
    assert lp.find_leaks(planted), "the gate must see the planted names"
    clean, counts = lp.sanitize(planted)
    assert lp.find_leaks(clean) == [] and HANDLES[name] not in clean and "app-zq9x4k" not in clean, clean
    assert counts["scratch App name"] == 1


def test_req0847_gate_flags_dotted_sign_in_handle_alone():
    """REQ-0847: the publisher masked the dotted handle but the gate did not flag it, so a hand-edited ledger row could carry it."""
    assert lp.find_leaks("Ask " + HANDLES["dotted sign-in handle"] + " to grant it"), "the gate must flag the handle by itself"


def test_req071_public_repo_owner_handle_is_kept():
    assert lp.sanitize("see github.com/" + OWNER + "alieg/inspire")[0].endswith(OWNER + "alieg/inspire")


def test_sanitizer_removes_every_planted_leak():
    raw = (
        'REQ-9 | 11-13 | run 40478529397665 by someone@example.com at /Users/someone/x, '
        'host adb-123 is in the notes, token dapi' + "0123456789abcdef" * 2 + ', '
        'catalog amr_ali.sales.orders, app inspire-walk-rc2-planning, workspace my-uae, '
        '"the Contoso programme", "design is shit, remove"'
    )
    clean, counts = lp.sanitize(raw)
    assert lp.find_leaks(clean) == [], clean
    assert counts["12+ digit number"] == 1 and counts["email address"] == 1
    assert counts["paraphrased ask"] == 1


def test_publish_is_deterministic_and_marks_scope():
    ledger = (
        "| REQ | Asked (UTC) | Ask | State | Lane / branch | Evidence | Live acceptance check |\n"
        "|---|---|---|---|---|---|---|\n"
        "| REQ-001 | 11-10 | first ask | DONE (live) | lane a | ev | check |\n"
        "| REQ-002 | 11-10 | second ask | OPEN | lane b | ev 40478529397665 | check |\n"
        "| D-1 | 11-13 | a decision | DONE coordinator | b | c | d |\n"
    )
    rc2, handoff = {"REQ-001"}, {"REQ-002"}
    first, _ = lp.build(ledger, rc2, handoff)
    second, _ = lp.build(ledger, rc2, handoff)
    assert first == second, "the publisher must be deterministic"
    assert "| REQ-001 | 11-10 | first ask | DONE (live) | lane a | ev | check | RC2 |" in first
    assert "| REQ-002 | 11-10 | second ask | OPEN | lane b | ev <id> | check | HANDOFF |" in first
    assert "| D-1 | 11-13 | a decision | DONE coordinator | b | c | d | not in RC2 scope |" in first
    assert "- REQ-002 | HANDOFF | OPEN | second ask" in first, "a HANDOFF row is listed in the hand-off section"
    assert "REQ-001 | RC2 | DONE" not in first.split("## Ledger")[0], "a DONE RC2 row is not handed off"


def test_publish_rejects_a_scope_listing_one_id_twice(tmp_path):
    scope = tmp_path / "scope.txt"
    scope.write_text("RC2: REQ-001\nHANDOFF: REQ-001\n", encoding="utf-8")
    with pytest.raises(SystemExit):
        lp.read_scope(scope)


def test_check_mode_exits_zero_on_the_committed_files():
    assert lp.main(["--check"]) == 0


def test_publish_refuses_without_the_private_names_file(tmp_path, monkeypatch):
    # A publish with no private names file would write customer names into the public ledger unmasked.
    ledger = tmp_path / "ledger.md"
    ledger.write_text("| REQ | Asked (UTC) | Ask | State | Lane / branch | Evidence | Live acceptance check |\n|---|---|---|---|---|---|---|\n", encoding="utf-8")
    scope = tmp_path / "scope.txt"
    scope.write_text("RC2: REQ-001\n", encoding="utf-8")
    out = tmp_path / "out.md"
    monkeypatch.setattr(lp, "CUSTOMER", lp.private_names(None))
    with pytest.raises(SystemExit):
        lp.main(["--ledger", str(ledger), "--scope", str(scope), "--out", str(out)])
    assert not out.exists(), "nothing is written when the names file is missing"
    names = tmp_path / "names.txt"
    names.write_text("planted\n", encoding="utf-8")
    monkeypatch.setattr(lp, "CUSTOMER", lp.private_names(names))
    assert lp.main(["--ledger", str(ledger), "--scope", str(scope), "--out", str(out)]) == 0
    assert out.exists()


# REQ-0048: the two ledgers. --kinds adds Kind and Severity columns and a totals line; without it the output is unchanged.
_KIND_LEDGER = (
    "| REQ | Asked (UTC) | Ask | State | Lane / branch | Evidence | Live acceptance check |\n"
    "|---|---|---|---|---|---|---|\n"
    "| REQ-001 | 11-10 | first ask | DONE (live) | lane a | ev | check |\n"
    "| REQ-002 | 11-10 | second ask | OPEN | lane b | ev | check |\n"
    "| REQ-003 | 11-10 | third ask | OPEN | lane c | ev | check |\n"
    "| REQ-004 | 11-10 | fourth ask | OPEN | lane d | ev | check |\n"
)
_KIND_TSV = "REQ-001\tfeature\t-\tclosed\nREQ-002\tissue\tHigh\topen\nREQ-003\tissue\tLow\tclosed\nREQ-900\tissue\tCritical\topen\n"


def test_kinds_sidecar_adds_kind_severity_columns_and_totals(tmp_path):
    tsv = tmp_path / "kinds.tsv"
    tsv.write_text(_KIND_TSV, encoding="utf-8")
    md, _ = lp.build(_KIND_LEDGER, {"REQ-001"}, {"REQ-002"}, lp.read_kinds(tsv))
    assert "| Walk | Kind | Severity |" in md
    assert "| REQ-001 | 11-10 | first ask | DONE (live) | lane a | ev | check | RC2 |  | feature | - |" in md
    assert "| REQ-002 | 11-10 | second ask | OPEN | lane b | ev | check | HANDOFF |  | issue | High |" in md
    assert "| REQ-004 | 11-10 | fourth ask | OPEN | lane d | ev | check | not in RC2 scope |  | unlabelled | - |" in md
    assert ("Ledger totals: features 1/1 done, issues 1/2 done, open issues by severity: "
            "Critical 0, High 1, Medium 0, Low 0, Very Low 0, unlabelled 1.") in md.split("## Ledger")[0]


def test_kinds_sidecar_cells_are_sanitized():
    md, _ = lp.build(_KIND_LEDGER, set(), set(), {"REQ-001": ("feature someone@example.com", "-", "open")})
    assert "someone@example.com" not in md and "<email>" in md


def test_without_kinds_the_output_is_unchanged():
    md, _ = lp.build(_KIND_LEDGER, {"REQ-001"}, {"REQ-002"})
    assert "Kind" not in md and "Ledger totals" not in md
    assert "| REQ-001 | 11-10 | first ask | DONE (live) | lane a | ev | check | RC2 |  |" in md
    assert "| Release | Walk |\n|---|---|---|---|---|---|---|---|---|\n" in md


# REQ-336: a name added by one commit and removed by a later one leaves a clean final tree but stays in the pushed history.
def _git(repo, *args):
    import subprocess
    return subprocess.run(["git", "-C", str(repo), "-c", "user.email=t@example.com", "-c", "user.name=t", *args],
                          check=True, capture_output=True, text=True).stdout.strip()


def _range_repo(tmp_path, planted_in="patch"):
    repo = tmp_path / "r"
    repo.mkdir()
    _git(repo, "init", "-q")
    (repo / "f.txt").write_text("base\n")
    _git(repo, "add", "."), _git(repo, "commit", "-q", "-m", "base")
    base = _git(repo, "rev-parse", "HEAD")
    (repo / "f.txt").write_text("base\nsupplier fabrikam\n" if planted_in == "patch" else "base\nx\n")
    _git(repo, "commit", "-qam", "add note" if planted_in == "patch" else "note for northwind")
    (repo / "f.txt").write_text("base\n")
    _git(repo, "commit", "-qam", "remove note")
    return repo, base


def test_req336_range_gate_catches_a_name_added_then_removed_in_the_patch(tmp_path):
    repo, base = _range_repo(tmp_path)
    assert (repo / "f.txt").read_text() == "base\n", "the final tree is clean"
    hits = lp.find_range_leaks(repo, f"{base}..HEAD")
    assert any("fabrikam" in h.lower() for h in hits), hits


def test_req336_range_gate_catches_a_name_in_a_commit_message(tmp_path):
    repo, base = _range_repo(tmp_path, planted_in="message")
    assert any("northwind" in h.lower() for h in lp.find_range_leaks(repo, f"{base}..HEAD"))


def test_req336_range_gate_keeps_a_clean_range(tmp_path):
    repo, base = _range_repo(tmp_path)
    mid = _git(repo, "rev-list", "--reverse", f"{base}..HEAD").splitlines()[-1]
    assert lp.find_range_leaks(repo, f"{base}..{base}") == []
    (repo / "g.txt").write_text("public text\n")
    _git(repo, "add", "."), _git(repo, "commit", "-q", "-m", "clean change")
    assert lp.find_range_leaks(repo, f"{mid}..HEAD") == []


def test_req336_range_cli_refuses_the_push_on_a_hit_and_without_names_file(tmp_path, monkeypatch):
    repo, base = _range_repo(tmp_path)
    monkeypatch.chdir(repo)
    assert lp.main(["--check-range", f"{base}..HEAD"]) == 1
    monkeypatch.setattr(lp, "CUSTOMER", lp.private_names(None))
    assert lp.main(["--check-range", f"{base}..HEAD"] ) == 1, "fail closed with no names file"


def test_req336_range_script_refuses_a_planted_name_and_passes_a_clean_range(tmp_path):
    """The script CI and premerge-check.sh both run: refuses on a planted name, passes a clean range, fails closed with no names file."""
    import subprocess
    repo, base = _range_repo(tmp_path)
    script = str(APP / "scripts" / "range_leak_check.sh")

    def run(rng, names=_NAMES.name):
        env = {k: v for k, v in os.environ.items() if k != "INSPIRE_LEDGER_PRIVATE_NAMES"}
        if names:
            env["INSPIRE_LEDGER_PRIVATE_NAMES"] = names
        return subprocess.run(["bash", script, rng], cwd=repo, env=env, capture_output=True, text=True)

    bad = run(f"{base}..HEAD")
    assert bad.returncode == 1 and "fabrikam" in bad.stdout.lower(), bad.stdout + bad.stderr
    assert run("HEAD..HEAD").returncode == 0
    assert run(f"{base}..HEAD", names="").returncode == 1
    assert "range_leak_check.sh" in (APP / "scripts" / "premerge-check.sh").read_text()
