import re

PUSH = re.compile(r"\bgit\b[^|;&\n]*\bpush\b")


def _key(cmd):
    return " ".join(cmd.split())


def resent_after_denial(commands):
    denied = set()
    out = []
    for i, c in enumerate(commands):
        cmd = c.get("cmd", "")
        if not PUSH.search(cmd):
            continue
        k = _key(cmd)
        if k in denied:
            out.append(f"REQ-1585 command {i}: git push re-sent after it was denied: {cmd}")
        if c.get("denied"):
            denied.add(k)
    return out
