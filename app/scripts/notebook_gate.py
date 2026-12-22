import ast
import json
import os
import sys
import zipfile

LIMIT = 6000000
DEFAULT_PATHS = ["app/agent/agent/dbx_inspire_ai_agent.ipynb", "app/dbx_inspire_ai_agent.ipynb"]


def _cells(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)["cells"]


def _magic(line):
    text = line.lstrip()
    return text.startswith("%") or (text.startswith("!") and not text.startswith("!="))


def problems(paths, limit=LIMIT):
    out = []
    for path in paths:
        try:
            size = os.path.getsize(path)
            cells = _cells(path)
        except (OSError, ValueError, KeyError) as exc:
            out.append(f"{path}: cannot be read ({exc.__class__.__name__})")
            continue
        if size > limit:
            out.append(f"{path}: {size} bytes, over the {limit} limit")
        for number, cell in enumerate(cells, 1):
            lines = [ln for ln in "".join(cell.get("source", [])).splitlines() if not _magic(ln)]
            if cell.get("cell_type") != "code" or not lines:
                continue
            try:
                ast.parse("\n".join(lines))
            except SyntaxError as exc:
                out.append(f"{path}: cell {number} does not parse (line {exc.lineno})")
    readable = [p for p in paths if os.path.isfile(p)]
    if len(readable) > 1 and len({open(p, "rb").read() for p in readable}) > 1:
        out.append("copies are not identical: " + ", ".join(readable))
    return out


def zip_if_clean(paths, out):
    found = problems(paths)
    if not found:
        with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
            z.write(paths[0], os.path.basename(paths[0]))
    return found


if __name__ == "__main__":
    args = sys.argv[1:]
    zip_out = args.pop(args.index("--zip") + 1) if "--zip" in args else None
    if zip_out:
        args.remove("--zip")
    found = zip_if_clean(args or DEFAULT_PATHS, zip_out) if zip_out else problems(args or DEFAULT_PATHS)
    print("\n".join(found) or "notebook gate: ok")
    sys.exit(1 if found else 0)
