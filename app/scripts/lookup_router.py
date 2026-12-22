BATCH_MIN = 3


def route(lookups):
    return "scout-haiku" if lookups >= BATCH_MIN else "inline"


def haiku_share(tokens_by_model):
    total = sum(tokens_by_model.values())
    return tokens_by_model.get("haiku", 0) / total if total else None
