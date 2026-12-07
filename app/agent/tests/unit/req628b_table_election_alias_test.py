"""REQ-628b: the table election is renamed 'Let go/inspire decide'; the old saved value 'Let Inspire Decides' reads as the same choice.
Reads agent/inspire_lib.py itself (the notebook copy is regenerated at merge)."""
import ast
from pathlib import Path

LIB = Path(__file__).resolve().parents[2] / "agent" / "inspire_lib.py"
NAMES = {"TABLE_ELECTION_DEFAULT", "TABLE_ELECTION_VALID", "TABLE_ELECTION_ALIASES", "canonical_table_election"}


def _ns():
    src = LIB.read_text(encoding="utf-8")
    keep = []
    for node in ast.parse(src).body:
        targets = [t.id for t in getattr(node, "targets", []) if isinstance(t, ast.Name)]
        if (isinstance(node, ast.FunctionDef) and node.name in NAMES) or (set(targets) & NAMES):
            keep.append(node)
    ns = {}
    exec(compile(ast.Module(body=keep, type_ignores=[]), str(LIB), "exec"), ns)
    return ns


def test_old_saved_value_reads_as_the_new_choice():
    ns = _ns()
    canon = ns["canonical_table_election"]
    assert canon("Let Inspire Decides") == "Let go/inspire decide"
    assert canon("  Let Inspire Decides ") == "Let go/inspire decide"
    assert canon("Let go/inspire decide") == "Let go/inspire decide"


def test_other_choices_and_empty_are_kept():
    ns = _ns()
    canon = ns["canonical_table_election"]
    assert canon("All Tables") == "All Tables"
    assert canon("Transactional Only") == "Transactional Only"
    assert canon("") == canon(None) == ns["TABLE_ELECTION_DEFAULT"] == "Let go/inspire decide"
    assert canon("Bogus") == "Bogus"  # an unknown value stays unknown, so the validator still rejects it
    assert all(canon(v) in ns["TABLE_ELECTION_VALID"] for v in ("Let Inspire Decides", *ns["TABLE_ELECTION_VALID"]))


def test_the_widget_and_validators_read_the_one_list():
    src = LIB.read_text(encoding="utf-8")
    assert 'dbutils.widgets.dropdown("04_table_election", TABLE_ELECTION_DEFAULT, list(TABLE_ELECTION_VALID)' in src
    assert 'canonical_table_election(dbutils.widgets.get("04_table_election"))' in src
    assert 'self.table_election_mode = canonical_table_election(kwargs.get("table_election_mode"))' in src
