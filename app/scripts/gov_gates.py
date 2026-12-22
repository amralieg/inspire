import datetime

FMT = "%Y-%m-%dT%H:%MZ"


def utc_stamp(now=None):
    return (now or datetime.datetime.now(datetime.timezone.utc)).strftime(FMT)


def drift_minutes(stamp, now=None):
    t = datetime.datetime.strptime(stamp, FMT).replace(tzinfo=datetime.timezone.utc)
    n = now or datetime.datetime.now(datetime.timezone.utc)
    return (t - n).total_seconds() / 60.0
