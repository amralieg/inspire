import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import repr_guard  # noqa: E402


def test_python_repr_text_flagged_and_plain_text_kept():
    assert repr_guard.raw_reprs(["<bound method Series.prod of x dtype: object>", "Revenue grows 4%"]) == ["<bound method Series.prod of x dtype: object>"]
