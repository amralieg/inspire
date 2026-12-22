import os, sys

SKIP = ("node_modules", "dist", ".git")


def readers(root, name):
    py, js = [], []
    for d, dirs, files in os.walk(root):
        dirs[:] = [x for x in dirs if x not in SKIP]
        for f in files:
            p = os.path.join(d, f)
            if f.endswith((".py", ".mjs", ".js")) and name in open(p, errors="ignore").read():
                (py if f.endswith(".py") else js).append(p)
    return py, js


def problems(root, name):
    out = []
    if not os.path.exists(os.path.join(root, "shared", name)):
        out.append(f"{name} is not in shared/")
    py, js = readers(root, name)
    if not py:
        out.append(f"no Python suite reads {name}")
    if not js:
        out.append(f"no JS suite reads {name}")
    return out


def main(argv):
    bad = problems(argv[1], argv[2])
    for b in bad:
        print(b)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
