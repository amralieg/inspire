def no_platform_retries(spec):
    bad = [t.get("task_key", "?") for t in spec.get("tasks", []) if t.get("max_retries") != 0 or t.get("retry_on_timeout")]
    if bad:
        raise ValueError(f"task {', '.join(bad)} lets the platform re-run it; a retry repeats every POST the first run made (REQ-1434)")
    return spec
