<<<<<<< HEAD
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
=======
import datetime

FMT = "%Y-%m-%dT%H:%MZ"


def utc_stamp(now=None):
    return (now or datetime.datetime.now(datetime.timezone.utc)).strftime(FMT)


def drift_minutes(stamp, now=None):
    t = datetime.datetime.strptime(stamp, FMT).replace(tzinfo=datetime.timezone.utc)
    n = now or datetime.datetime.now(datetime.timezone.utc)
    return (t - n).total_seconds() / 60.0
>>>>>>> 89c802a813 (app: REQ-0893 stamp state times from the UTC clock and flag drift)
