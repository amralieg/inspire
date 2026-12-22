#!/usr/bin/env python3
"""REQ-319 guard: fail when a generated notebook uses a global name it never defines (the grouping build that stopped on a NameError).

Usage: python3 scripts/generated_names_guard.py NOTEBOOK [NOTEBOOK ...]   (.ipynb or notebook-source .py)
Prints one line per undefined name and exits 1; exits 0 when every referenced global is assigned, imported, defined or a builtin."""
import builtins
import json
import sys
import symtable


def source_of(path):
    text = open(path, encoding="utf-8").read()
    if not path.endswith(".ipynb"):
        return text
    cells = json.loads(text).get("cells") or []
    return "\n".join("".join(c.get("source") or []) for c in cells if c.get("cell_type") == "code" and not "".join(c.get("source") or []).lstrip().startswith(("%", "!")))


def undefined(source):
    top = symtable.symtable(source, "generated", "exec")
    defined = {s.get_name() for s in top.get_symbols() if s.is_assigned() or s.is_imported() or s.is_namespace()}
    used = set()

    def walk(table):
        for s in table.get_symbols():
            if table.get_type() == "module":
                if s.is_referenced():
                    used.add(s.get_name())
            elif s.is_declared_global() and s.is_assigned():
                defined.add(s.get_name())
            elif s.is_global():
                used.add(s.get_name())
        for child in table.get_children():
            walk(child)
    walk(top)
    return sorted(n for n in used - defined if not hasattr(builtins, n) and n not in ("__file__", "__name__", "__doc__"))


def main(argv=None):
    found = [(path, name) for path in (argv if argv is not None else sys.argv[1:]) for name in undefined(source_of(path))]
    for path, name in found:
        print(f"UNDEFINED NAME {name} in {path}")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
