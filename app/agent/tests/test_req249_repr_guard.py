import re

PATTERN = re.compile(r"<bound method|dtype: \w+|<[\w.]+ object at 0x[0-9a-f]+>")


def raw_reprs(texts):
    return [t[:60] for t in texts if PATTERN.search(t)]


def test_python_repr_text_flagged_and_plain_text_kept():
    assert raw_reprs(["<bound method Series.prod of x dtype: object>", "Revenue grows 4%"]) == ["<bound method Series.prod of x dtype: object>"]
