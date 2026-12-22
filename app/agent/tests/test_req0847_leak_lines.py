import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import ledger_publish as lp


def test_leak_lines_names_each_line_that_carries_a_leak():
    text = "clean line\nmail someone@example.com now\nclean\nanother someone@example.org here"
    assert lp.leak_lines(text) == [2, 4]
    assert lp.leak_lines("all clean\nnothing here") == []
