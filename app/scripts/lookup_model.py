LOOKUP_KINDS = {"grep", "list", "read_log", "status", "count", "summarise"}


def model_for(kind):
    return "haiku" if kind in LOOKUP_KINDS else "sonnet"
