"""The one place the drill touches Databricks. Tests replace DrillClient with a fake that has the same methods."""


class DrillClient:
    def __init__(self, profile=None, warehouse_id=None, workspace=None):
        if workspace is None:
            from databricks.sdk import WorkspaceClient
            workspace = WorkspaceClient(profile=profile) if profile else WorkspaceClient()
        self.w = workspace
        self.warehouse_id = warehouse_id

    def app(self, name):
        a = self.w.apps.get(name)
        return {"name": a.name, "url": getattr(a, "url", None),
                "sp_client_id": getattr(a, "service_principal_client_id", None),
                "sp_name": getattr(a, "service_principal_name", None)}

    def jobs(self, name_contains=""):
        out = []
        for j in self.w.jobs.list(expand_tasks=False):
            name = (j.settings.name if j.settings else "") or ""
            if name_contains.lower() in name.lower():
                out.append({"job_id": j.job_id, "name": name, "run_as": getattr(j, "run_as_user_name", None)})
        return out

    def schemas(self, catalog):
        return [s.name for s in self.w.schemas.list(catalog_name=catalog)]

    def tables(self, catalog, schema):
        return [{"name": t.name, "type": str(getattr(t.table_type, "value", t.table_type))}
                for t in self.w.tables.list(catalog_name=catalog, schema_name=schema)]

    def volumes(self, catalog, schema):
        return [v.name for v in self.w.volumes.list(catalog_name=catalog, schema_name=schema)]

    def secret_scopes(self):
        return [s.name for s in self.w.secrets.list_scopes()]

    def effective_grants(self, securable_type, full_name, principal):
        """Privileges `principal` holds on one securable, as sorted names (inherited ones included)."""
        resp = self.w.grants.get_effective(securable_type=securable_type, full_name=full_name, principal=principal)
        found = set()
        for a in resp.privilege_assignments or []:
            if principal and a.principal != principal:
                continue
            for p in a.privileges or []:
                found.add(str(getattr(p.privilege, "value", p.privilege)))
        return sorted(found)

    def principal_flags(self, principal):
        """Admin-level powers that no table grant shows: metastore owner and workspace admin."""
        flags = []
        try:
            if self.w.metastores.summary().owner == principal:
                flags.append("METASTORE_OWNER")
        except Exception:
            pass
        try:
            for g in self.w.service_principals.list(filter=f'applicationId eq "{principal}"'):
                if any((x.display or "") == "admins" for x in (g.groups or [])):
                    flags.append("WORKSPACE_ADMIN")
        except Exception:
            pass
        return flags

    def sql(self, statement):
        """Rows as dicts, run on the warehouse."""
        from databricks.sdk.service.sql import StatementState
        r = self.w.statement_execution.execute_statement(statement=statement, warehouse_id=self.warehouse_id, wait_timeout="50s")
        if r.status.state != StatementState.SUCCEEDED:
            raise RuntimeError(f"SQL failed ({r.status.state}): {getattr(r.status.error, 'message', '')}")
        cols = [c.name for c in r.manifest.schema.columns]
        return [dict(zip(cols, row)) for row in (r.result.data_array if r.result and r.result.data_array else [])]
