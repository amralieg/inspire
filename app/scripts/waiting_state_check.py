def records_response(status, waiting_for_access):
    if waiting_for_access and status >= 500:
        return {"status": 200, "state": "waiting"}
    return {"status": status, "state": "ready" if status < 400 else "error"}
