FOLDED = ("ramp and cost", "credit", "confidence", "market data")


def check(ui):
    out = []
    if "save" in [p.lower() for p in ui["pages"]]:
        out.append("separate Save page still exists")
    sections = {s["name"].lower(): s for s in ui["story_sections"]}
    for name in FOLDED:
        s = sections.get(name)
        if not s:
            out.append(f"{name}: not on the Value story page")
        elif not s.get("collapsed"):
            out.append(f"{name}: not collapsed")
    if not ui.get("accept_saves_on_terms"):
        out.append("Accept does not save on the Terms page")
    return out


def main(argv):
    import json
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
