import os
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
SERVER = os.path.join(os.path.dirname(os.path.dirname(TESTS)), "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_blocks  # noqa: E402


def option(i, label):
    return {"id": i, "label": label, "facts": [{"label": "Record", "value": label}]}


def test_options_that_repeat_an_id_are_left_out_so_no_two_cards_are_alike():
    problems = []
    got = shell_blocks.compare({"options": [option("a", "First"), option("a", "Second"), option("b", "Third")]}, problems)
    assert [o["id"] for o in got["options"]] == ["a", "b"]
    assert [o["label"] for o in got["options"]] == ["First", "Third"]
    assert any("repeats the id a" in p for p in problems)


def test_distinct_options_all_stay():
    got = shell_blocks.compare({"options": [option("a", "One"), option("b", "Two"), option("c", "Three")]}, [])
    assert [o["facts"][0]["value"] for o in got["options"]] == ["One", "Two", "Three"]
