

def staffing_gap(live, target=6):
    return max(0, target - len(live))


def beat_has_milestones(text):
    import re
    return bool(re.search(r"(?im)^\s*milestone\b.*\b\d{4}-\d{2}-\d{2}", text))
