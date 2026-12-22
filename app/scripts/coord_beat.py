

def staffing_gap(live, target=6):
    return max(0, target - len(live))
