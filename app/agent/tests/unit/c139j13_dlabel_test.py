import ast
from pathlib import Path

LIB = Path(__file__).resolve().parents[2] / "agent" / "inspire_lib.py"
SOURCE = LIB.read_text()


def _text():
    node = next(n for n in ast.parse(SOURCE).body if isinstance(n, ast.FunctionDef) and n.name == "label_in_name_allowed")
    return ast.get_source_segment(SOURCE, node)


def _load(text):
    ns = {}
    exec(compile(text, "label_in_name_allowed", "exec"), ns)
    return ns["label_in_name_allowed"]


def _flags(allowed):
    return [label for label in ("Retail", "North region", "North region only", "Active customers in the north") if allowed(label) != (len(label.split()) <= 2)]


def test_d_label_must_keep_a_one_or_two_word_label_goes_in_the_name_and_a_longer_one_in_the_subtitle():
    allowed = _load(_text())
    assert allowed("Retail") and allowed("  North   region ") and not allowed("North region only") and not allowed("") and not allowed(None)
    assert _flags(allowed) == []


def test_d_label_must_fail_a_copy_that_lets_a_three_word_label_into_the_name_is_caught():
    text = _text()
    broken = text.replace("<= 2", "<= 4")
    assert broken != text
    assert _flags(_load(broken)) == ["North region only"]
