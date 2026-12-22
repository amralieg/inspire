#!/usr/bin/env python3


def redispatch_name(name):
    base = name.rstrip("0123456789")
    n = name[len(base):]
    return base + str(int(n or 1) + 1)


class InFlight:
    def __init__(self):
        self.keys = set()

    def begin(self, key):
        if key in self.keys:
            return 409
        self.keys.add(key)
        return 200

    def end(self, key):
        self.keys.discard(key)


def verdict_wording(severity, kind):
    return f"{severity} {kind} verdict" if kind == "READ METADATA" and severity == "Medium" else f"{kind} verdict"


VIEWPORTS = ("1440x900", "1280x800")


def walk_pass(results):
    return all(str(results.get(v, "")).upper() == "PASS" for v in VIEWPORTS)


def evidence_gaps(rec):
    return [g for g, ok in (("asset hash not compared", rec.get("asset_hash_compared")), ("screenshots not viewed", rec.get("pngs_viewed"))) if not ok]


def walk_state(rec):
    return "DONE" if walk_pass(rec.get("results", {})) and not evidence_gaps(rec) else "DEV"


def fixture_fault(missing_privileges):
    return f"fixture: signed-in user lacks {', '.join(missing_privileges)}" if missing_privileges else None


def chips_answered(chips):
    return f"{sum(1 for c in chips if c.get('answer'))}/{len(chips)} chips answered"


def clean_walk(w):
    return walk_pass(w.get("results", {})) and w.get("console_errors", 1) == 0 and w.get("http_errors", 1) == 0


def clips(container_w, content_w):
    return content_w > container_w


def merge_target(apps, install_id):
    return [a["name"] for a in apps if a.get("created_by_install") == install_id]


def foreign_page_tables(tables, principal):
    return [t["name"] for t in tables if t.get("owner") not in (None, principal)]


def next_enabled(tables, unreadable, minimum=2):
    return len([t for t in tables if t not in set(unreadable)]) >= minimum
