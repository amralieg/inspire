# Serverless entry (spark_python_task): fail unless nothing of scratch App <app> is left. Args: APP CATALOG.SCHEMA
import json, sys


def leftovers(jobs, apps, tables, schema_exists, app):
    """jobs: [(id, tags)], apps: [name], tables: [name]. Returns the list of leftover strings (empty = clean)."""
    out = [f"job {i}" for i, tags in jobs if (tags or {}).get("dbx_inspire_ai_test") == app]
    out += [f"app {n}" for n in apps if n == app]
    out += [f"table {t}" for t in tables]
    return out + (["schema"] if schema_exists else [])


def main(app, schema):
    from databricks.sdk import WorkspaceClient
    w = WorkspaceClient()
    jobs = [(j.job_id, (j.settings.tags if j.settings else None)) for j in w.jobs.list(expand_tasks=False)]
    apps = [a.name for a in w.apps.list()]
    cat, sch = schema.split(".", 1)
    exists = any(s.name == sch for s in w.schemas.list(cat))
    tables = [t.name for t in w.tables.list(cat, sch)] if exists else []
    left = leftovers(jobs, apps, tables, exists, app)
    print(json.dumps({"app": app, "schema": schema, "jobs_seen": len(jobs), "apps_seen": len(apps), "leftovers": left}))
    if left:
        raise SystemExit(f"LEFTOVERS: {left}")


if __name__ == "__main__":
    main(*sys.argv[1:3])
