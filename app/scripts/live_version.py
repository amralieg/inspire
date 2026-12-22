def live_version(versions, live_app_name, serving):
    live = [v for v in versions if serving.get(v) == live_app_name]
    return {"live": live[0] if live else None, "side": max(versions) if versions and (not live or max(versions) != live[0]) else None}
