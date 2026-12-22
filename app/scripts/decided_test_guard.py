import re
import sys

ASSERT = re.compile(r"^[-+]\s*(assert\b|self\.assert|expect\()")
DECIDED = re.compile(r"^\+\+\+ b/(.*(results|value_map|w65)\w*test\w*\.\w+)$", re.I)


def weakened_assertions(diff):
    out, current = [], None
    for line in diff.splitlines():
        m = DECIDED.match(line)
        if line.startswith("+++ "):
            current = m.group(1) if m else None
        elif current and line.startswith("-") and ASSERT.match(line):
            out.append(f"{current}: assertion removed or changed: {line[1:].strip()}")
    return out


if __name__ == "__main__":
    found = weakened_assertions(sys.stdin.read())
    print("\n".join(found))
    sys.exit(1 if found else 0)
