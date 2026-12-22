def handoff_ok(sent, received):
    return "HANDOFF OK" if sent == received else "HANDOFF MISMATCH"
