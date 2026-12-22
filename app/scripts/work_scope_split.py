def split_scope(rows):
    flagged = [r for r in rows if r.get("flagged")]
    return {"work": [r["id"] for r in flagged if not r.get("held_back")], "held_back": [r["id"] for r in flagged if r.get("held_back")],
            "never_open": [r["id"] for r in rows if not r.get("flagged")]}
