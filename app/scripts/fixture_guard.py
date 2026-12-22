import re

ASSERT = re.compile(r"^\s*(?:assert\b|self\.assert|expect\(|assert\.)")


def assertion_edits(old, new):
    keep = {l.strip() for l in old.splitlines() if ASSERT.match(l)}
    now = {l.strip() for l in new.splitlines() if ASSERT.match(l)}
    return sorted(keep ^ now)


def stub_gaps(stub_names, real_names):
    return sorted(set(real_names) - set(stub_names))
