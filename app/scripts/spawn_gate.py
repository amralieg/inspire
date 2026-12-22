BURN_CEILING_PER_HOUR = 16.0


def allow_new_builder(burn_per_hour, ceiling=BURN_CEILING_PER_HOUR):
    return burn_per_hour < ceiling
