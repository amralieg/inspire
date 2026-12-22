
def beat_violation(beat_posted, merged, blocking_ci):
    if beat_posted and (merged or blocking_ci):
        return ""
    return "no beat posted" if not beat_posted else "no merge and no blocking CI run named"


def missing_followups(waiting, followups):
    return sorted(b for b in waiting if not followups.get(b))


def unrelayed_done(done_reports, relayed):
    return sorted(set(done_reports) - set(relayed))
