#!/usr/bin/env python3
import ast
import os
import sys

SERVER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "agent", "agent", "app_shell", "server")
INSTALLED = {"fastapi", "starlette", "uvicorn", "anyio", "pydantic", "typing_extensions"}


def module_level_imports(source):
    found = []
    for node in ast.parse(source).body:
        for sub in [node] if not isinstance(node, (ast.If, ast.Try)) else ast.walk(node):
            if isinstance(sub, ast.Import):
                found += [(sub.lineno, a.name.split(".")[0]) for a in sub.names]
            elif isinstance(sub, ast.ImportFrom) and sub.level == 0:
                found.append((sub.lineno, (sub.module or "").split(".")[0]))
    return found


def dynamic_imports(source):
    return [n.lineno for n in ast.walk(ast.parse(source)) if isinstance(n, ast.Call) and getattr(n.func, "id", "") == "__import__"
            and n.args and isinstance(n.args[0], ast.Constant) and str(n.args[0].value).split(".")[0] not in sys.stdlib_module_names | INSTALLED]


def findings(source, local=()):
    ok = sys.stdlib_module_names | INSTALLED | set(local)
    return [f"line {n}: module-level import of {m}, which the Apps runtime does not install" for n, m in module_level_imports(source) if m not in ok] \
        + [f"line {n}: __import__ of a module the Apps runtime does not install" for n in dynamic_imports(source)]


def main(server=SERVER):
    names = sorted(f for f in os.listdir(server) if f.endswith(".py"))
    local = {n[:-3] for n in names}
    bad = []
    for name in names:
        with open(os.path.join(server, name), encoding="utf-8") as handle:
            bad += [f"{name} {p}" for p in findings(handle.read(), local)]
    print("\n".join(bad))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:2]))
