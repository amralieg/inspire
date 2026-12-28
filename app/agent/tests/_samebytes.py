def first_difference(a, b):
    if a == b:
        return ""
    la, lb = a.splitlines(), b.splitlines()
    n = next((i for i, (x, y) in enumerate(zip(la, lb)) if x != y), min(len(la), len(lb)))
    side = lambda lines: repr(lines[n][:200]) if n < len(lines) else "<end of file>"  # noqa: E731
    return "first difference at line %d: %s != %s (%d vs %d bytes)" % (n + 1, side(la), side(lb), len(a), len(b))
