def triage(failures):
    out = []
    for f in failures:
        fix = f.get("fix")
        out.append({"run": f["run"], "action": "FIX" if fix else "FILE_DEFECT", "rerun": bool(fix)})
    return out
