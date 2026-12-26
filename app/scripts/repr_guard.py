import re

PATTERN = re.compile(r"<bound method|dtype: \w+|<[\w.]+ object at 0x[0-9a-f]+>")


def raw_reprs(texts):
    return [t[:60] for t in texts if PATTERN.search(t)]
