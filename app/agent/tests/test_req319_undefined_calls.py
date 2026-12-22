import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import check_undefined_calls  # noqa: E402


def test_inlined_caller_without_definition_flagged_and_defined_kept():
    bad = "x = inspire_group_one_value_held(1)\n"
    good = "def inspire_group_one_value_held(v):\n    return v\nx = inspire_group_one_value_held(1)\nprint(x)\n"
    assert check_undefined_calls.undefined_calls(bad) == ["inspire_group_one_value_held"]
    assert check_undefined_calls.undefined_calls(good) == []
