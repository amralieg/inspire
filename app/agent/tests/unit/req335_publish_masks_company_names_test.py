import os
import pathlib
import subprocess
import sys

APP = pathlib.Path(__file__).resolve().parents[3]
PUBLISH = APP / "scripts" / "ledger_publish.py"
NAMES = ("contoso", "fabrikam", "northwind")
LEDGER = (
    "| REQ | Asked (UTC) | Ask | State | Lane / branch | Evidence | Live acceptance check |\n"
    "|---|---|---|---|---|---|---|\n"
    '| REQ-001 | 11-10 | "Contoso wants churn by region" | OPEN | Fabrikam lane | seen at Northwind | Contoso\'s check |\n'
    "| REQ-002 | 11-10 | the Fabrikam_bank report | OPEN | lane | ev | check |\n"
)


def run(args, names_file):
    env = {**os.environ, "INSPIRE_LEDGER_PRIVATE_NAMES": str(names_file)}
    return subprocess.run([sys.executable, str(PUBLISH), *args], capture_output=True, text=True, env=env)


def test_the_published_ledger_masks_a_company_named_in_a_quoted_ask_and_its_check_passes(tmp_path):
    names = tmp_path / "names.txt"
    names.write_text("\n".join(NAMES) + "\n", encoding="utf-8")
    ledger, scope, out = tmp_path / "ledger.md", tmp_path / "scope.txt", tmp_path / "published.md"
    ledger.write_text(LEDGER, encoding="utf-8")
    scope.write_text("RC2: REQ-001\nHANDOFF: REQ-002\n", encoding="utf-8")
    published = run(["--ledger", str(ledger), "--scope", str(scope), "--out", str(out)], names)
    assert published.returncode == 0, published.stdout + published.stderr
    text = out.read_text(encoding="utf-8").lower()
    assert [n for n in NAMES if n in text] == [], "no company name reaches the published ledger, in any column or the hand-off list"
    assert "a customer wants churn by region" in text


def test_a_published_ledger_that_still_names_a_company_fails_the_check(tmp_path):
    names = tmp_path / "names.txt"
    names.write_text("\n".join(NAMES) + "\n", encoding="utf-8")
    out = tmp_path / "published.md"
    out.write_text("## Ledger\n\n| REQ-001 | 11-10 | \"Contoso wants churn\" | OPEN |\n", encoding="utf-8")
    checked = run(["--check", "--out", str(out)], names)
    assert checked.returncode == 1 and "customer name" in checked.stdout, checked.stdout
