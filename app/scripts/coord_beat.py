

def staffing_gap(live, target=6):
    return max(0, target - len(live))


def beat_has_milestones(text):
    import re
    return bool(re.search(r"(?im)^\s*milestone\b.*\b\d{4}-\d{2}-\d{2}", text))


def mergeable_lanes(lanes):
    return [l for l in lanes if l.get("ci") == "green" and not l.get("merged")]
