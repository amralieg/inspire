LOOKUP_BATCH_MIN = 3


def route_lookups(count):
    return "scout" if count >= LOOKUP_BATCH_MIN else "inline"
