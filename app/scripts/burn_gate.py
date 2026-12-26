CAP = 16.0


def pause_pick(burn_per_hour, builders):
    if burn_per_hour <= CAP or not builders:
        return None
    return max(builders, key=lambda b: b["cost"])["name"]
