# Test service principals for the 4-persona walk (REQ-758)

Four least-privilege service principals, one per persona of the permission matrix (REQ-597). Each starts with the default
entitlements only (`workspace-access`, `databricks-sql-access`); grants are added per walk, never up front.

| Persona | Display name | Role in the walk |
|---|---|---|
| installer | inspire_persona_installer | runs the workspace installer |
| creator | inspire_persona_creator | creates the App and jobs |
| runner | inspire_persona_runner | starts a run |
| viewer | inspire_persona_viewer | opens the App, reads results |

Create (workspace admin profile, one per persona):

```bash
for p in installer creator runner viewer; do
  databricks service-principals create --profile <my-profile> \
    --display-name "inspire_persona_$p" --active=true
done
```

Check: `databricks service-principals list --profile <my-profile> -o json` shows the four names, none with
`allow-cluster-create`, no admin group membership.
