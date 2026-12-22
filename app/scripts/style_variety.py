import collections
import json
import sys

KINDS = "app/agent/agent/app_shell/kinds.json"
MIN_STYLES = 8
MAX_SHARE = 1 / 3


def problems(registry, min_styles=MIN_STYLES, max_share=MAX_SHARE):
    known = {s["id"] for s in registry["app_styles"]}
    kinds = registry["kinds"]
    out = [f"{k['id']}: app_style {k.get('app_style')!r} is not a defined style" for k in kinds if k.get("app_style") not in known]
    used = collections.Counter(k.get("app_style") for k in kinds if k.get("app_style") in known)
    if len(used) < min_styles:
        out.append(f"only {len(used)} styles in use, need {min_styles}")
    for style, count in used.items():
        if count > len(kinds) * max_share:
            out.append(f"style {style} draws {count} of {len(kinds)} kinds, over the share limit")
    return out


if __name__ == "__main__":
    with open(sys.argv[1] if len(sys.argv) > 1 else KINDS, encoding="utf-8") as f:
        found = problems(json.load(f))
    print("\n".join(found) or "style variety: ok")
    sys.exit(1 if found else 0)
