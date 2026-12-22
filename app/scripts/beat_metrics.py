import datetime
import re
import shutil

BY_TIME = re.compile(r"\bby (\d{2}):(\d{2})Z")


def closed_rate(closed_at, now, window_hours=1.0):
    since = now - datetime.timedelta(hours=window_hours)
    return sum(1 for t in closed_at if since <= t <= now) / window_hours


def eta_hours(open_count, rate):
    if open_count == 0:
        return {"hours": 0.0}
    if rate <= 0:
        return {"unknown": "no row closed in the window; the rate needs at least one close"}
    return {"hours": round(open_count / rate, 1)}


def disk(path):
    total, used, free = shutil.disk_usage(path)
    return {"used_pct": round(100 * used / total, 1), "free_gb": round(free / 2**30, 1)}


def burn_per_hour(family_spend, builder_spend, hours):
    return round((family_spend + builder_spend) / hours, 2) if hours > 0 else None


def beat_line(closed_at, open_count, now, path, family_spend, builder_spend, window_hours=1.0):
    rate = closed_rate(closed_at, now, window_hours)
    eta = eta_hours(open_count, rate)
    d = disk(path)
    eta_text = f"{eta['hours']}h" if "hours" in eta else f"unknown ({eta['unknown']})"
    return (f"rate {rate:g}/h | ETA {eta_text} | disk {d['used_pct']}% used, {d['free_gb']} GB free"
            f" | burn ${burn_per_hour(family_spend, builder_spend, window_hours)}/h incl. builders")


def deadline_misses(rows, now):
    late = []
    for req, asked, ask, state in rows:
        m = BY_TIME.search(ask)
        if not m or state == "DONE":
            continue
        day = datetime.datetime.strptime(asked[:10], "%Y-%m-%d")
        due = day.replace(hour=int(m.group(1)), minute=int(m.group(2)), tzinfo=now.tzinfo)
        if now > due:
            late.append(req)
    return late
