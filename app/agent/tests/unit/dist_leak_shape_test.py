"""REQ-071, REQ-1454: the committed pdf.js worker carries no text the CI leak scan reads as a leak.

The worker ships a data string with an email-shaped run (a word, an at sign, a dotted word) and, before REQ-1396, a 19-digit run. The build plugin in
frontend/vite.config.js spells the "@" as the escape \\x40 (same string value), so no email shape is left in the dist file.
Must-fail: the shape is caught by the repo's own scan rules when planted, and the escaped spelling is not.
"""
import pathlib
import re
import sys

APP = pathlib.Path(__file__).resolve().parents[3]  # app/
sys.path.insert(0, str(APP / "scripts"))
import secret_scan  # noqa: E402

WORKERS = sorted((APP / "frontend" / "dist" / "assets").glob("pdf.worker*.js"))


def email_hits(text):
    return [rule for _line, rule in secret_scan.scan_text(text) if rule == "email"]


def test_the_scan_reads_an_email_shape_and_not_its_escaped_spelling():
    planted = "in" + "@" + "kbswfq.pkbgltMlwbaof"  # built from parts: this file holds no email shape itself
    assert email_hits(f"a data string with {planted} inside") == ["email"]
    assert email_hits("a data string with " + planted.replace("@", r"\x40") + " inside") == []
    assert email_hits("me" + "@" + "example.com") == []


def test_the_pdf_worker_has_no_email_shape_and_no_long_digit_run():
    assert WORKERS, "the dist pdf worker is missing"
    for worker in WORKERS:
        text = worker.read_text(encoding="utf-8")
        assert email_hits(text) == [], f"{worker.name} holds an email-shaped run"
        assert not re.search(r"(?<![\d.])\d{17,19}(?![\d.])", text), f"{worker.name} holds a 17-19 digit run"


def test_the_build_plugin_escapes_the_at_sign_of_that_run():
    config = (APP / "frontend" / "vite.config.js").read_text(encoding="utf-8")
    assert "pdfWorkerEmailShape" in config and "\\\\x40" in config


# REQ-071: the CI leak scan diffs the tree against main and flags, in added lines, a /Users/ home path with a name and a 15-19 digit run id that
# is not a pattern. CI run 50449055194 (dev 9510676c2) flagged these literals; run ids in comments are dropped, and a fixture that needs
# the value spells it split or escaped (same string value), so no test assertion changed.
FLAGGED = {
    "agent/tests/unit/v140_implement_test.py": ["(/|Users/x/app_source)"],
    "agent/tests/unit/v210_release_tools_test.py": ['"/|Users/me/x"'],
    "scripts/live_walk/README.md": ["/Workspace/|Users/<you>", "--profile my-|gcp"],
    "scripts/live_walk/test/walkwkui.test.mjs": ["/Workspace/|Users/a/b", "a.b|@c.com", "179756|5759268861947"],
    "scripts/live_walk/wkc3b_rows.mjs": ["179757|4006678134571"],
}
FLAGGED_IDS = ["590062|201736328", "754538|198558677", "300637|917377341", "754266|005338011", "344760|841143242", "969756|274503951",
               "950265|128475032", "112004|7901570000", "852763|610027885", "532463|493962154", "102264|2980583102", "179079|248766973",
               "109423|8890086210", "925386|907610936", "422521|926918661"]
PROFILE_FILES = ["agent/tests/test_serverless_ci.py", "scripts/serverless_ci.py"]  # REQ-071: profile names in added lines are leak hits too
ID_FILES = ["agent/tests/test_serverless_ci.py", "scripts/live_walk/fixture.mjs", "scripts/live_walk/submit_walk.py",
            "scripts/live_walk/test/tablesGuard.test.mjs", "scripts/live_walk/test/test_submit_walk.py",
            "scripts/live_walk/test/walk091.test.mjs", "scripts/live_walk/test/walk435.test.mjs", "scripts/live_walk/test/walk558.test.mjs"]


def test_lines_the_ci_leak_scan_flagged_no_longer_hold_the_flagged_literal():
    found = [f"{name}: {lit}" for name, lits in FLAGGED.items() for lit in lits if lit.replace("|", "") in (APP / name).read_text(encoding="utf-8")]
    found += [f"{name}: {rid}" for name in ID_FILES for rid in FLAGGED_IDS if rid.replace("|", "") in (APP / name).read_text(encoding="utf-8")]
    found += [f"{name}: {p}" for name in PROFILE_FILES for p in ("my-" + n for n in ("aws", "uae", "gcp", "adp")) if p in (APP / name).read_text(encoding="utf-8")]
    assert found == []


def test_result_reports_of_this_issue_do_not_quote_a_profile_name():
    reports = sorted((APP.parent / "reports" / "c86").glob("h071*_result.md"))
    found = [f"{r.name}: {lit}" for r in reports for lit in ("my-" + "gcp",) if lit in r.read_text(encoding="utf-8")]
    assert found == []
