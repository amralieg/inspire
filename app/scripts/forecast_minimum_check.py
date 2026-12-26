def refusal(periods, minimum):
    if periods < minimum:
        return f"Stopped by Inspire because the data has {periods} usable periods and a forecast needs {minimum}"
    return None
