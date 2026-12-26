import datetime
def classify_ci(failed_checks, drift_checks, flake_checks):
    if not failed_checks:
        return "CLEAN"
    if set(failed_checks) & set(drift_checks):
        return "REAL"
    if set(failed_checks) <= set(flake_checks):
        return "FLAKE"
    return "REAL"


def rebase_missing(done):
    return [s for s in ("ci", "review", "merge", "walk") if s not in done]

FMT = "%Y-%m-%dT%H:%MZ"


def utc_stamp(now=None):
    return (now or datetime.datetime.now(datetime.timezone.utc)).strftime(FMT)


def drift_minutes(stamp, now=None):
    t = datetime.datetime.strptime(stamp, FMT).replace(tzinfo=datetime.timezone.utc)
    n = now or datetime.datetime.now(datetime.timezone.utc)
    return (t - n).total_seconds() / 60.0


def merge_deadline(deadline, now, on_dev, failing_step=None, fix_builder=None):
    if on_dev:
        return "ON_DEV"
    if now <= deadline:
        return "WAITING"
    if not failing_step or not fix_builder:
        raise ValueError("overdue: name the failing CI step and its fix builder")
    return "OVERDUE %s fix=%s" % (failing_step, fix_builder)
