import base64, difflib, hashlib, json, os, posixpath, re, requests, shutil, tarfile, tempfile, time, urllib.parse, zipfile
from concurrent.futures import ThreadPoolExecutor, as_completed
from databricks.sdk import WorkspaceClient
from databricks.sdk.service.sql import StatementState

APP_ZIP = "inspire-app.zip"
ASSETS_TAR = "inspire-assets.tar"
ASSETS_PARENT = "/Workspace/Shared/inspire-ai/assets"
APPS_PARENT = "/Workspace/Shared/inspire-ai/apps"
ASSETS_MANIFEST = "manifest.json"
ASSETS_FORMAT = 1
ASSETS_BUILD_ID_LEN = 12
SCAN_SKIPPED = ("samples", "system", "__databricks_internal", "information_schema")
# READ METADATA lets the App read a table's ABAC policies, row filters and column masks (its source check). A catalog grant covers its tables.
SCAN_GRANTS = ("USE CATALOG", "USE SCHEMA", "SELECT", "BROWSE", "READ METADATA", "READ VOLUME")
CONSENT_PRIVILEGES = "USE CATALOG, USE SCHEMA, SELECT, BROWSE, READ METADATA, READ VOLUME"
SCAN_GRANT_WORKERS = 8
SCAN_PROGRESS_FROM = 50
SCAN_PROGRESS_STEPS = 10
SCAN_SHOWN = 10
NEW_APPS_ACCOUNT_USERS = "account users"
INSPIRE_SCHEMA_OFF = ""
# REQ-456, REQ-458: one behaviour for every install. The installer grants USE CATALOG and USE SCHEMA, probes them, and stops with the exact GRANTs.
SCHEMA_MODE_CATALOG_NOTE = ("the installer grants the App's service principal and account users USE CATALOG and USE SCHEMA with your sign-in, "
                            "checks them, and stops before the deploy with the exact GRANT statements when one is missing")
# REQ-456: privileges that open no data. Shared with the App (IMPLEMENT_METADATA_ONLY_PRIVILEGES); both read catalog_access_cases.json.
METADATA_ONLY_PRIVILEGES = ("BROWSE", "READ METADATA")
SYSTEM_SCHEMA = "information_schema"
BELOW_CATALOG_VIEWS = (("schema", "schema_privileges", "schema_name", "schema_name"),
                       ("table", "table_privileges", "table_schema", "table_name"),
                       ("volume", "volume_privileges", "volume_schema", "volume_name"),
                       ("function", "routine_privileges", "routine_schema", "routine_name"))
REAL_GRANTS_SHOWN = 10


_WIDGET_PLACEHOLDER = "Pick from the list or type"
WIDGET_CHOICE_LIMIT = 1023
_LEGACY_PLACEHOLDER = "Please select"
_LEGACY_WAREHOUSE_CHOICE = re.compile(r"(?P<name>.*) \[[A-Z_?]+\] (?P<id>\S+)")


W_WH = "00_sql_warehouse"
W_WH_LABEL = "1) SQL warehouse for grants & app default"


W_CAT = "01_inspire_catalog"
W_CAT_LABEL = "2) Unity Catalog for Inspire tracking tables (_inspire)"


W_DATA = "99_advanced_data_catalogs_inspire_may_read"
W_DATA_LEGACY = "02_data_catalogs_inspire_may_read"
W_DATA_LABEL = "Advanced (optional): Data catalogs the Inspire App may read (USE CATALOG, USE SCHEMA, SELECT, BROWSE, READ METADATA, READ VOLUME)"
W_REVOKE = "98_advanced_revoke_dropped_catalogs"
W_REVOKE_LABEL = "Advanced (optional): Revoke the read access this installer gave Inspire's App on catalogs you dropped from the list above"
REVOKE_NO = "No, keep their access (default)"
REVOKE_YES = "Yes, revoke it"  # one name per assignment: the test loader resolves only single-name constants
INSPIRE_CATALOG = "_inspire_ai"
CREATE_CHOICE = f"Create new catalog {INSPIRE_CATALOG}"
DATA_ALL = "All catalogs you can use (default)"


def _get_widget_value(name):
    try:
        return (dbutils.widgets.get(name) or "").strip()
    except Exception:
        return ""


def _unpicked(value):
    return not value or value in (_WIDGET_PLACEHOLDER, _LEGACY_PLACEHOLDER)


def _warehouse_choice(wh):
    return f"{wh.name or wh.id} ({wh.id})"


def resolve_warehouse(value, warehouses):
    text = (value or "").strip()
    if _unpicked(text):
        return None, f"Pick or type a SQL warehouse in {W_WH}."
    legacy = _LEGACY_WAREHOUSE_CHOICE.fullmatch(text)
    for found in ([wh for wh in warehouses if _warehouse_choice(wh) == text], [wh for wh in warehouses if wh.id == text],
                  [wh for wh in warehouses if legacy and wh.id == legacy.group("id")]):
        if found:
            return found[0], None
    named = [wh for wh in warehouses if (wh.name or "") == text]
    if len(named) == 1:
        return named[0], None
    if named:
        return None, f"{len(named)} SQL warehouses are named {text!r}. Pick one from the list in {W_WH} or type its id."
    return None, (f"No SQL warehouse you can use has the name or id {text!r}. "
                  f"Pick one from the list in {W_WH}, or type its exact name or id.")


def resolve_catalog(value, catalogs):
    text = (value or "").strip()
    if _unpicked(text):
        return None, f"Pick or type a catalog in {W_CAT}."
    if text in catalogs:
        return text, None
    folded = [name for name in catalogs if name.casefold() == text.casefold()]
    if len(folded) == 1:
        return folded[0], None
    by_folded = {name.casefold(): name for name in catalogs}
    close = difflib.get_close_matches(text.casefold(), list(by_folded), n=3, cutoff=0.75)
    hint = f" Did you mean {', '.join(repr(by_folded[c]) for c in close)}?" if close else ""
    return None, f"No catalog you can use is named {text!r}.{hint} Pick one from the list in {W_CAT}, or type its exact name."


def picker_choices(choices, picked=None, first=(), reserve=0):
    limit = WIDGET_CHOICE_LIMIT - reserve
    listed = list(dict.fromkeys(choices))
    if len(listed) < limit:
        return [_WIDGET_PLACEHOLDER] + listed, 0
    known = set(listed)
    ordered = list(dict.fromkeys([c for c in [picked, *first] if c in known] + listed))
    return [_WIDGET_PLACEHOLDER] + ordered[:limit - 1], len(listed) - (limit - 1)


def _place_picker(name, label, choices, value, picked, first=(), things="values", extra=()):
    if picked is None and (value == _LEGACY_PLACEHOLDER or _LEGACY_WAREHOUSE_CHOICE.fullmatch(value or "")):
        try:
            dbutils.widgets.remove(name)
            return False
        except Exception:
            pass
    shown, hidden = picker_choices(choices, picked, first, reserve=len(extra))
    shown = [shown[0], *extra, *shown[1:]]
    if hidden:
        listed = len(shown) - 1 - len(extra)
        print(f"{name} lists {listed} of the {listed + hidden} {things} you can use, the most likely first, "
              f"because a notebook list holds at most {WIDGET_CHOICE_LIMIT} entries. Type the exact name of any other one.")
    dbutils.widgets.combobox(name, picked or _WIDGET_PLACEHOLDER, shown, label)
    return True


def show_warning_banner(title, message):
    import html

    print(f"⚠️ {title}")
    print(message)

    safe_title = html.escape(title)
    safe_message = html.escape(message).replace("\n", "<br>")
    displayHTML(
        f"""
        <div style="padding:16px 20px;border-radius:12px;background:#fff4e5;border:1px solid #f5c26b;color:#7a4b00;margin:12px 0;">
          <div style="display:flex;align-items:flex-start;gap:12px;">
            <div style="font-size:28px;line-height:1;">⚠️</div>
            <div>
              <div style="font-size:18px;font-weight:700;margin-bottom:6px;">{safe_title}</div>
              <div style="font-size:14px;line-height:1.5;">{safe_message}</div>
            </div>
          </div>
        </div>
        """
    )


def _widget_text(name):
    """The widget's value, or None when the notebook has no such widget yet."""
    try:
        return dbutils.widgets.get(name) or ""
    except Exception:
        return None


def data_catalog_choices(catalogs):
    """The catalogs the Inspire App may be offered to read: not system, samples, internal, Delta Sharing, or a name a list cannot hold.

    `catalogs` is (name, catalog type) pairs. A GRANT is impossible on a Delta Sharing catalog, so it is never offered (REQ-132).
    """
    names = set()
    for name, kind in catalogs:
        if name in SCAN_SKIPPED or name == INSPIRE_CATALOG or name.startswith("__") or "," in name or "`" in name or "DELTASHARING" in str(kind or "").upper():
            continue
        names.add(name)
    return sorted(names)


def _data_widget():
    """The data-catalog widget the notebook holds: the current one, or the legacy 02_ one an upgraded notebook still has (its pick wins). None when neither exists."""
    for name in (W_DATA, W_DATA_LEGACY):
        if _widget_text(name) is not None:
            return name
    return None


def _place_data_picker(choices):
    """Creates the multi-select once. A later run keeps the widget as the user left it: re-creating it would reset the picks to ALL."""
    if _data_widget() is not None:
        return False
    listed = [DATA_ALL] + choices[:WIDGET_CHOICE_LIMIT - 1]
    if len(choices) > WIDGET_CHOICE_LIMIT - 1:
        print(f"{W_DATA} lists {len(choices) - (WIDGET_CHOICE_LIMIT - 1)} fewer catalogs than you can use, because a notebook list holds at most "
              f"{WIDGET_CHOICE_LIMIT} entries. {DATA_ALL} still reads all of them.")
    dbutils.widgets.multiselect(W_DATA, DATA_ALL, listed, W_DATA_LABEL)
    return True


def _pick_tokens(value):
    return [token.strip() for token in str(value or "").split(",") if token.strip()]


def data_pick_is_all(value):
    """True when the data-catalog pick holds the All token: the App then reads every catalog, including ones created later (REQ-359)."""
    return DATA_ALL in _pick_tokens(value)


def resolve_data_catalogs(value, choices):
    """The catalogs picked in the multi-select, in the order picked, or (None, why) when a name is not offered (REQ-132)."""
    tokens = _pick_tokens(value)
    if DATA_ALL in tokens:
        return list(choices), None
    names = list(dict.fromkeys(tokens))
    unknown = [name for name in names if name not in choices]
    if unknown:
        return None, (f"{W_DATA} names {_shown(unknown)}, which the Inspire App cannot read here: it is a system, samples, internal or shared "
                      f"catalog, or it is gone. Pick again from the list in {W_DATA}.")
    return names, None


def ensure_parameter_widgets(warehouses, catalogs, own_catalogs, data_choices):
    values = {W_WH: _get_widget_value(W_WH), W_CAT: _get_widget_value(W_CAT)}
    warehouse, warehouse_problem = resolve_warehouse(values[W_WH], warehouses)
    creating = INSPIRE_CATALOG not in catalogs and values[W_CAT].strip() in (CREATE_CHOICE, INSPIRE_CATALOG)
    catalog, catalog_problem = (INSPIRE_CATALOG, None) if creating else resolve_catalog(values[W_CAT], catalogs)
    placed = [
        _place_picker(W_WH, W_WH_LABEL, [_warehouse_choice(wh) for wh in warehouses], values[W_WH],
                      _warehouse_choice(warehouse) if warehouse else None, things="SQL warehouses"),
        _place_picker(W_CAT, W_CAT_LABEL, catalogs, values[W_CAT], catalog, first=sorted(own_catalogs), things="catalogs",
                      extra=() if INSPIRE_CATALOG in catalogs else (CREATE_CHOICE,)),
    ]
    created = _place_data_picker(data_choices)
    picked = _widget_text(_data_widget() or W_DATA)
    data, data_problem = (None, f"Pick the catalogs the Inspire App may read in {W_DATA}.") if picked is None else resolve_data_catalogs(picked, data_choices)
    print("Notebook parameters are ready above: pick a value from each list or type it.")
    return {"warehouse": warehouse, "catalog": catalog, "warehouse_problem": warehouse_problem, "catalog_problem": catalog_problem,
            "data": data, "data_problem": data_problem, "data_all": data_pick_is_all(picked), "replaced": not all(placed) or created}


def inspire_schema_setting(value):
    """INSPIRE_SCHEMA names `catalog.schema` for schema mode, or is empty for the default mode."""
    if not isinstance(value, str):
        raise ValueError(f"INSPIRE_SCHEMA must be text, not {value!r}.")
    text = value.strip()
    if not text:
        return None
    parts = text.split(".")
    if len(parts) != 2 or not all(part.strip() == part and part and "`" not in part for part in parts):
        raise ValueError(f"INSPIRE_SCHEMA must be `catalog.schema`, such as `my_catalog.inspire`, not {text[:80]!r}.")
    return parts[0], parts[1]


def install_folders(user_email, app_name, schema_mode):
    """Where the assets, the App bundle and the notebook folder go: /Shared by default, the person's own folder in schema mode."""
    if not schema_mode:
        return {"ASSETS_PARENT": ASSETS_PARENT, "APPS_PARENT": APPS_PARENT, "APP_FOLDER": f"/Shared/{app_name}"}
    home = f"/Workspace/Users/{user_email}/inspire-ai"
    return {"ASSETS_PARENT": f"{home}/assets", "APPS_PARENT": f"{home}/apps", "APP_FOLDER": f"/Users/{user_email}/inspire-ai/{app_name}"}


def _wh_sort_key(wh):
    st = wh.state.value if wh.state else ""
    srv = bool(getattr(wh, "enable_serverless_compute", False))
    return (0 if st == "RUNNING" and srv else 1 if st == "RUNNING" else 2, (wh.name or "").lower())


def _plural(count, one, many=None):
    return f"{count} {one if count == 1 else (many or one + 's')}"


def _yaml_quote(value):
    if value is None:
        return '""'
    s = str(value).replace("\\", "\\\\").replace('"', '\\"')
    return f'"{s}"'


FX_RATE_SOURCE = 'https://api.frankfurter.dev/v1/latest'


def assets_build_id(files) -> str:
    """The id that names one Inspire build's assets folder: a short sha256 of the notebook pins its manifest lists.

    The notebook derives the same id from its own INSPIRE_NOTEBOOK_ASSETS pins (inspire_assets_build_id), so the installer
    and every notebook of one build agree on the folder without sharing state. Two builds of one version never share it.
    """
    pins = {}
    for entry in files:
        if isinstance(entry, dict) and entry.get("kind") == "notebook":
            pins[str(entry.get("name"))] = {"file": entry.get("file"), "sha256": entry.get("sha256"), "size": entry.get("size")}
    if not pins:
        raise RuntimeError(f"{ASSETS_MANIFEST} lists no notebook file, so its Inspire build cannot be named. Download the release again.")
    canonical = json.dumps(pins, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return hashlib.sha256(canonical).hexdigest()[:ASSETS_BUILD_ID_LEN]


def assets_root_for(version_root, build) -> str:
    """The one folder a build's assets live in: <assets parent>/<version>/<build id>, with version_root the first two parts."""
    return f"{version_root}/{build}"


def installer_data_catalog_env(data_catalogs, all_picked=False):
    """INSPIRE_DATA_CATALOGS: the catalogs the installer picked for the App to read, as a JSON list in pick order (REQ-359).

    No line when nothing was picked or when the All token was picked, so the App shows every catalog the person can see, including
    ones created after the install.
    """
    if all_picked:
        return {}
    names = [str(name) for name in (data_catalogs or []) if str(name).strip()]
    return {"INSPIRE_DATA_CATALOGS": json.dumps(names)} if names else {}


GRANTED_CATALOGS_ENV = "INSPIRE_GRANTED_CATALOGS"


def granted_catalog_env(data_catalogs, inspire_catalog, keep=()):
    """INSPIRE_GRANTED_CATALOGS (REQ-420): the catalogs this install gives the App read grants on, the installer's own record.

    A later run reads it from the deployed app.yaml, so it revokes only what an Inspire install granted on a catalog that is no longer picked.
    Written for the All pick too, where INSPIRE_DATA_CATALOGS is left out. `keep` are earlier-recorded catalogs this run dropped but did not
    revoke (the person has not confirmed): they stay in the record, so a later run that is confirmed can still revoke them.
    """
    names = list(dict.fromkeys(str(n) for n in [*(data_catalogs or []), *keep] if str(n).strip() and n != inspire_catalog))
    return {GRANTED_CATALOGS_ENV: json.dumps(names)} if names else {}


def catalogs_recorded_in_app_yaml(text):
    """The catalogs an earlier install granted, from its app.yaml text: INSPIRE_GRANTED_CATALOGS, else the older INSPIRE_DATA_CATALOGS."""
    def value_of(name):
        hit = re.search(rf'- name: "{name}"\s*\n\s*value: "((?:[^"\\]|\\.)*)"', text or "")
        if not hit:
            return None
        try:
            parsed = json.loads(json.loads(f'"{hit.group(1)}"'))
        except ValueError:
            return None
        return [str(n) for n in parsed if str(n).strip()] if isinstance(parsed, list) else None
    for name in (GRANTED_CATALOGS_ENV, "INSPIRE_DATA_CATALOGS"):
        found = value_of(name)
        if found is not None:
            return found
    return []


def unrevoked_drops(previous, data_catalogs, inspire_catalog):
    """REQ-420: earlier-recorded catalogs this run drops, which stay recorded until the person confirms the revoke (W_REVOKE)."""
    if _get_widget_value(W_REVOKE) == REVOKE_YES:
        return []
    picked = {str(n) for n in data_catalogs or []}
    return [c for c in previous or [] if c not in picked and c != inspire_catalog]


def _previous_granted_catalogs(api, current):
    """The catalogs the App's deployed app.yaml says an earlier install granted, or [] when it cannot be read (then nothing is revoked)."""
    deployed = (current or {}).get("active_deployment") or {}
    source = (deployed.get("deployment_artifacts") or {}).get("source_code_path") or deployed.get("source_code_path")
    if not source:
        return []
    try:
        text, _error = _workspace_file_text(api, f"{source}/app.yaml")
    except Exception:
        return []
    return catalogs_recorded_in_app_yaml(text) if text else []


def write_app_yaml_deploy(path, inspire_db, warehouse_id, notebook_path, sp_resource_name, assets_path=None, test_tag=None, extra_env=None):
    """Emit app.yaml without PyYAML (no extra pip on the cluster)."""
    lines = [
        "command:",
        '  - "bash"',
        '  - "start.sh"',
        "",
        "env:",
        '  - name: "NODE_ENV"',
        '    value: "production"',
        '  - name: "INSPIRE_DATABASE"',
        f"    value: {_yaml_quote(inspire_db)}",
        '  - name: "INSPIRE_AUTO_SETUP"',
        '    value: "true"',
        '  - name: "INSPIRE_FX_URL"',
        f'    value: {_yaml_quote(FX_RATE_SOURCE)}',
    ]
    if warehouse_id:
        lines += ["  - name: \"INSPIRE_WAREHOUSE_ID\"", f"    value: {_yaml_quote(warehouse_id)}"]
    if notebook_path:
        lines += ["  - name: \"NOTEBOOK_PATH\"", f"    value: {_yaml_quote(notebook_path)}"]
    if assets_path:
        lines += ["  - name: \"INSPIRE_ASSETS_PATH\"", f"    value: {_yaml_quote(assets_path)}"]
    if test_tag:
        lines += ["  - name: \"INSPIRE_TEST_TAG\"", f"    value: {_yaml_quote(test_tag)}"]
    for name, value in sorted((extra_env or {}).items()):
        lines += [f"  - name: \"{name}\"", f"    value: {_yaml_quote(str(value))}"]
    lines += [
        "",
        "resources:",
        f"  - name: {_yaml_quote(sp_resource_name)}",
        '    type: "service-principal"',
    ]
    text = "\n".join(lines) + "\n"
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    return text


APP_DEPLOY_TRIES = 3


def _workspace_file_text(api, path):
    resp = api("GET", f"/api/2.0/workspace/export?path={requests.utils.quote(_workspace_api_path(path))}&format=AUTO")
    if resp.status_code != 200:
        return None, f"{resp.status_code} {_api_message(resp)}"
    return base64.b64decode((resp.json() or {}).get("content") or "").decode("utf-8", "replace"), None


INSPIRE_APP_MARKS = ("INSPIRE_", "Inspire AI", "go/inspire")


def _other_app_problem(api, app_name, current):
    if str(current.get("description") or "").startswith(app_description("")):
        return None
    deployed = current.get("active_deployment") or {}
    source = (deployed.get("deployment_artifacts") or {}).get("source_code_path") or deployed.get("source_code_path")
    if not source:
        return None
    text, error = _workspace_file_text(api, f"{source}/app.yaml")
    if text is not None and any(mark in text for mark in INSPIRE_APP_MARKS):
        return None
    why = f"its app.yaml could not be read ({error})" if text is None else "its app.yaml names no Inspire setting"
    return (f"An App named {app_name} already exists and is not an Inspire App ({why}), so the installer leaves it alone. "
            f"Its owner can delete it; then run this installer again.")


def _put_app_yaml(api, path, text):
    resp = api("POST", "/api/2.0/workspace/import",
               {"path": _workspace_api_path(path), "format": "AUTO", "overwrite": True, "content": base64.b64encode(text.encode("utf-8")).decode("ascii")})
    if resp.status_code not in (200, 201):
        raise RuntimeError(f"Could not save {path} in the workspace ({resp.status_code} {_api_message(resp)}), so the App would start without "
                           f"its settings. Run the installer again.")


def _deployed_settings_problem(api, api_get, app_name, deploy_id, wanted):
    deployment = api_get(f"/api/2.0/apps/{app_name}/deployments/{deploy_id}")
    snapshot = (deployment.get("deployment_artifacts") or {}).get("source_code_path")
    if not snapshot:
        return None, "the deployment names no copy of its files"
    text, error = _workspace_file_text(api, f"{snapshot}/app.yaml")
    if text is None:
        return None, f"its app.yaml could not be read ({error})"
    if text.strip() != wanted.strip():
        return "the App started from an app.yaml without the warehouse and database this installer wrote", None
    return None, None


# REQ-424 / D-UGW-4A: the App checks, with its own service principal, that it can call a chat model, and records the result on the
# route the installer already reads. app/backend/test/support/modelAccessWorlds.json ("route") holds the one contract the App's route
# test and this reader share, and the one expected admin steps text, which the installer prints as the App recorded it.
APP_DEFAULTS_ROUTE = "/api/defaults"
MODEL_CHECK_FIELD = "modelAccess"
MODEL_CHECK_TRIES = 18
MODEL_CHECK_WAIT_S = 10
AI_GATEWAY_LIMIT_PAGE = "Open AI Gateway > Rate limits in the workspace and raise or remove the limit on that model."


def app_model_check(ctx, app_url):
    """Poll the App's own model check after deploy. Returns the lines to print and raises RuntimeError when the App says no chat model
    answers (the install ends red with the App's admin steps). When the App never reports, the lines say so and claim nothing."""
    probe = ctx.get("app_defaults")
    if not probe or not str(app_url or "").startswith("https://"):
        return ["⚠️ App model check: not read, the App has no address yet. Open Inspire and start a run: the run checks the model again."]
    record, waited = None, 0
    for attempt in range(MODEL_CHECK_TRIES):
        try:
            status, body = probe(app_url)
        except Exception as exc:
            status, body = 0, {"error": _error_words(exc)}
        record = (body or {}).get(MODEL_CHECK_FIELD) if status == 200 and isinstance(body, dict) else None
        if not isinstance(record, dict) or record.get("state") != "pending":
            break
        waited = (attempt + 1) * MODEL_CHECK_WAIT_S
        time.sleep(MODEL_CHECK_WAIT_S)
    if not isinstance(record, dict):
        return ["⚠️ App model check: not read, the App did not report one. Models are NOT confirmed; open Inspire and start a run: the run checks the model again."]
    state = record.get("state")
    if state == "pending":
        return [f"⚠️ App model check: the App did not report within {waited // 60} minutes ({waited}s). Models are NOT confirmed; "
                "open Inspire and start a run: the run checks the model again."]
    if state != "checked":
        return [f"⚠️ App model check: not made ({record.get('reason') or state}). Models are NOT confirmed."]
    if record.get("blocked"):
        steps = "\n".join(f"  {i}. {step}" for i, step in enumerate(record.get("steps") or [], 1))
        raise RuntimeError(f"The App checked itself as its service principal {record.get('principal')}: setup {record.get('setup')}. No chat model "
                           f"answered, so the App cannot call one and every run would fail. Admin steps:\n{steps}\nThen run this installer again.")
    if record.get("setup") == "rate limit":
        named = ", ".join(record.get("limited") or []) or "the model list"
        return [f"⚠️ App model check: {named} answered a rate limit (429), so no model could be confirmed. The install is complete. "
                f"{AI_GATEWAY_LIMIT_PAGE} Start checks again before each run."]
    if record.get("setup") == "unknown" or not record.get("callable"):
        return ["⚠️ App model check: the App could not tell whether a chat model answers. Models are NOT confirmed; Start checks again before each run."]
    return [f"App model check: ✅ setup {record.get('setup')}; the App calls {record.get('callable')}"]


def _app_defaults_problem(ctx, app_url):
    probe = ctx.get("app_defaults")
    if not probe or not str(app_url or "").startswith("https://"):
        return None, "the App has no address yet"
    try:
        status, body = probe(app_url)
    except Exception as exc:
        return None, f"the App did not answer ({_error_words(exc)})"
    if status != 200 or not isinstance(body, dict):
        return None, f"the App answered {status}"
    if body.get("envSkipsSetupWizard") is not True:
        return "the App says it has no warehouse or database, so it would open on the workspace connection wizard", None
    return None, None


def export_workspace_b64(ctx, source_path, export_formats=("JUPYTER",)):
    """Export workspace notebook/file as base64 and fall back to local disk when needed."""
    api = ctx["api"]
    path = str(source_path or "").strip()
    if not path:
        return None

    export_paths = []
    stripped = path.replace("/Workspace", "", 1) if path.startswith("/Workspace") else path
    for export_path in (stripped, path):
        if export_path and export_path not in export_paths:
            export_paths.append(export_path)

    for export_path in export_paths:
        for fmt in export_formats:
            try:
                resp = api(
                    "GET",
                    f"/api/2.0/workspace/export?path={requests.utils.quote(export_path)}&format={fmt}",
                )
                if resp.status_code == 200:
                    content = (resp.json() or {}).get("content") or ""
                    if content:
                        print(f"  Exported {export_path} ({fmt}): {len(content)} bytes base64")
                        return content
            except Exception as exc:
                print(f"  export note {export_path} ({fmt}): {_error_words(exc)}")

    try:
        with open(path, "rb") as handle:
            raw = handle.read()
        b64 = base64.b64encode(raw).decode("utf-8")
        print(f"  Read from disk {path}: {len(b64)} bytes base64")
        return b64
    except OSError as exc:
        print(f"  ⚠️ Cannot read {path}: {_error_words(exc)}")
        return None


def _folder_has_app_yaml(folder):
    return bool(folder) and os.path.isdir(folder) and os.path.exists(os.path.join(folder, "app.yaml"))


def _normalize_bundle_root(extracted_dir):
    """Return the directory that directly contains app.yaml (handles app/ subfolder in zip)."""
    if _folder_has_app_yaml(extracted_dir):
        return extracted_dir
    nested = os.path.join(extracted_dir, "app")
    if _folder_has_app_yaml(nested):
        return nested
    return extracted_dir


def _unpack_bundle(source_zip, bundle_root, stage=None):
    # One private folder per call: a fixed /tmp path collides between concurrent runs and users.
    own_stage = stage is None
    stage = stage or tempfile.mkdtemp(prefix="inspire_ws_zip_")
    try:
        return _unpack_bundle_from(source_zip, bundle_root, stage)
    finally:
        if own_stage:
            shutil.rmtree(stage, ignore_errors=True)


def _unpack_bundle_from(source_zip, bundle_root, stage):
    if os.path.exists(stage):
        shutil.rmtree(stage)
    os.makedirs(stage, exist_ok=True)
    with zipfile.ZipFile(source_zip, "r") as zf:
        zf.extractall(stage)
    entries = os.listdir(stage)
    root_dir = os.path.join(stage, entries[0]) if len(entries) == 1 and os.path.isdir(os.path.join(stage, entries[0])) else stage
    root_dir = _normalize_bundle_root(root_dir)
    if not _folder_has_app_yaml(root_dir):
        raise FileNotFoundError(f"No app.yaml after unzip under {root_dir}. Bundle must contain the Inspire app (app.yaml at root or under app/).")
    stamp = time.strftime("%Y%m%d_%H%M%S", time.gmtime())
    dest = os.path.join(bundle_root, f"bundle_{stamp}")
    suffix = 1
    while os.path.exists(dest):
        dest = os.path.join(bundle_root, f"bundle_{stamp}_{suffix}")
        suffix += 1
    shutil.copytree(root_dir, dest)
    return dest


def _workspace_api_path(path):
    path = str(path or "").rstrip("/")
    return path[len("/Workspace"):] if path.startswith("/Workspace/") else path


def _app_url(data):
    url = str((data or {}).get("url") or "") if isinstance(data, dict) else ""
    return url if url.startswith("https://") else ""


def _noted_app_url(known, data):
    url = _app_url(data)
    if url and url != known:
        print(f"App URL: {url}")
    return url or known


def _remove_old_bundles(w, bundle_root, keep, in_use):
    if in_use is None:
        return []
    keep_name = os.path.basename(keep.rstrip("/"))
    try:
        entries = list(w.workspace.list(_workspace_api_path(bundle_root)))
    except Exception as exc:
        print(f"  (older bundles not removed: {_error_words(exc)})")
        return []
    removed = []
    for entry in entries:
        path = _workspace_api_path(getattr(entry, "path", ""))
        if not path or os.path.basename(path) == keep_name:
            continue
        users = sorted({name for source, name in in_use.items() if source == path or source.startswith(path + "/")})
        if users:
            print(f"  Keeping {path}: app {', '.join(users)} still runs from it")
            continue
        try:
            w.workspace.delete(path, recursive=True)
            removed.append(path)
        except Exception as exc:
            print(f"  (could not remove {path}: {_error_words(exc)})")
    if removed:
        print(f"  Removed {_plural(len(removed), 'older bundle item')} under {bundle_root}")
    return removed


USER_SCOPE_CONSTANTS = ("IMPLEMENT_APP_EDIT_SCOPES", "IMPLEMENT_APP_READ_SCOPES")
LAKEBASE_CONSTANTS = ("IMPLEMENT_LAKEBASE_PROJECT", "IMPLEMENT_LAKEBASE_PROJECT_SPEC", "IMPLEMENT_LAKEBASE_BRANCH", "IMPLEMENT_LAKEBASE_ENDPOINT",
                      "IMPLEMENT_LAKEBASE_DATABASE", "IMPLEMENT_LAKEBASE_CATALOG")
GENIE_CODE_CONSTANTS = ("UNITY_GATEWAY_CODEX_PATH", "UNITY_GATEWAY_ANTHROPIC_PATH", "UNITY_GATEWAY_MLFLOW_PATH", "GENIE_CODE_MODEL",
                        "GENIE_CODE_MODEL_CHECK", "GENIE_CODE_ADMIN_FIX", "GENIE_CODE_UNFIT_MODEL_PATTERN")
GENIE_CODE_CHECK_TIMEOUT_S = 10
GENIE_CODE_CODEX_PROBES = 3
# REQ-518 (reverses REQ-418): data is read with the person's own token, so the App's user scopes also carry catalog.schemas:read, catalog.tables:read and files (all in v1.3.0); the people search (F10) uses iam.access-control:read, a default scope every App has, so it is never asked for. REQ-418 note:
# REQ-418: data is read and written as the App's service principal, so the App's user token only sends what a person does as themselves:
# "apps" (who manages the App), "catalog.catalogs:read" and "sql" (a Request for Access, a schema a person creates, a grant they run) and
# "workspace.workspace" (sharing the person's own output folder with the App). "unity-catalog" is not an App user scope: the workspace refuses it ("The specified scope unity-catalog ..."), which drops every
# user scope and installs Inspire without user authorization. Request for Access runs with the scopes the App has and falls back to
# the copyable SQL when the token cannot send the request (REQ-311/313).
INSPIRE_APP_OWN_SCOPES = ("apps", "catalog.catalogs:read", "catalog.schemas:read", "catalog.tables:read", "files", "sql", "workspace.workspace")
# RC3-01: iam.access-control:read and iam.current-user:read come with every App; asking for them makes the Apps API refuse the whole user_api_scopes update.
DEFAULT_APP_SCOPES = ("iam.access-control:read", "iam.current-user:read")
USER_SCOPES_REFUSED = ("Inspire was installed without user authorization, so it lists no catalogs, schemas or tables, starts no run "
                       "and the Run tab cannot show pages Inside Inspire, because it reads them only with each person's own sign-in: {why}. "
                       "A workspace admin allows the scopes {scopes} for Apps, then runs this installer again.")
APP_DESCRIPTION_NOT_UPDATED = ("The App still describes itself as {before!r} instead of {description!r}, because Databricks refused to change "
                               "its description: {why}. Run this installer again, or change it under Compute > Apps > {app} > Edit.")


def app_description(version):
    return f"go/inspire {version}"


def agent_constants(notebook_text, names, statement_lines=20):
    import ast
    import json as _json
    try:
        cells = _json.loads(notebook_text).get("cells") or []
        source = cells[1].get("source") if len(cells) > 1 else ""
    except ValueError:
        source = notebook_text  # inspire_lib.py is plain Python text, not a notebook
    lines = source if isinstance(source, list) else str(source or "").splitlines(keepends=True)
    starts = {}
    for index, line in enumerate(lines):
        head = line.split(" = ", 1)[0]
        if " = " in line and head.isidentifier() and head.isupper():
            starts.setdefault(head, index)
    missing = [name for name in names if name not in starts]
    if missing:
        raise ValueError(f"the bundled agent notebook defines no {', '.join(missing)}")
    found = {}

    def evaluate(node, name):
        if isinstance(node, ast.Name):
            return value(node.id)
        if isinstance(node, ast.JoinedStr):
            parts = []
            for part in node.values:
                if isinstance(part, ast.FormattedValue):
                    if part.conversion != -1 or part.format_spec is not None:
                        raise ValueError(f"{name} in the bundled agent notebook is not a constant")
                    parts.append(str(evaluate(part.value, name)))
                else:
                    parts.append(part.value)
            return "".join(parts)
        if isinstance(node, ast.Dict) and None not in node.keys:
            return {evaluate(k, name): evaluate(v, name) for k, v in zip(node.keys, node.values)}
        if isinstance(node, ast.Tuple):
            return tuple(evaluate(e, name) for e in node.elts)
        if isinstance(node, ast.List):
            return [evaluate(e, name) for e in node.elts]
        try:
            return ast.literal_eval(node)
        except (ValueError, TypeError, SyntaxError):
            raise ValueError(f"{name} in the bundled agent notebook is not a constant") from None

    def value(name):
        if name in found:
            return found[name]
        if name not in starts:
            raise ValueError(f"the bundled agent notebook defines no {name}")
        start = starts[name]
        for end in range(start + 1, min(len(lines), start + statement_lines) + 1):
            try:
                node = ast.parse("".join(lines[start:end])).body[0].value
                break
            except SyntaxError:
                continue
        else:
            raise ValueError(f"{name} in the bundled agent notebook is not a constant")
        found[name] = evaluate(node, name)
        return found[name]

    return {name: value(name) for name in names}


AGENT_NOTEBOOKS = ("inspire_discover.ipynb", "inspire_generate.ipynb")
AGENT_LIB = "inspire_lib.py"
AGENT_FILES = AGENT_NOTEBOOKS + (AGENT_LIB,)


def _lib_pins(notebook_bytes):
    """Every INSPIRE_LIB_SHA256 a notebook binds in a code cell."""
    import json as _json
    cells = _json.loads(notebook_bytes.decode("utf-8")).get("cells") or []
    code = "\n".join("".join(c.get("source")) if isinstance(c.get("source"), list) else str(c.get("source") or "")
                     for c in cells if c.get("cell_type") == "code")
    return re.findall(r'^INSPIRE_LIB_SHA256 = "([0-9a-f]{64})"$', code, re.M)


def app_user_scopes(notebook_text):
    found = agent_constants(notebook_text, USER_SCOPE_CONSTANTS)
    for name, value in found.items():
        if not isinstance(value, tuple) or not all(isinstance(v, str) and v for v in value):
            raise ValueError(f"{name} in the bundled agent notebook is not a tuple of scope names")
    return list(dict.fromkeys(scope for name in USER_SCOPE_CONSTANTS for scope in found[name]))


def agent_lakebase(notebook_text):
    found = agent_constants(notebook_text, LAKEBASE_CONSTANTS)
    for name, value in found.items():
        wanted = dict if name == "IMPLEMENT_LAKEBASE_PROJECT_SPEC" else str
        if not isinstance(value, wanted) or not value:
            raise ValueError(f"{name} in the bundled agent notebook is not a Lakebase {'project spec' if wanted is dict else 'name'}")
    return {key: found[f"IMPLEMENT_LAKEBASE_{key.upper()}"] for key in ("project", "project_spec", "branch", "endpoint", "database", "catalog")}


def _gateway_listed(resp):
    try:
        data = resp.json() if resp.status_code == 200 else {}
    except ValueError:
        data = {}
    rows = list(data.get("models") or []) + list(data.get("data") or [])
    return [str(r.get("slug") or r.get("id") or "").strip() for r in rows if isinstance(r, dict) and (r.get("slug") or r.get("id"))]


def genie_code_install_check(api, notebook_text, person):
    try:
        k = agent_constants(notebook_text, GENIE_CODE_CONSTANTS)
    except Exception as exc:
        return f"⚠️ not checked: the bundled agent notebook does not say how Databricks AI reaches a model ({_error_words(exc)})"
    timeout = GENIE_CODE_CHECK_TIMEOUT_S
    try:
        first = k["GENIE_CODE_MODEL"]
        codex = [m for m in _gateway_listed(api("GET", f"{k['UNITY_GATEWAY_CODEX_PATH']}/models", timeout=timeout))
                 if not m.lower().endswith(first.lower()) and not re.search(k["GENIE_CODE_UNFIT_MODEL_PATTERN"], m, re.IGNORECASE)]
        claude = sorted((m for m in _gateway_listed(api("GET", f"{k['UNITY_GATEWAY_ANTHROPIC_PATH']}/models", timeout=timeout))
                         if re.search(r"claude-(?:sonnet|opus)", m, re.IGNORECASE)), reverse=True)
        tried = [("Codex route", k["UNITY_GATEWAY_CODEX_PATH"], m) for m in ([first] + codex)[:GENIE_CODE_CODEX_PROBES]] + [
            ("Anthropic route", k["UNITY_GATEWAY_MLFLOW_PATH"], m) for m in claude[:1]]
        refused = []
        for route, base, model in tried:
            resp = api("POST", f"{base}/responses", dict(k["GENIE_CODE_MODEL_CHECK"], model=model), timeout=timeout)
            if resp.status_code == 200:
                return f"✅ Inspire can build MVPs: Databricks AI reaches {model} through the {route} (checked as {person})"
            if resp.status_code == 429 or resp.status_code >= 500:
                return f"⚠️ not checked: Unity Gateway was busy ({resp.status_code}); the first MVP build checks again before Genie starts"
            refused.append(f"{model} through the {route}: {resp.status_code} {_api_message(resp)}")
    except Exception as exc:
        return f"⚠️ not checked: Unity Gateway did not answer ({_error_words(exc)}); the first MVP build checks again before Genie starts"
    return (f"⚠️ Databricks AI reaches no model for {person} (tried {'; '.join(refused)}). I will build it myself still works: Inspire writes the "
            f"notebook and you run it. To let Inspire build MVPs, {k['GENIE_CODE_ADMIN_FIX']}")


def inspire_app_scopes(notebook_text):
    return list(dict.fromkeys(app_user_scopes(notebook_text) + list(INSPIRE_APP_OWN_SCOPES)))


def _merged_scopes(existing, wanted):
    return [s for s in dict.fromkeys([*(existing or []), *(wanted or [])]) if s not in DEFAULT_APP_SCOPES]


def _scope_refused(status_code, text):
    words = str(text or "").lower()
    return status_code in (400, 403) and ("scope" in words or "user authorization" in words or "user_api_scopes" in words)


BUILDER_SP_NAME = "Inspire builder"


def ensure_builder_service_principal(api, api_get):
    """REQ-593: the one service principal every build runs as. Found by display name, created when missing; returns (id, applicationId)."""
    base = "/api/2.0/preview/scim/v2/ServicePrincipals"
    found = api_get(f'{base}?filter=displayName eq "{BUILDER_SP_NAME}"').get("Resources") or []
    if not found:
        resp = api("POST", base, {"displayName": BUILDER_SP_NAME, "active": True})
        if resp.status_code >= 400:
            raise RuntimeError(_api_message(resp))
        found = [resp.json()]
    return found[0].get("id", ""), found[0].get("applicationId", "")


def allow_builder_run_as(api, api_get, account_id, builder_app_id, app_sp_app_id):
    """The App's service principal may set a job's run_as to the builder: the roles/servicePrincipal.user role on the builder's rule set.
    GET then PUT keeps the rules already there and sends the etag. (account access control proxy, updateRuleSet)"""
    if not account_id:
        raise RuntimeError("the account id is unknown (set DATABRICKS_ACCOUNT_ID)")
    name = f"accounts/{account_id}/servicePrincipals/{builder_app_id}/ruleSets/default"
    current = api_get(f"/api/2.0/preview/accounts/access-control/rule-sets?name={urllib.parse.quote(name, safe='')}&etag=")
    grant = {"principals": [f"servicePrincipals/{app_sp_app_id}"], "role": "roles/servicePrincipal.user"}
    rules = list(current.get("grant_rules") or [])
    if grant not in rules:
        rules.append(grant)
    resp = api("PUT", "/api/2.0/preview/accounts/access-control/rule-sets",
               {"account_id": account_id, "name": name, "rule_set": {"name": name, "etag": current.get("etag", ""), "grant_rules": rules}})
    if resp.status_code >= 400:
        raise RuntimeError(_api_message(resp))


def _account_id(w):
    """The account id: the notebook context tag, then the client config, then the environment (no dbutils outside a notebook)."""
    try:
        tag = dbutils.notebook.entry_point.getDbutils().notebook().getContext().tags().get("accountId").get()
    except Exception:
        tag = ""
    return tag or getattr(w.config, "account_id", "") or os.environ.get("DATABRICKS_ACCOUNT_ID", "")


def _api_message(resp):
    """An API refusal in full: its JSON `message` when it has one, else the whole text."""
    try:
        message = resp.json().get("message")
    except Exception:
        message = None
    return str(message or resp.text or "")


def _grant_builder(ctx):
    """REQ-593: what the build job writes as the builder: its catalog and schema, the warehouse and the output folder. A refusal warns."""
    sp = ctx.get("BUILDER_SP_APP_ID")
    if not sp:
        return
    catalog, schema = ctx["CATALOG"], ctx["SCHEMA"]
    grants = ([f"GRANT USE CATALOG ON CATALOG `{catalog}` TO `{sp}`"]
              + [f"GRANT {p} ON SCHEMA `{catalog}`.`{schema}` TO `{sp}`" for p in ("USE SCHEMA", "CREATE TABLE", "MODIFY", "SELECT", "MANAGE")])
    refusals = {sql: error for sql in grants if (error := _grant_error(ctx["w"], ctx["WAREHOUSE_ID"], sql))}
    # REQ-479: a refusal names the exact grant, why it was refused and who can run it, so nobody meets a permission failure later.
    failed = [f"{sql} ({refusals[sql]}; ask the owner of `{catalog}` or a MANAGE holder to run it)" for sql in refusals]
    resp = ctx["api"]("PATCH", f"/api/2.0/permissions/sql/warehouses/{ctx['WAREHOUSE_ID']}",
                      {"access_control_list": [{"service_principal_name": sp, "permission_level": "CAN_MANAGE"}]})
    ok, said = _shared_output_access(ctx["api"], ctx["NOTEBOOK_PATH"], sp)
    print(f"  {BUILDER_SP_NAME}: catalog and schema grants {'✅' if not failed else '⚠️ refused: ' + '; '.join(failed)}; "
          f"CAN_MANAGE on the warehouse, so builds can attach it to the Apps they make {'✅' if resp.status_code == 200 else '⚠️ ' + _api_message(resp)}; {'' if ok else '⚠️ '}{said}")


def _create_app(api, app_name, description, scopes):
    body = {"name": app_name, "description": description}
    resp = api("POST", "/api/2.0/apps", dict(body, user_api_scopes=scopes) if scopes else body)
    if scopes and _scope_refused(resp.status_code, resp.text):
        note = USER_SCOPES_REFUSED.format(why=_api_message(resp), scopes=", ".join(scopes))
        return api("POST", "/api/2.0/apps", body), note
    return resp, ""


def _app_exists(api_get, app_name):
    """REQ-1419: a workspace at its App limit refuses the create with a limit error, not "already exists"; an App that reads back is updated in place."""
    try:
        return bool((api_get(f"/api/2.0/apps/{app_name}") or {}).get("name"))
    except Exception:
        return False


def _update_app(api, api_get, app_name, fields, sleep=None, polls=24):
    sleep = sleep or time.sleep
    resp = api("POST", f"/api/2.0/apps/{app_name}/update", {"update_mask": ",".join(fields), "app": dict(fields, name=app_name)})
    if resp.status_code >= 400:
        return f"{resp.status_code} {_api_message(resp)}"
    for _ in range(polls):
        state = (api_get(f"/api/2.0/apps/{app_name}/update").get("status") or {})
        if state.get("state") == "SUCCEEDED":
            return ""
        if state.get("state") in ("FAILED", "NOT_UPDATED"):
            return state.get("message") or state.get("state")
        sleep(5)
    return "the update did not finish in 2 minutes"


def _apply_user_scopes(api, api_get, app_name, scopes, current, sleep=None, polls=24):
    if not scopes or set(scopes) <= set(current.get("user_api_scopes") or []):
        return ""
    why = _update_app(api, api_get, app_name, {"user_api_scopes": _merged_scopes(current.get("user_api_scopes"), scopes)}, sleep, polls)
    return USER_SCOPES_REFUSED.format(why=why, scopes=", ".join(scopes)) if why else ""


def _apply_description(api, api_get, app_name, description, current, sleep=None, polls=24):
    before = current.get("description") or ""
    if before == description:
        return ""
    why = _update_app(api, api_get, app_name, {"description": description}, sleep, polls)
    return APP_DESCRIPTION_NOT_UPDATED.format(before=before, description=description, why=why, app=app_name) if why else ""


def _is_own_service_principal(display_name, app_name, sp_name):
    name = (display_name or "").strip()
    return name in (app_name, sp_name, app_name.replace("-", "_")) or name.endswith(f" {app_name}")


def _list_apps(api_get):
    apps, token = [], ""
    while True:
        page = api_get("/api/2.0/apps" + (f"?page_token={token}" if token else ""))
        apps.extend(page.get("apps", []))
        token = page.get("next_page_token") or ""
        if not token:
            return apps


def _error_words(exc, limit=160):
    response = getattr(exc, "response", None)
    if isinstance(exc, requests.exceptions.HTTPError) and response is not None:
        try:
            body = response.json()
        except Exception:
            body = None
        detail = str(body.get("message") or body.get("error_code") or "") if isinstance(body, dict) else ""
        text = f"HTTP {response.status_code}" + (f": {detail}" if detail else "")
    else:
        text = str(exc)
    text = re.sub(r"https?://\S+|\b(?:adb|dbc)-[\w.-]+|\b[\w.-]+\.(?:azure)?databricks\.(?:net|com)\b", "the workspace", text)
    return text if limit is None else text[:limit]


def _customer_catalog(ctx):
    """REQ-518 D6: the catalog holds customer data (schema mode, or it is also a catalog the App reads), so the installer never asks for MANAGE on it."""
    return bool(ctx.get("SCHEMA_MODE")) or ctx.get("CATALOG") in (ctx.get("DATA_CATALOGS") or [])


def _rights_unread(exc, ctx):
    """The ask is about Inspire's own catalog, so the target is bound to ctx["CATALOG"] and never a customer catalog."""
    name, person = ctx["CATALOG"], ctx["USER_EMAIL"]
    if getattr(getattr(exc, "response", None), "status_code", None) == 403:
        if _customer_catalog(ctx):
            return (f"you cannot see who holds what on catalog `{name}` (HTTP 403). A catalog owner can run "
                    f"GRANT USE CATALOG ON CATALOG `{name}` TO `{person}`")
        return (f"you cannot see who can grant on catalog `{name}` (HTTP 403). A catalog owner can run "
                f"GRANT MANAGE ON CATALOG `{name}` TO `{person}`")
    return f"your rights on catalog `{name}` could not be read ({_error_words(exc)})"


def _app_service_principal_ids(api_get):
    return {app["service_principal_client_id"] for app in _list_apps(api_get) if app.get("service_principal_client_id")}


def _app_source_paths(api_get):
    in_use = {}
    for app in _list_apps(api_get):
        sources = [app.get("default_source_code_path")]
        sources += [(app.get(key) or {}).get("source_code_path") for key in ("active_deployment", "pending_deployment")]
        for source in sources:
            source = _workspace_api_path(source)
            if source:
                in_use.setdefault(source, str(app.get("name") or ""))
    return in_use


def _deletable_service_principals(service_principals, app_name, sp_name, in_use):
    if in_use is None:
        return []
    return [sp for sp in service_principals
            if _is_own_service_principal(sp.get("displayName", ""), app_name, sp_name)
            and sp.get("applicationId") not in in_use]


def build_runtime_context(env):
    w = WorkspaceClient()
    current_user = w.current_user.me()
    user_email = current_user.user_name
    workspace_host = w.config.host

    settings = env.get("settings") or {}
    warehouse_override = settings.get("warehouse_id")
    catalog_override = settings.get("catalog")
    app_name_override = settings.get("app_name")

    all_warehouses = [wh for wh in w.warehouses.list() if getattr(wh, "id", None)]
    all_warehouses.sort(key=_wh_sort_key)

    if not all_warehouses:
        raise RuntimeError(f"You cannot use any SQL warehouse in this workspace, and the installer needs one. A workspace admin can give "
                           f"{user_email} Can Use on a SQL warehouse, or create one; then run this installer again.")

    available_catalogs, own_catalogs, typed_catalogs = [], set(), []
    try:
        for cat in w.catalogs.list():
            typed_catalogs.append((cat.name, getattr(cat, "catalog_type", "")))
            if cat.name not in ("system", "information_schema", "__databricks_internal"):
                available_catalogs.append(cat.name)
                if str(getattr(cat, "owner", "") or "").lower() == str(user_email or "").lower():
                    own_catalogs.add(cat.name)
    except Exception as exc:
        raise RuntimeError(f"The installer could not list the catalogs you can use ({_error_words(exc)}), after {len(available_catalogs)} of "
                           "them, so it changed nothing. Run this installer again; if it fails the same way, check that you can use "
                           "Unity Catalog in this workspace.") from None
    if not available_catalogs:
        raise RuntimeError(f"You cannot use any catalog in this workspace, and Inspire keeps its tables in one. A metastore admin can give "
                           f"{user_email} USE CATALOG and CREATE SCHEMA on a catalog; then run this installer again.")
    available_catalogs = sorted(set(available_catalogs))

    pickers = ensure_parameter_widgets(all_warehouses, available_catalogs, own_catalogs, data_catalog_choices(typed_catalogs))
    picked_wh, picked_cat, picked_data = pickers["warehouse"], pickers["catalog"], pickers["data"]
    picked_data_all = pickers["data_all"]
    missing_messages = []
    if picked_data is None:
        missing_messages.append(pickers["data_problem"])

    if warehouse_override:
        picked_wh = next((wh for wh in all_warehouses if wh.id == warehouse_override), None)
        if picked_wh is None:
            raise ValueError(f"warehouse_id {warehouse_override!r} in the test setting is not a SQL warehouse you can use "
                             f"(showing first 5 ids): {[wh.id for wh in all_warehouses[:5]]}")
    elif picked_wh is None:
        missing_messages.append(pickers["warehouse_problem"])

    schema_pair = inspire_schema_setting(env.get("inspire_schema", INSPIRE_SCHEMA_OFF))
    if schema_pair:
        picked_cat = schema_pair[0]
    elif catalog_override:
        picked_cat = resolve_catalog(catalog_override, available_catalogs)[0]
        if picked_cat is None:
            raise ValueError(f"catalog {catalog_override!r} in the test setting is not one of the {len(available_catalogs)} catalogs "
                             f"you can use (showing first 5): {available_catalogs[:5]}")
    elif picked_cat is None:
        missing_messages.append(pickers["catalog_problem"])

    if missing_messages:
        steps = ("The pickers at the top of the notebook are now lists you can also type into. Run this installer again to show them, "
                 "then pick or type both values." if pickers["replaced"] else
                 "Pick a value from each list at the top of the notebook, or type it, then run this installer again.")
        show_warning_banner("Choose notebook parameter values first", steps + "\n\n" + "\n".join(missing_messages))
        return {"ready": False}

    if schema_pair and picked_cat not in available_catalogs:
        raise ValueError(f"INSPIRE_SCHEMA names catalog `{picked_cat}`, which is not a catalog you can see "
                         f"(showing first 5): {available_catalogs[:5]}. Fix INSPIRE_SCHEMA, or leave it empty.")
    warehouse_id = picked_wh.id
    warehouse_name = picked_wh.name or warehouse_id
    catalog = picked_cat

    schema = schema_pair[1] if schema_pair else "_inspire"
    inspire_db = f"{catalog}.{schema}"
    app_name = app_name_override or "inspire-ai"
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,28}[a-z0-9]", app_name):
        raise ValueError(f"App name {app_name!r} must be 2-30 lowercase letters, digits or hyphens")
    sp_name = f"{app_name}-sp"
    folders = install_folders(user_email, app_name, bool(schema_pair))

    print(f"Selected warehouse: {warehouse_name} ({warehouse_id})")
    print(f"Selected catalog:   {catalog}  →  {inspire_db}")
    if schema_pair:
        print(f"Install into {inspire_db} (INSPIRE_SCHEMA): {SCHEMA_MODE_CATALOG_NOTE}. Files go under {folders['APPS_PARENT'].rsplit('/', 1)[0]}.")

    release_version = str(env["manifest"]["version"])
    release_tag = str(env["manifest"].get("tag") or release_version)
    source_zip = (env.get("files") or {}).get(APP_ZIP, "")
    if not source_zip:
        raise FileNotFoundError(f"The Inspire {release_version} release holds no {APP_ZIP}. Download the release again.")
    assets_tar = (env.get("files") or {}).get(ASSETS_TAR, "")
    if not assets_tar:
        raise FileNotFoundError(f"The Inspire {release_version} release holds no {ASSETS_TAR}. Download the release again.")

    api_base = workspace_host.rstrip("/")
    try:
        auth_header = w.config.authenticate()
        api_headers = auth_header if isinstance(auth_header, dict) else {"Authorization": f"Bearer {auth_header}"}
    except Exception:
        api_headers = {
            "Authorization": f"Bearer {dbutils.notebook.entry_point.getDbutils().notebook().getContext().apiToken().get()}"
        }

    def api(method, path, body=None, timeout=None):
        fn = {
            "GET": requests.get,
            "POST": requests.post,
            "PUT": requests.put,
            "PATCH": requests.patch,
            "DELETE": requests.delete,
        }[method]
        kwargs = {"headers": api_headers}
        if body is not None:
            kwargs["json"] = body
        if timeout is not None:
            kwargs["timeout"] = timeout
        return fn(f"{api_base}{path}", **kwargs)

    def api_get(path):
        response = api("GET", path)
        response.raise_for_status()
        return response.json()

    def app_defaults(app_url):
        response = requests.get(f"{app_url.rstrip('/')}{APP_DEFAULTS_ROUTE}", headers=api_headers, timeout=30, allow_redirects=False)
        try:
            return response.status_code, response.json()
        except ValueError:
            return response.status_code, None

    ctx = {
        "ready": True,
        "w": w,
        "USER_EMAIL": user_email,
        "WORKSPACE_HOST": workspace_host,
        "ACCOUNT_ID": _account_id(w),
        "WAREHOUSE_ID": warehouse_id,
        "WAREHOUSE_NAME": warehouse_name,
        "CATALOG": catalog,
        "SCHEMA": schema,
        "INSPIRE_DB": inspire_db,
        "APP_NAME": app_name,
        "SP_NAME": sp_name,
        "USER_GROUPS": [str(getattr(g, "display", "") or "") for g in (getattr(current_user, "groups", None) or [])],
        "RELEASE_VERSION": release_version,
        "RELEASE_TAG": release_tag,
        "SOURCE_ZIP": source_zip,
        "SCHEMA_MODE": bool(schema_pair),
        "ASSETS_PARENT": folders["ASSETS_PARENT"],
        "APP_FOLDER": folders["APP_FOLDER"],
        "BUNDLE_ROOT": f"{folders['APPS_PARENT']}/{app_name}",
        "DATA_CATALOGS": picked_data or [],
        "DATA_ALL_PICKED": picked_data_all,
        "ASSETS_TAR": assets_tar,
        "TEST_TAG": str(settings.get("test_tag") or "").strip(),
        "ASSETS_ROOT": f"{folders['ASSETS_PARENT']}/{release_version}",
        "CREATE_CATALOG": not schema_pair and catalog == INSPIRE_CATALOG and INSPIRE_CATALOG not in available_catalogs,
        "available_catalogs": available_catalogs,
        "api": api,
        "api_get": api_get,
        "app_defaults": app_defaults,
    }
    if env.get("new_apps_catalog_access"):
        ctx["NEW_APPS_CATALOG_ACCESS"] = str(env["new_apps_catalog_access"]).strip().lower()
    return ctx


def step_bundle(ctx):
    print(f"Unpacking Inspire {ctx['RELEASE_VERSION']} into a new folder under {ctx['BUNDLE_ROOT']} ...")
    ctx["SOURCE_FOLDER"] = _unpack_bundle(ctx["SOURCE_ZIP"], ctx["BUNDLE_ROOT"])
    print(f"  Source from zip: {ctx['SOURCE_FOLDER']}")


def step_cleanup(ctx):
    api = ctx["api"]
    api_get = ctx["api_get"]
    app_name = ctx["APP_NAME"]
    sp_name = ctx["SP_NAME"]

    print("Cleaning up...")
    try:
        in_use = _app_service_principal_ids(api_get)
    except Exception as exc:
        print(f"  ⚠️ Could not list apps ({_error_words(exc)}); no service principal is deleted")
        in_use = None
    seen = set()
    for search in dict.fromkeys([app_name, sp_name, app_name.replace("-", "_")]):
        try:
            sps = api_get(f"/api/2.0/preview/scim/v2/ServicePrincipals?filter=displayName co \"{search}\"")
            resources = [sp for sp in sps.get("Resources", []) if sp.get("id") not in seen]
            seen.update(sp.get("id") for sp in resources)
            for sp in resources:
                if _is_own_service_principal(sp.get("displayName", ""), app_name, sp_name) and \
                        in_use is not None and sp.get("applicationId") in in_use:
                    print(f"  Keeping SP: {sp.get('displayName')} (AppID: {sp.get('applicationId')}): an app still uses it")
            for sp in _deletable_service_principals(resources, app_name, sp_name, in_use):
                sp_id = sp.get("id")
                print(f"  Deleting SP: {sp.get('displayName')} (ID: {sp_id}, AppID: {sp.get('applicationId')})")
                api("DELETE", f"/api/2.0/preview/scim/v2/ServicePrincipals/{sp_id}")
        except Exception:
            pass

    print("  Clean ✅")


AGENT_SIDECAR_DIR = "agent_notebooks"


def _write_agent_sidecars(source_folder, agent):
    """The workspace turns the .ipynb files in the App's source folder into notebook objects, which the deployed App does not carry:
    its auto-publish then failed with ENOENT. Write each notebook beside the App as a plain .json file (it stays a file); the App reads it from there."""
    folder = os.path.join(source_folder, AGENT_SIDECAR_DIR)
    try:
        os.makedirs(folder, exist_ok=True)
        for name in AGENT_NOTEBOOKS:
            dest = os.path.join(folder, f"{name}.json")
            with open(dest, "wb") as handle:
                handle.write(agent[name])
            print(f"Agent notebook copy for the App: ✅ {dest}")
    except OSError as exc:
        print(f"  ⚠️ Could not write the agent notebook copies in {folder} ({_error_words(exc)}): Start may fail with ENOENT until the installer runs again")


def _agent_fingerprint(agent):
    """The App's agentFingerprint (backend/lib/agentPublish.js): sha256 over each agent file name and its bytes, in AGENT_FILES order."""
    digest = hashlib.sha256()
    for name in AGENT_FILES:
        digest.update(name.encode("utf-8"))
        digest.update(agent[name])
    return digest.hexdigest()


def _write_publish_signature(source_folder, agent):
    """REQ-1396: the installer just published this build, so it signs it (backend/.notebook_publish_sig); the first launch after an App start
    then finds the signature current and does not force a publish with the caller's token."""
    folder = os.path.join(source_folder, "backend")
    try:
        os.makedirs(folder, exist_ok=True)
        with open(os.path.join(folder, ".notebook_publish_sig"), "w", encoding="utf-8") as handle:
            handle.write(_agent_fingerprint(agent))
        print("Publish signature for the App: ✅")
    except OSError as exc:
        print(f"  ⚠️ Could not write the publish signature in {folder} ({_error_words(exc)}): the first launch after a start may publish again")


def step_schema_and_notebooks(ctx):
    w = ctx["w"]
    warehouse_id = ctx["WAREHOUSE_ID"]
    catalog = ctx["CATALOG"]
    schema = ctx["SCHEMA"]
    source_folder = ctx["SOURCE_FOLDER"]
    api = ctx["api"]

    if warehouse_id:
        stmt = w.statement_execution.execute_statement(
            warehouse_id=warehouse_id,
            statement=f"CREATE SCHEMA IF NOT EXISTS `{catalog}`.`{schema}`",
            wait_timeout="30s",
        )
        print(f"Schema: {'✅' if stmt.status and stmt.status.state == StatementState.SUCCEEDED else '⚠️ ' + str(stmt.status)}")

    notebook_dest = f"{ctx['APP_FOLDER']}/inspire_discover"
    notebook_path = None

    agent = {}
    for name in AGENT_FILES:
        stem = name.rsplit(".", 1)[0]
        candidates = [f"{source_folder}/{name}"] + ([f"{source_folder}/{stem}"] if name.endswith(".ipynb") else [])
        source = next((c for c in candidates if os.path.exists(c)), None)
        if not source:
            print(f"⚠️ {name} not found in: {os.listdir(source_folder)[:20]}")
            raise FileNotFoundError(f"{name} not found in source folder")
        print(f"Agent source: {source}")
        b64_part = export_workspace_b64(ctx, source, export_formats=("JUPYTER",) if name.endswith(".ipynb") else ("AUTO", "RAW"))
        if not b64_part:
            raise FileNotFoundError(f"Could not export or read agent file: {source}")
        agent[name] = base64.b64decode(b64_part)
    lib_bytes = agent[AGENT_LIB]
    lib_pin = hashlib.sha256(lib_bytes).hexdigest()
    pins = {name: _lib_pins(agent[name]) for name in AGENT_NOTEBOOKS}
    bad = [f"{name} pins {', '.join(found) or 'no INSPIRE_LIB_SHA256'}" for name, found in pins.items() if found != [lib_pin]]
    if bad:
        raise RuntimeError(f"❌ {AGENT_LIB} does not match INSPIRE_LIB_SHA256 (sha256 {lib_pin}): {'; '.join(bad)}. Nothing was published.")
    lib_text = lib_bytes.decode("utf-8")
    try:
        ctx["APP_USER_SCOPES"] = inspire_app_scopes(lib_text)
        print(f"App user scopes: {', '.join(ctx['APP_USER_SCOPES'])}")
    except Exception as exc:
        ctx["APP_USER_SCOPES"] = list(INSPIRE_APP_OWN_SCOPES)
        ctx["USER_SCOPES_NOTE"] = (f"Inspire could not read the App user scopes from the bundled agent notebook ({_error_words(exc)}), so it asks only for "
                                   "its own scopes: the Run tab cannot show pages Inside Inspire, and an App it builds may refuse a settings "
                                   "change sent from Inspire")
        print(f"  ⚠️ {ctx['USER_SCOPES_NOTE']}")
    ctx["AGENT_NOTEBOOK_TEXT"] = lib_text
    ctx["GENIE_CODE_SUMMARY"] = genie_code_install_check(api, ctx["AGENT_NOTEBOOK_TEXT"], ctx.get("USER_EMAIL") or "you")
    print(f"Databricks AI: {ctx['GENIE_CODE_SUMMARY']}")
    try:
        ctx["LAKEBASE"] = agent_lakebase(lib_text)
    except Exception as exc:
        ctx["LAKEBASE"] = None
        ctx["LAKEBASE_NOTE"] = (f"go/inspire could not read the Lakebase project and catalog from the bundled agent notebook ({_error_words(exc, None)}), "
                                f"so it set up no Lakebase: {LAKEBASE_DELTA}")
        print(f"  ⚠️ {ctx['LAKEBASE_NOTE']}")

    try:
        api("POST", "/api/2.0/workspace/mkdirs", {"path": ctx["APP_FOLDER"]})
    except Exception:
        pass
    for name in AGENT_FILES:
        dest = f"{ctx['APP_FOLDER']}/{name.rsplit('.', 1)[0] if name.endswith('.ipynb') else name}"
        try:  # replace in place (a run may start from it); delete first only an object of the other type
            held = api("GET", f"/api/2.0/workspace/get-status?path={requests.utils.quote(dest)}")
            if held.status_code == 200 and held.json().get("object_type") != ("NOTEBOOK" if name.endswith(".ipynb") else "FILE"):
                api("POST", "/api/2.0/workspace/delete", {"path": dest})
        except Exception:
            pass
        body = {"path": dest, "content": base64.b64encode(agent[name]).decode("utf-8"), "overwrite": True}
        body.update({"format": "JUPYTER", "language": "PYTHON"} if name.endswith(".ipynb") else {"format": "AUTO"})
        resp = api("POST", "/api/2.0/workspace/import", body)
        if resp.status_code not in (200, 201):
            raise RuntimeError(f"❌ Agent publish failed for {dest}: {resp.status_code} {_api_message(resp)}")
        print(f"Published to: ✅ {dest}")
    _write_agent_sidecars(source_folder, agent)
    _write_publish_signature(source_folder, agent)
    notebook_path = notebook_dest

    try:
        verify = api("GET", f"/api/2.0/workspace/get-status?path={requests.utils.quote(notebook_dest)}")
        if verify.status_code == 200:
            print(f"Verified: ✅ {verify.json().get('object_type')} at {notebook_dest}")
    except Exception:
        pass

    if not notebook_path:
        raise RuntimeError("❌ Notebook publish failed.")

    ctx["NOTEBOOK_DEST"] = notebook_dest
    ctx["NOTEBOOK_PATH"] = notebook_path
    print(f"NOTEBOOK_PATH = {notebook_path}")

    generate_demo_dest = f"{ctx['APP_FOLDER']}/dbx_generate_demo_data"
    generate_source = None
    for candidate in [f"{source_folder}/dbx_generate_demo_data.py", f"{source_folder}/dbx_generate_demo_data"]:
        if os.path.exists(candidate):
            generate_source = candidate
            break

    if generate_source:
        print(f"Demo generator source: {generate_source}")
        gen_b64 = export_workspace_b64(ctx, generate_source, export_formats=("SOURCE", "JUPYTER"))
        if gen_b64:
            try:
                api("POST", "/api/2.0/workspace/mkdirs", {"path": ctx["APP_FOLDER"]})
            except Exception:
                pass
            gen_resp = api(
                "POST",
                "/api/2.0/workspace/import",
                {"path": generate_demo_dest, "format": "SOURCE", "content": gen_b64, "language": "PYTHON", "overwrite": True},
            )
            if gen_resp.status_code in (200, 201):
                print(f"Published demo generator: ✅ {generate_demo_dest}")
            else:
                print(f"Demo generator publish: ⚠️ {gen_resp.status_code} {_api_message(gen_resp)}")
        else:
            print(f"⚠️ Could not read demo generator from {generate_source}")
    else:
        print("⚠️ dbx_generate_demo_data not found in source, so the demo pipeline notebook is not published")

    ctx["GENERATE_DEMO_DEST"] = generate_demo_dest


DEPLOY_WAIT_MINUTES = 20
COMPUTE_WAIT_MINUTES = 30
WAIT_POLL_SECONDS = 10
WAIT_PROGRESS_SECONDS = 120


def _wait_polls(minutes):
    return minutes * 60 // WAIT_POLL_SECONDS


def _wait_progress(what, poll, state):
    """One line every 2 minutes while an install wait runs (poll is 0-based)."""
    elapsed = (poll + 1) * WAIT_POLL_SECONDS
    if elapsed % WAIT_PROGRESS_SECONDS == 0:
        print(f"  Still waiting for {what} ({elapsed // 60} min, {state})")


def _deploy_once(api, api_get, app_name, source_folder, app_url):
    resp = api("POST", f"/api/2.0/apps/{app_name}/deployments", {"source_code_path": source_folder})
    if resp.status_code not in (200, 201):
        raise RuntimeError(f"Deploy failed: {_api_message(resp)}")
    deploy_id = resp.json().get("deployment_id", "")
    said = ""
    for poll in range(_wait_polls(DEPLOY_WAIT_MINUTES)):
        data = api_get(f"/api/2.0/apps/{app_name}")
        pending, active = data.get("pending_deployment", {}), data.get("active_deployment", {})
        deployment = (
            pending if pending.get("deployment_id") == deploy_id
            else active if active.get("deployment_id") == deploy_id
            else pending or active
        )
        state = deployment.get("status", {}).get("state", "?")
        if state != said:
            print(f"  Deploy: {state}")
            said = state
        app_url = _noted_app_url(app_url, data)
        if state == "SUCCEEDED":
            return deploy_id, app_url
        if state in ("FAILED", "CANCELLED"):
            raise RuntimeError(f"Deploy {state}: {deployment.get('status', {}).get('message', '')}")
        _wait_progress("the deployment", poll, state)
        time.sleep(WAIT_POLL_SECONDS)
    raise RuntimeError(f"The App {app_name} was still deploying after {DEPLOY_WAIT_MINUTES} minutes. Check Compute → Apps → {app_name}, then run the installer again.")


def step_create_app_and_find_sp(ctx):
    api = ctx["api"]
    api_get = ctx["api_get"]
    source_folder = ctx["SOURCE_FOLDER"]
    inspire_db = ctx["INSPIRE_DB"]
    warehouse_id = ctx["WAREHOUSE_ID"]
    notebook_path = ctx["NOTEBOOK_PATH"]
    sp_name = ctx["SP_NAME"]
    app_name = ctx["APP_NAME"]
    catalog = ctx["CATALOG"]

    sp_before = set()
    try:
        data = api_get("/api/2.0/preview/scim/v2/ServicePrincipals?count=500")
        for sp in data.get("Resources", []):
            sp_before.add(sp.get("applicationId", ""))
    except Exception:
        pass
    print(f"SPs before deploy: {len(sp_before)}")

    app_yaml_path = f"{source_folder}/app.yaml"
    release_env = {"INSPIRE_RELEASE_TAG": ctx["RELEASE_TAG"]} if ctx.get("RELEASE_TAG") else {}
    try:
        builder_id, builder_app_id = ensure_builder_service_principal(api, api_get)
        ctx["BUILDER_SP_APP_ID"] = builder_app_id
        if builder_app_id:
            release_env["INSPIRE_BUILDER_SP_ID"] = builder_app_id
        print(f"Builder service principal: {BUILDER_SP_NAME} ({builder_app_id})")
    except Exception as exc:
        builder_id = ""
        print(f"  ⚠️ Could not create the {BUILDER_SP_NAME} service principal (an admin creates it): {_error_words(exc)}")
    data_env = {**installer_data_catalog_env(ctx.get("DATA_CATALOGS"), ctx.get("DATA_ALL_PICKED", False)),
                **granted_catalog_env(ctx.get("DATA_CATALOGS"), catalog)}
    def write_yaml(env):
        return write_app_yaml_deploy(app_yaml_path, inspire_db, warehouse_id, notebook_path, sp_name, ctx.get("ASSETS_PATH"),
                                     ctx.get("TEST_TAG"), {**env, **data_env} or None)
    wanted_yaml = write_yaml(release_env)
    print("app.yaml: ✅")

    app_url = ""
    scopes = _merged_scopes(ctx.get("APP_USER_SCOPES"), INSPIRE_APP_OWN_SCOPES)
    description = app_description(ctx["RELEASE_VERSION"])
    resp, note = _create_app(api, app_name, description, scopes)
    if resp.status_code in (200, 201):
        print(f"App created: {app_name}")
        app_url = _noted_app_url(app_url, resp.json())
    elif "already exists" in resp.text.lower() or _app_exists(api_get, app_name):
        print(f"App exists: {app_name}")
        current = api_get(f"/api/2.0/apps/{app_name}")
        ctx["PREVIOUS_GRANTED_CATALOGS"] = _previous_granted_catalogs(api, current)
        kept = unrevoked_drops(ctx["PREVIOUS_GRANTED_CATALOGS"], ctx.get("DATA_CATALOGS"), catalog)
        if kept:  # a dropped catalog not yet revoked stays in the record, so the next confirmed run can revoke it
            data_env.update(granted_catalog_env(ctx.get("DATA_CATALOGS"), catalog, kept))
            wanted_yaml = write_yaml(release_env)
        app_url = _noted_app_url(app_url, current)
        described = _apply_description(api, api_get, app_name, description, current)
        print(f"  ⚠️ {described}" if described else f"App description: ✅ {description}")
        note = _apply_user_scopes(api, api_get, app_name, scopes, current)
    else:
        raise RuntimeError(f"Create failed: {_api_message(resp)}")
    if note:
        ctx["USER_SCOPES_NOTE"] = note
        print(f"  ⚠️ {note}")
    elif scopes:
        print(f"App user scopes: ✅ {', '.join(scopes)}")

    ctx["APP_USERS_SUMMARY"] = _app_users_access(api, app_name)
    print(f"  {ctx['APP_USERS_SUMMARY']}")

    compute_ready = False
    start_requested = False
    said = ""
    for poll in range(_wait_polls(COMPUTE_WAIT_MINUTES)):
        info = api_get(f"/api/2.0/apps/{app_name}")
        app_url = _noted_app_url(app_url, info)
        state = info.get("compute_status", {}).get("state", "?")
        if state == "ACTIVE":
            print("Compute: ACTIVE ✅")
            compute_ready = True
            break
        if state == "STOPPED" and not start_requested:
            print("  Compute: STOPPED, starting it")
            api("POST", f"/api/2.0/apps/{app_name}/start")
            start_requested = True
            continue
        if state != said:
            print(f"  Compute: {state}")
            said = state
        _wait_progress("the App compute", poll, state)
        time.sleep(WAIT_POLL_SECONDS)

    if not compute_ready:
        raise RuntimeError(
            f"App compute did not reach ACTIVE after {COMPUTE_WAIT_MINUTES} minutes (still {state}{', after the installer asked it to start' if start_requested else ''}). "
            f"Start it manually: Compute → Apps → {app_name} → Start, then re-run."
        )

    print("\nFinding new service principal...")
    time.sleep(5)

    new_sp_app_id = None
    try:
        app_info = api_get(f"/api/2.0/apps/{app_name}")
        new_sp_app_id = app_info.get("service_principal_client_id") or None
        if new_sp_app_id:
            print(f"  App SP: {app_info.get('service_principal_name')} | applicationId={new_sp_app_id}")
    except Exception as exc:
        print(f"  ⚠️ Could not read the app's service principal: {_error_words(exc)}")
    if new_sp_app_id:
        found = api_get(f"/api/2.0/preview/scim/v2/ServicePrincipals?filter=applicationId eq \"{new_sp_app_id}\"")
        if not found.get("Resources"):
            raise RuntimeError(
                f"The service principal of app '{app_name}' ({new_sp_app_id}) no longer exists. "
                f"Delete the app in Compute → Apps → {app_name}, wait until it is gone, then run this installer again."
            )

    if not new_sp_app_id:
        try:
            data = api_get("/api/2.0/preview/scim/v2/ServicePrincipals?count=500")
            for sp in data.get("Resources", []):
                app_id = sp.get("applicationId", "")
                if app_id and app_id not in sp_before:
                    new_sp_app_id = app_id
                    print(f"  NEW SP: {sp.get('displayName')} | applicationId={app_id} | id={sp.get('id')}")
        except Exception as exc:
            print(f"  ⚠️ Could not list SPs: {_error_words(exc)}")

    if not new_sp_app_id:
        print("  ⚠️ Could not find new SP by diff. Trying name search...")
        try:
            sps = api_get(f"/api/2.0/preview/scim/v2/ServicePrincipals?filter=displayName co \"{app_name}\"")
            for sp in sps.get("Resources", []):
                app_id = sp.get("applicationId", "")
                if app_id and _is_own_service_principal(sp.get("displayName", ""), app_name, sp_name):
                    new_sp_app_id = app_id
                    print(f"  Found: {sp.get('displayName')} | applicationId={app_id}")
                    break
        except Exception:
            pass

    if not new_sp_app_id:
        print("\n⚠️  COULD NOT FIND SP. You need to grant manually:")
        print("    Run: fetch('/api/health').then(r=>r.json()).then(d=>console.log(d.envVars.SP_CLIENT_ID_resolved))")
        print(f"    Then: GRANT USE CATALOG ON CATALOG `{catalog}` TO `<applicationId>`")
    else:
        print(f"\n✅ Runtime SP applicationId: {new_sp_app_id}")
    granted = False
    if builder_id and new_sp_app_id:
        try:
            allow_builder_run_as(api, api_get, ctx.get("ACCOUNT_ID"), builder_app_id, new_sp_app_id)
            granted = True
            print(f"  {BUILDER_SP_NAME}: the App may run builds as it ✅")
        except Exception as exc:
            print(f"  ⚠️ The App may not run builds as {BUILDER_SP_NAME}, so builds run as the App until an account admin gives it the "
                  f"Service principal user role on {BUILDER_SP_NAME}: {_error_words(exc)}")
    if builder_id and not granted:
        wanted_yaml = write_yaml({k: v for k, v in release_env.items() if k != "INSPIRE_BUILDER_SP_ID"})

    ctx["app_url"] = app_url
    ctx["NEW_SP_APP_ID"] = new_sp_app_id
    ctx["APP_YAML_PATH"] = app_yaml_path
    ctx["WANTED_YAML"] = wanted_yaml


def step_deploy_source(ctx):
    api = ctx["api"]
    api_get = ctx["api_get"]
    source_folder = ctx["SOURCE_FOLDER"]
    app_name = ctx["APP_NAME"]
    app_yaml_path = ctx["APP_YAML_PATH"]
    wanted_yaml = ctx["WANTED_YAML"]
    app_url = ctx.get("app_url", "")
    if ctx.get("SCHEMA_MODE") and ctx.get("NEW_SP_APP_ID"):
        print(f"  {_mvp_folder_access(api, ctx['NOTEBOOK_PATH'], ctx['NEW_SP_APP_ID'])}")

    unread = unasked = None
    for attempt in range(1, APP_DEPLOY_TRIES + 1):
        _put_app_yaml(api, app_yaml_path, wanted_yaml)
        deploy_id, app_url = _deploy_once(api, api_get, app_name, source_folder, app_url)
        problem, unread = _deployed_settings_problem(api, api_get, app_name, deploy_id, wanted_yaml)
        if not problem:
            problem, unasked = _app_defaults_problem(ctx, app_url)
        if not problem:
            break
        if attempt == APP_DEPLOY_TRIES:
            raise RuntimeError(f"Deployed {APP_DEPLOY_TRIES} times, and each time {problem}. Run the installer again; if it fails the same "
                               f"way, check that you can manage the App {app_name}.")
        print(f"  ⚠️ Deploy {attempt} of {APP_DEPLOY_TRIES}: {problem}. Deploying again.")
        time.sleep(10)

    print("Deployed ✅")
    if not unasked:
        print("App settings: ✅ the App reports its warehouse and database, so it opens past the setup wizard")
    elif not unread:
        print("App settings: ✅ the deployed app.yaml holds the warehouse and database")
    else:
        print(f"  ⚠️ Could not confirm the App's settings: {unread}, and {unasked}. Open the App: if it asks for a workspace "
              f"connection, run the installer again.")
    if ctx.get("BUNDLE_ROOT"):
        try:
            in_use = _app_source_paths(api_get)
        except Exception as exc:
            print(f"  ⚠️ Could not list apps ({_error_words(exc)}); no older bundle is removed")
            in_use = None
        _remove_old_bundles(ctx["w"], ctx["BUNDLE_ROOT"], source_folder, in_use)
    ctx["app_url"] = app_url
    for line in app_model_check(ctx, app_url):
        print(f"  {line}")


def _privilege_word(value):
    return str(value or "").strip().upper().replace("_", " ")


def _can_grant(person):
    return bool({_privilege_word(p) for p in person or []} & {"OWNER", "MANAGE"})


def _below_catalog_sql(catalog):
    return " UNION ALL ".join(
        f"SELECT '{level}' AS level, {schema} AS schema_name, {name} AS object_name, privilege_type AS privilege "
        f"FROM `{catalog}`.information_schema.{view} WHERE lower(grantee) = '{NEW_APPS_ACCOUNT_USERS}'"
        for level, view, schema, name in BELOW_CATALOG_VIEWS)


def _real_grants(catalog, account_users, below):
    real = [f"{_privilege_word(p)} on catalog {catalog}" for p in account_users or []
            if _privilege_word(p) not in METADATA_ONLY_PRIVILEGES + ("USE CATALOG",)]
    for row in below or []:
        schema, privilege, level = str(row.get("schema_name") or ""), _privilege_word(row.get("privilege")), str(row.get("level") or "")
        if schema.lower() == SYSTEM_SCHEMA or privilege in METADATA_ONLY_PRIVILEGES:
            continue
        where = f"{catalog}.{schema}" if level == "schema" else f"{catalog}.{schema}.{row.get('object_name')}"
        real.append(f"{privilege} on {level} {where}")
    return list(dict.fromkeys(real))


def _new_apps_catalog_decision(catalog, account_users, person, below, inspire_manages):
    if {_privilege_word(p) for p in account_users or []} & {"USE CATALOG", "ALL PRIVILEGES"}:
        return "held", []
    if inspire_manages:
        return "inspire", []
    if not _can_grant(person):
        return "owner", []
    real = _real_grants(catalog, account_users, below)
    return ("below", real) if real else ("grant", [])


def _run_statement(w, warehouse_id, sql):
    stmt = _wait_statement(w, w.statement_execution.execute_statement(warehouse_id=warehouse_id, statement=sql, wait_timeout="15s"))
    if not (stmt.status and stmt.status.state == StatementState.SUCCEEDED):
        raise RuntimeError(stmt.status.error.message if stmt.status and stmt.status.error else str(stmt.status))
    return stmt


def _statement_rows(w, warehouse_id, sql):
    stmt = _run_statement(w, warehouse_id, sql)
    names = [str(c.name).lower() for c in stmt.manifest.schema.columns]
    return [dict(zip(names, row)) for row in ((stmt.result.data_array if stmt.result else None) or [])]


def _catalog_access_for_new_apps(ctx, sp):
    w, warehouse_id, catalog = ctx["w"], ctx["WAREHOUSE_ID"], ctx["CATALOG"]
    need = f"⚠️ Apps that Implement creates cannot read result tables in `{catalog}` yet: their service principals need USE CATALOG"
    use_ask = f"GRANT USE CATALOG ON CATALOG `{catalog}` TO `{NEW_APPS_ACCOUNT_USERS}`"
    owners = (f"A catalog owner can run {use_ask}" if _customer_catalog(ctx)
              else f"A catalog owner can run GRANT MANAGE ON CATALOG `{catalog}` TO `{sp}`, or {use_ask}")
    try:
        owner = str(getattr(w.catalogs.get(catalog), "owner", "") or "")
        rows = _statement_rows(w, warehouse_id, f"SHOW GRANTS ON CATALOG `{catalog}`")
    except Exception as exc:
        return f"⚠️ Could not check who can use catalog `{catalog}`: {_error_words(exc, 120)}"
    grants = [(str(r.get("principal") or "").strip().lower(), _privilege_word(r.get("actiontype"))) for r in rows]
    account_users = [p for who, p in grants if who == NEW_APPS_ACCOUNT_USERS]
    inspire = owner.lower() == sp.lower() or (sp.lower(), "MANAGE") in grants
    try:
        person = _person_privileges(*_catalog_privileges(ctx, catalog))
    except Exception:
        person = []
    decision, real = _new_apps_catalog_decision(catalog, account_users, person, [], inspire)
    if decision == "grant":
        try:
            below = _statement_rows(w, warehouse_id, _below_catalog_sql(catalog))
        except Exception as exc:
            return (f"{need}, and what account users hold below catalog `{catalog}` could not be read ({_error_words(exc, 120)}), "
                    f"so the installer granted nothing to account users. {owners}")
        decision, real = _new_apps_catalog_decision(catalog, account_users, person, below, inspire)
    if decision == "held":
        return f"New Apps can use catalog `{catalog}`: account users hold USE CATALOG ✅"
    if decision == "inspire":
        return f"New Apps can use catalog `{catalog}`: Inspire can grant them USE CATALOG ✅"
    if decision == "below":
        shown = real[:REAL_GRANTS_SHOWN] + ([f"{len(real) - REAL_GRANTS_SHOWN} more"] if len(real) > REAL_GRANTS_SHOWN else [])
        return (f"{need}, which account users do not hold, and the installer did not grant it: account users already hold "
                f"{', '.join(shown)}, which USE CATALOG would open to every account user. {owners}")
    if decision == "grant":
        sql = f"GRANT USE CATALOG ON CATALOG `{catalog}` TO `{NEW_APPS_ACCOUNT_USERS}`"
        try:
            _run_statement(w, warehouse_id, sql)
        except Exception as exc:
            return f"{need}, and {sql} failed ({_error_words(exc, 120)}). {owners}"
        return (f"New Apps can use catalog `{catalog}`: the installer granted USE CATALOG on it to account users ✅. "
                f"This opens no data by itself: account users hold no schema, table, volume or function in `{catalog}`")
    only = "" if _customer_catalog(ctx) else ", and Inspire can grant it only with MANAGE on the catalog"
    return f"{need}, which account users do not hold{only}. {owners}"


def _effective_privileges(ctx, catalog, principal, kind="catalog"):
    data = ctx["api_get"](f"/api/2.1/unity-catalog/effective-permissions/{kind}/{urllib.parse.quote(catalog)}?principal={urllib.parse.quote(principal)}")
    return {str(p.get("privilege") or "").upper() for a in data.get("privilege_assignments") or [] for p in a.get("privileges") or []}


def _new_apps_probe(ctx, sp):
    """REQ-456: what a fresh App service principal can do on the Inspire catalog, read from Unity Catalog's own evaluation.

    A new App's only group is account users, so account users must hold USE CATALOG; Inspire's principal must hold USE CATALOG and CREATE SCHEMA
    to create, own and share the result schemas. Returns (ok, line, statements).
    """
    catalog = ctx["CATALOG"]
    use = f"GRANT USE CATALOG ON CATALOG `{catalog}` TO `{NEW_APPS_ACCOUNT_USERS}`"
    manage = f"GRANT MANAGE ON CATALOG `{catalog}` TO `{sp}`"
    create = f"GRANT CREATE SCHEMA ON CATALOG `{catalog}` TO `{sp}`"
    covers = lambda held, privilege: bool(held & {privilege, "ALL_PRIVILEGES"})
    customer = _customer_catalog(ctx)
    try:
        users = _effective_privileges(ctx, catalog, NEW_APPS_ACCOUNT_USERS)
        inspire = _effective_privileges(ctx, catalog, sp)
    except Exception as exc:
        return (False, f"⚠️ New Apps cannot read Build results in `{catalog}`: what account users and {sp} hold on it could not be read "
                       f"({_error_words(exc, 120)})", [use] if customer else [use, manage])
    missing, statements = [], []
    if not covers(users, "USE_CATALOG"):
        missing.append("account users hold no USE CATALOG")
        statements += [use] if customer else [use, manage]
    if not covers(inspire, "USE_CATALOG"):
        missing.append(f"{sp} holds no USE CATALOG")
        statements.append(f"GRANT USE CATALOG ON CATALOG `{catalog}` TO `{sp}`")
    if not covers(inspire, "CREATE_SCHEMA"):
        missing.append(f"{sp} holds no CREATE SCHEMA, so Inspire cannot create the result schemas it owns")
        statements.append(create)
    if missing:
        return False, f"⚠️ New Apps cannot read Build results in `{catalog}`: {'; '.join(missing)}", list(dict.fromkeys(statements))
    return True, f"New Apps can read Build results in `{catalog}`: account users hold USE CATALOG, Inspire owns the result schemas ✅", []


def _new_apps_access_check(ctx, sp):
    """REQ-456, REQ-458: the same check for every install, whatever catalog or schema was picked. It stops the install before the deploy
    and prints the exact GRANT statements."""
    ok, line, statements = _new_apps_probe(ctx, sp)
    ctx["NEW_APPS_PROBE"] = line
    print(f"  {line}")
    if ok:
        return
    catalog = ctx["CATALOG"]
    if ctx.get("NEW_APPS_CATALOG_ACCESS") == "off":
        print(f"  ⚠️ NEW_APPS_CATALOG_ACCESS is \"off\" (older notebook), so the new-App grants on `{catalog}` were skipped and Build cannot share results until a catalog owner runs the GRANTs above. Continuing.")
        return
    manage = f"GRANT MANAGE ON CATALOG `{catalog}` TO `{sp}`"
    needed = [sql for sql in statements if sql != manage]
    own = "" if _customer_catalog(ctx) else f", or, because `{catalog}` is Inspire's own catalog, {manage} so Inspire can grant it"
    raise RuntimeError(f"{line[3:] if line.startswith('⚠️ ') else line}. A catalog owner runs {' and '.join(needed)} (opens no data){own}. Or pick another catalog. "
                       "go/inspire stopped before it deploys the new App version, so the App keeps its last working version. "
                       "Then run this installer again.")

def _read_catalogs(ctx):
    """C69-INST-SCHEMA-SAMECAT: the picked data catalogs that get read grants. The install catalog is left out only when the App owns it (normal mode);
    in schema mode the App holds rights only on its schema, so a source catalog equal to the install catalog still needs its read grants."""
    return [cat for cat in ctx.get("DATA_CATALOGS") or [] if ctx.get("SCHEMA_MODE") or cat != ctx["CATALOG"]]


def _grant_account_users(ctx):
    """REQ-456, REQ-458: new Apps hold only what account users hold, so account users get USE SCHEMA on the Inspire schema and USE CATALOG on
    every data catalog the person picked. Neither opens data by itself: the App's own schema and table grants stay per App. Returns the refusals."""
    catalog, schema = ctx["CATALOG"], ctx["SCHEMA"]
    grants = [f"GRANT USE CATALOG ON CATALOG `{catalog}` TO `{NEW_APPS_ACCOUNT_USERS}`",
              f"GRANT USE SCHEMA ON SCHEMA `{catalog}`.`{schema}` TO `{NEW_APPS_ACCOUNT_USERS}`"]
    others = _read_catalogs(ctx)
    # catalog-level USE SCHEMA inherits to every schema of the catalog and opens no data; SELECT is never granted to account users
    grants += [f"GRANT {p} ON CATALOG `{cat}` TO `{NEW_APPS_ACCOUNT_USERS}`" for cat in others for p in ("USE CATALOG", "USE SCHEMA")]
    failed = _run_scan_grants(ctx["w"], ctx["WAREHOUSE_ID"], grants)
    print(f"  Account users get USE SCHEMA on `{catalog}`.`{schema}` and USE CATALOG and USE SCHEMA on {_plural(len(others), 'data catalog')}, "
          f"which opens no data by itself: {len(grants) - len(failed):,} of {len(grants):,} ran {'✅' if not failed else '⚠️'}")
    for sql, error in failed.items():
        print(f"  ⚠️ {sql}: {error}")
    return failed


def _stop_on_refused_account_grants(failed, ctx=None):
    """A refused account-users grant stops the install. The one exception is a data catalog whose own read grant for the App was also refused:
    that is already printed as the admin's statement (REQ-132, a refused read grant never stops the install), so it is not stopped twice."""
    refused = " ".join((ctx or {}).get("READ_REFUSED") or [])
    failed = {sql: error for sql, error in failed.items()
              if not (" ON CATALOG `" in sql and f"ON CATALOG `{sql.split(' ON CATALOG `', 1)[1].split('`')[0]}` TO" in refused)}
    if failed:
        raise RuntimeError(f"New Apps cannot read Build results until account users hold: {'; '.join(failed)}"
                           f" (first reason: {str(next(iter(failed.values())))}). "
                           "A catalog owner can run them. Inspire stopped before it deploys the new App version, so the App keeps its last working version. "
                           "Then run this installer again.")


def _unheld_grants(ctx, principal, checks):
    """REQ-456, REQ-458: reads back what Unity Catalog says the principal holds and returns the exact GRANT for each privilege it does not.
    checks is (kind, full name, privilege). A read that fails is skipped: the probe and the grant refusals already report it."""
    missing = []
    for kind, name, privilege in checks:
        try:
            held = _effective_privileges(ctx, name, principal, kind)
        except Exception:
            continue
        if not held & {privilege.replace(" ", "_"), "ALL_PRIVILEGES"}:
            quoted = ".".join(f"`{part}`" for part in name.split("."))
            missing.append(f"GRANT {privilege} ON {kind.upper()} {quoted} TO `{principal}`")
    return missing


def _account_users_use_checks(ctx):
    catalog, schema = ctx["CATALOG"], ctx["SCHEMA"]
    return ([("schema", f"{catalog}.{schema}", "USE SCHEMA")]
            + [("catalog", cat, "USE CATALOG") for cat in _read_catalogs(ctx)])


def _stop_on_unread_account_use(ctx):
    """REQ-458: after the grants ran, account users must hold USE CATALOG and USE SCHEMA on the Inspire and data catalogs and schemas;
    when Unity Catalog does not show it, the install stops with the exact GRANTs."""
    if not ctx.get("api_get") or ctx.get("NEW_APPS_CATALOG_ACCESS") == "off":
        return
    missing = _unheld_grants(ctx, NEW_APPS_ACCOUNT_USERS, _account_users_use_checks(ctx))
    if missing:
        raise RuntimeError(f"New Apps cannot read Build results until account users hold: {'; '.join(missing)}. "
                           "A catalog owner can run them. Inspire stopped before it deploys the new App version, so the App keeps its last working version. "
                           "Then run this installer again.")


def _stop_on_unread_app_rights(ctx, sp):
    """REQ-456: a built App reads its result table through the App's service principal, so after the grants ran Unity Catalog must show that
    principal holding USE SCHEMA, CREATE TABLE, MODIFY and SELECT on the Inspire schema; otherwise the install stops with the exact GRANTs."""
    if not ctx.get("api_get") or ctx.get("NEW_APPS_CATALOG_ACCESS") == "off":
        return
    catalog, schema = ctx["CATALOG"], ctx["SCHEMA"]
    missing = _unheld_grants(ctx, sp, [("schema", f"{catalog}.{schema}", p) for p in ("USE SCHEMA", "CREATE TABLE", "MODIFY", "SELECT")])
    if missing:
        raise RuntimeError(f"A built App cannot read its result table until its service principal holds: {'; '.join(missing)}. "
                           "A catalog owner can run them. Inspire stopped before it deploys the new App version, so the App keeps its last working version. "
                           "Then run this installer again.")


APP_SOURCE_PRIVILEGES = ("USE CATALOG", "USE SCHEMA", "SELECT", "READ METADATA")


def _warn_unread_app_source_rights(ctx, sp):
    """REQ-1116: the Build wizard's source check needs the App principal to hold USE CATALOG, USE SCHEMA, SELECT and READ METADATA on every data
    catalog; SELECT and USE SCHEMA alone leave it on "The App cannot read its sources yet". The install prints the exact GRANT for each one Unity
    Catalog does not show (a read refusal never stops the install, REQ-132)."""
    if not ctx.get("api_get") or ctx.get("NEW_APPS_CATALOG_ACCESS") == "off":
        return []
    missing = _unheld_grants(ctx, sp, [("catalog", cat, p) for cat in _read_catalogs(ctx) for p in APP_SOURCE_PRIVILEGES])
    for sql in missing:
        print(f"  ⚠️ The App cannot read its sources until a catalog owner runs: {sql}")
    return missing

LAKEBASE_DELTA = "until then the Apps that Implement builds read Delta tables"
LAKEBASE_POLLS = 90
LAKEBASE_POLL_S = 10


LAKEBASE_QUOTA_STEP = ("the metastore already holds as many catalogs as Databricks allows, so it creates no more: a metastore admin "
                       "can drop the catalogs no one uses, or ask Databricks support to raise the limit, then you run this installer again")


def _lakebase_said(resp):
    body = None
    for read in (resp.json, lambda: json.loads(resp.text or "")):
        try:
            body = read()
        except Exception:
            body = None
        if isinstance(body, dict) and (body.get("message") or body.get("error_code")):
            break
    if isinstance(body, dict) and (body.get("message") or body.get("error_code")):
        code, message = str(body.get("error_code") or ""), " ".join(str(body.get("message") or "").split())
        return f"{resp.status_code} {code}: {message}" if code and message else f"{resp.status_code} {code or message}"
    return f"{resp.status_code} {' '.join(str(resp.text or '').split())}"


def _lakebase_quota(resp):
    return resp.status_code in (400, 429) and "QUOTA_EXCEEDED" in str(resp.text or "")


def _lakebase_wait(api, path, ready, sleep, polls=LAKEBASE_POLLS):
    for poll in range(polls):
        got = api("GET", path)
        if got.status_code == 200 and ready(got.json() or {}):
            return True, got
        if got.status_code not in (200, 404):
            return False, got
        if poll + 1 < polls:
            sleep(LAKEBASE_POLL_S)
    return False, got


def _lakebase_endpoint_host(endpoint):
    return str(((endpoint.get("status") or {}).get("hosts") or {}).get("host") or "")


def _lakebase_setup(ctx, sleep=None):
    sleep = sleep or time.sleep
    lakebase, api, me = ctx.get("LAKEBASE"), ctx["api"], ctx["USER_EMAIL"]
    if not lakebase:
        return False, ctx.get("LAKEBASE_NOTE") or f"Inspire knows no Lakebase project or catalog to set up: {LAKEBASE_DELTA}"
    project, catalog = lakebase["project"], lakebase["catalog"]
    minutes = LAKEBASE_POLLS * LAKEBASE_POLL_S // 60
    made_project = made_catalog = False
    got = api("GET", f"/api/2.0/postgres/projects/{project}")
    if got.status_code == 404:
        made = api("POST", f"/api/2.0/postgres/projects?project_id={urllib.parse.quote(project)}", {"spec": lakebase["project_spec"]})
        if made.status_code not in (200, 201):
            return False, (f"Databricks refused to create the Lakebase project {project} for you ({_lakebase_said(made)}). A workspace admin "
                           f"can run this installer again, which creates it; {LAKEBASE_DELTA}")
        made_project = True
    elif got.status_code != 200:
        return False, (f"Databricks refused to read the Lakebase project {project} for you ({_lakebase_said(got)}). Its owner can give you "
                       f"Can Manage on it, then run this installer again; {LAKEBASE_DELTA}")
    elif (got.json() or {}).get("delete_time"):
        return False, (f"The Lakebase project {project} was deleted and keeps its name until it is purged. Restore it in Lakebase, then run "
                       f"this installer again; {LAKEBASE_DELTA}")
    held = api("GET", f"/api/2.0/postgres/catalogs/{catalog}")
    if held.status_code == 404:
        ready, endpoint = _lakebase_wait(api, f"/api/2.0/postgres/{lakebase['endpoint']}", _lakebase_endpoint_host, sleep)
        if not ready:
            return False, (f"The database endpoint of the Lakebase project {project} was not ready after {minutes} minutes "
                           f"({_lakebase_said(endpoint)}). Run this installer again; {LAKEBASE_DELTA}")
        made = api("POST", f"/api/2.0/postgres/catalogs?catalog_id={urllib.parse.quote(catalog)}",
                   {"spec": {"branch": lakebase["branch"], "postgres_database": lakebase["database"]}})
        if made.status_code == 403 or "PERMISSION_DENIED" in made.text:
            return False, (f"Databricks refused to create the catalog `{catalog}` on the Lakebase project {project} for you "
                           f"({_lakebase_said(made)}): creating a catalog needs CREATE CATALOG on the metastore. A metastore admin can run "
                           f"GRANT CREATE CATALOG ON METASTORE TO `{me}`, then you run this installer again; {LAKEBASE_DELTA}")
        if _lakebase_quota(made):
            return False, (f"Databricks did not create the catalog `{catalog}` ({_lakebase_said(made)}): {LAKEBASE_QUOTA_STEP}; "
                           f"{LAKEBASE_DELTA}")
        if made.status_code not in (200, 201):
            return False, f"Databricks did not create the catalog `{catalog}` ({_lakebase_said(made)}). Run this installer again; {LAKEBASE_DELTA}"
        ready, held = _lakebase_wait(api, f"/api/2.0/postgres/catalogs/{catalog}", lambda found: True, sleep)
        if not ready:
            return False, (f"The catalog `{catalog}` was not ready after {minutes} minutes ({_lakebase_said(held)}). Run this installer "
                           f"again; {LAKEBASE_DELTA}")
        made_catalog = True
    elif held.status_code != 200:
        return False, (f"Databricks refused to read the catalog `{catalog}` for you ({_lakebase_said(held)}). Its owner can run "
                       f"GRANT USE CATALOG ON CATALOG `{catalog}` TO `{me}`, then you run this installer again; {LAKEBASE_DELTA}")
    found = held.json() or {}
    bound = dict(found.get("spec") or {}, **{k: v for k, v in (found.get("status") or {}).items() if v})
    if bound.get("branch") != lakebase["branch"] or bound.get("postgres_database") != lakebase["database"]:
        return False, (f"The catalog `{catalog}` holds another Lakebase database ({bound.get('branch')}, {bound.get('postgres_database')}), "
                       f"not {lakebase['database']} of the project {project}. Its owner can drop it, then run this installer again; "
                       f"{LAKEBASE_DELTA}")
    did = [what for what, done in ((f"created the Lakebase project {project}", made_project),
                                   (f"created the catalog `{catalog}` on it", made_catalog)) if done]
    return True, (f"Lakebase for the Apps Implement builds: {' and '.join(did) if did else f'project {project} and catalog `{catalog}` are there'} ✅")


def _lakebase_project_access(api, sp, project):
    resp = api(
        "PATCH",
        f"/api/2.0/permissions/database-projects/{project}",
        {"access_control_list": [{"service_principal_name": sp, "permission_level": "CAN_MANAGE"}]},
    )
    if resp.status_code == 200:
        return True, f"CAN_MANAGE on Lakebase project {project}, so the Apps Implement builds can read Lakebase: ✅"
    return False, (
        f"{sp} cannot use the Lakebase project {project}, because Databricks refused to give it Can Manage on that project "
        f"({_api_message(resp)}). A workspace admin can give {sp} Can Manage on that project, or run this installer again; {LAKEBASE_DELTA}"
    )


def _app_folder_access(api, folder, sp, level="CAN_MANAGE"):
    found = api("GET", f"/api/2.0/workspace/get-status?path={folder}")
    object_id = found.json().get("object_id") if found.status_code == 200 else None
    if not object_id:
        return (f"⚠️ Could not find {folder} ({_api_message(found)}), so {sp} may not be able to save MVPs there. "
                f"A workspace admin can give {sp} Can Manage on that folder")
    resp = api(
        "PATCH",
        f"/api/2.0/permissions/directories/{object_id}",
        {"access_control_list": [{"service_principal_name": sp, "permission_level": level}]},
    )
    if level == "CAN_READ":
        if resp.status_code == 200:
            return f"CAN_READ on {folder}, so runs open the App's notebooks: ✅"
        return (f"⚠️ {sp} cannot read the notebooks in {folder} yet ({_api_message(resp)}). "
                f"A workspace admin can give {sp} Can Read on that folder")
    if resp.status_code == 200:
        return f"CAN_MANAGE on {folder}, so Implement can save every MVP there: ✅"
    return (f"⚠️ {sp} cannot save MVPs in {folder} yet ({_api_message(resp)}). "
            f"A workspace admin can give {sp} Can Manage on that folder")


SHARED_OUTPUT_GENERATION_PATH = "./../demos/"  # the App's default Generation Path, resolved from the notebook folder


def _shared_output_folder(notebook_path):
    return posixpath.normpath(posixpath.join(posixpath.dirname(notebook_path), SHARED_OUTPUT_GENERATION_PATH))


def _own_output_access(api, notebook_path):
    """Schema mode: the demo output folder is created under the person's own folder, as the person. The App's principal gets no grant."""
    folder = _shared_output_folder(notebook_path)
    made = api("POST", "/api/2.0/workspace/mkdirs", {"path": folder})
    if made.status_code != 200:
        return False, (f"{folder} could not be created as you ({made.status_code} {_api_message(made)}), so a run has no output folder. "
                       "Create that folder in your workspace home, then run this installer again")
    return True, f"{folder} is your output folder, created under your own folder, so runs write there as you: ✅"


def _shared_output_access(api, notebook_path, sp):
    folder = _shared_output_folder(notebook_path)
    made = api("POST", "/api/2.0/workspace/mkdirs", {"path": folder})
    if made.status_code != 200:
        return False, (f"{folder} could not be created ({_api_message(made)}), so a run has no folder the App can always write. "
                       f"A workspace admin can create it and give {sp} Can Manage on it")
    found = api("GET", f"/api/2.0/workspace/get-status?path={folder}")
    object_id = found.json().get("object_id") if found.status_code == 200 else None
    if not object_id:
        return False, (f"Could not find {folder} ({_api_message(found)}), so a run has no folder the App can always write. "
                       f"A workspace admin can give {sp} Can Manage on it")
    resp = api(
        "PATCH",
        f"/api/2.0/permissions/directories/{object_id}",
        {"access_control_list": [{"service_principal_name": sp, "permission_level": "CAN_MANAGE"}]},
    )
    if resp.status_code == 200:
        return True, f"CAN_MANAGE on {folder} for {sp}, the folder a run falls back to when a person's own folder cannot take the App: ✅"
    return False, (f"{sp} cannot write {folder} ({_api_message(resp)}), so a run has no folder the App can always write. "
                   f"A workspace admin can give {sp} Can Manage on it")


OWN_OUTPUT_FOLDER_NAME = "inspire_output"  # the backend's default output folder under a person's home (FALLBACK_FOLDER in ucReads.js)


def _own_inspire_output_access(api, person, sp):
    """REQ-1476: Strategy Docs saves with the App's own principal into the person's inspire_output, so a fresh install creates that folder
    for the installing person and gives the principal CAN_MANAGE on it (the same grant helper as every other folder), instead of a 404 on save."""
    if not person or "/" in person or person in (".", ".."):
        return f"⚠️ No person to create {OWN_OUTPUT_FOLDER_NAME} for, so Strategy Docs may not save until {sp} has Can Manage on that folder"
    folder = f"/Users/{person}/{OWN_OUTPUT_FOLDER_NAME}"
    made = api("POST", "/api/2.0/workspace/mkdirs", {"path": folder})
    if made.status_code != 200:
        return (f"⚠️ {folder} could not be created ({_api_message(made)}), so Strategy Docs may not save there. "
                f"A workspace admin can create it and give {sp} Can Manage on it")
    return _app_folder_access(api, folder, sp)


MVP_FOLDER_NAME = "mvp"  # the folder every Implement build writes to; the agent's IMPLEMENT_ROOT_DIR is the same name (C67-MVP-BUILD-FAIL)


def _mvp_folder_access(api, notebook_path, sp):
    """Schema mode: Implement creates nested folders for every MVP, which needs CAN_MANAGE on the folder it writes to. The notebook folder keeps its
    read-only grant in schema mode (C66-INST-SCHEMA-NOREAD), so the App's principal gets CAN_MANAGE only on its own `mvp` folder under it."""
    folder = posixpath.join(posixpath.dirname(notebook_path), MVP_FOLDER_NAME)
    made = api("POST", "/api/2.0/workspace/mkdirs", {"path": folder})
    if made.status_code != 200:
        return (f"⚠️ {folder} could not be created ({_api_message(made)}), so Implement has no folder to build MVPs in. "
                f"A workspace admin can create it and give {sp} Can Manage on it")
    return _app_folder_access(api, folder, sp)


def _shown(names, limit=SCAN_SHOWN):
    names = list(names)
    head = ", ".join(f"`{n}`" for n in names[:limit])
    return head + (f" and {len(names) - limit} more" if len(names) > limit else "")


GRANTS_FAILED = {}


NOT_APPLICABLE = re.compile(r"Privilege ([A-Z_ ]+?) is not applicable to this entity")


def _grant_error(w, warehouse_id, sql):
    """Runs one GRANT or REVOKE. A privilege the securable's type does not take (C65-INSTALL-GRANT: READ VOLUME on a catalog that holds no volumes)
    is dropped from the statement and the rest is sent again, so only privileges that apply are sent."""
    asked = sql
    while True:
        try:
            _run_statement(w, warehouse_id, sql)
            return ""
        except Exception as exc:
            words = _error_words(exc, None)
            skipped = NOT_APPLICABLE.search(words)
            head, sep, tail = sql.partition(" ON ")
            names = [n.strip() for n in head.split(" ", 1)[1].split(",")]
            if skipped and skipped.group(1) in names and len(names) > 1:
                sql = head.split(" ", 1)[0] + " " + ", ".join(n for n in names if n != skipped.group(1)) + sep + tail
                continue
            GRANTS_FAILED[asked] = words
            return words


def _grants_failed_summary():
    """REQ-597 L2-2: the one list at the end of the install of every grant that was refused, who can give it, and the statement."""
    lines = ["Grants the installer could not give (each line: the grant, who can give it, the statement):"] if GRANTS_FAILED else []
    shown = list(GRANTS_FAILED.items())[: None if os.environ.get("INSPIRE_DEBUG") else SCAN_SHOWN]
    if len(shown) < len(GRANTS_FAILED):
        lines.insert(0, f"  {len(GRANTS_FAILED)} refused in all; the first {len(shown)} are shown (set INSPIRE_DEBUG=1 for every one)")
    for sql, error in shown:
        kind = re.search(r" ON (CATALOG|SCHEMA|TABLE|VOLUME|METASTORE|[A-Z ]+?) ", sql)
        lines += [f"  {sql}", f"    {error}; an owner of the {kind.group(1).lower() if kind else 'object'} (or someone with MANAGE on it) can run it"]
    GRANTS_FAILED.clear()
    return lines


def _scan_grant(sp, cat):
    return f"GRANT {', '.join(SCAN_GRANTS)} ON CATALOG `{cat}` TO `{sp}`"


def _write_grant(sp, cat):
    """C73-INSTALL-SPGRANT: the App creates its own result schemas in the install catalog, so where that catalog is also a data catalog
    (schema mode) the read grant is followed by CREATE SCHEMA there. Read-only data catalogs never get it."""
    return f"GRANT CREATE SCHEMA ON CATALOG `{cat}` TO `{sp}`"


def _scan_revoke(sp, cat):
    return f"REVOKE {', '.join(SCAN_GRANTS)} ON CATALOG `{cat}` FROM `{sp}`"


def _revoke_dropped_catalogs(ctx, sp, targets):
    """REQ-420: a catalog an earlier install granted and this one no longer picks loses exactly the grants Inspire made on it.

    The record is the earlier install's own list (INSPIRE_GRANTED_CATALOGS). The REVOKE names only SCAN_GRANTS for the App's
    principal, so any other grant on the catalog (another privilege, another principal) stays. It runs only after the person confirms in W_REVOKE. A refused revoke is printed, never fatal.
    """
    dropped = [cat for cat in ctx.get("PREVIOUS_GRANTED_CATALOGS") or [] if cat not in targets and (ctx.get("SCHEMA_MODE") or cat != ctx["CATALOG"])]
    if not dropped:
        return []
    if _get_widget_value(W_REVOKE) != REVOKE_YES:
        try:
            dbutils.widgets.dropdown(W_REVOKE, REVOKE_NO, [REVOKE_NO, REVOKE_YES], W_REVOKE_LABEL)  # only a re-run that drops catalogs shows it
        except Exception:
            pass
        print(f"Inspire's App keeps the read access this installer gave it on: {_plain_list(dropped)}. To revoke it, set {W_REVOKE} to "
              f"\"{REVOKE_YES}\" and run this installer again.")
        return []
    revokes = [_scan_revoke(sp, cat) for cat in dropped]
    print(f"Inspire's App loses the read access this installer gave it on: {_plain_list(dropped)}")
    failed = _run_scan_grants(ctx["w"], ctx["WAREHOUSE_ID"], revokes)
    ctx["READ_REVOKED"] = [cat for cat in dropped if _scan_revoke(sp, cat) not in failed]
    if failed:
        refused = [cat for cat in dropped if _scan_revoke(sp, cat) in failed]
        print(f"  ⚠️ Could not revoke on {len(refused)} catalogs ({_plain_list(refused)}): {next(iter(failed.values()))}")
        print("Permission Required: ask your admin to run these, so the App stops reading the catalogs you dropped:")
        for sql in list(failed)[:SCAN_SHOWN]:
            print(sql)
    return failed


def _run_scan_grants(w, warehouse_id, grants):
    failed, done = {}, 0
    step = max(1, -(-len(grants) // SCAN_PROGRESS_STEPS))
    with ThreadPoolExecutor(max_workers=SCAN_GRANT_WORKERS) as pool:
        running = {pool.submit(_grant_error, w, warehouse_id, sql): sql for sql in grants}
        for future in as_completed(running):
            done += 1
            error = future.result()
            if error:
                failed[running[future]] = error
            if len(grants) >= SCAN_PROGRESS_FROM and (done % step == 0 or done == len(grants)):
                print(f"  Catalog grants: {done:,} of {len(grants):,}")
    return {sql: failed[sql] for sql in grants if sql in failed}


def _plain_list(names, limit=SCAN_SHOWN):
    names = list(names)
    return ", ".join(names[:limit]) + (f" and {len(names) - limit} more" if len(names) > limit else "")


def _leave_out_unmanaged_catalogs(ctx, sp):
    """FX-47, FX-61 (REQ-456, REQ-458), All pick only: a catalog the person can neither own nor MANAGE, or whose rights cannot be read, cannot be
    granted to the App, so it is left out of the App's data catalogs (the App never offers what it cannot read) and listed once with the
    GRANT its owner runs. The person never picked it, so the install goes on. An explicit pick keeps the stop on a refused grant."""
    if not ctx.get("DATA_ALL_PICKED"):
        return []
    left = []
    for cat in ctx.get("DATA_CATALOGS") or []:
        if cat == ctx["CATALOG"] and not ctx.get("SCHEMA_MODE"):
            continue
        try:
            full, held = _catalog_privileges(ctx, cat)
        except Exception:
            left.append(cat)
            continue
        if not _can_grant(_person_privileges(full, held)):
            left.append(cat)
    if left:
        ctx["DATA_CATALOGS"] = [cat for cat in ctx["DATA_CATALOGS"] if cat not in left]
        ctx["DATA_ALL_PICKED"] = False  # the App reads the listed catalogs, not every catalog
        ctx["DATA_LEFT_OUT"] = left
        print(f"Left out of the App's data catalogs, because you cannot grant on {_plural(len(left), 'catalog')}: {_plain_list(left)}. "
              "A catalog owner adds each with:")
        for cat in left:
            print(_scan_grant(sp, cat))
    return left


WRITE_PRIVILEGES = ("MODIFY", "MANAGE", "ALL PRIVILEGES")


def _write_privilege_sql(catalog, sp):
    """REQ-1468: every direct write privilege the App holds on one catalog, at catalog, schema and table level, as one read of its information_schema."""
    who, names = str(sp).replace("'", "''"), ", ".join(f"'{p}'" for p in WRITE_PRIVILEGES)
    base = f"`{catalog}`.information_schema"
    return (f"SELECT 'CATALOG' AS kind, '' AS schema_name, '' AS table_name, privilege_type FROM {base}.catalog_privileges "
            f"WHERE grantee = '{who}' AND privilege_type IN ({names}) "
            f"UNION ALL SELECT 'SCHEMA', schema_name, '', privilege_type FROM {base}.schema_privileges "
            f"WHERE grantee = '{who}' AND privilege_type IN ({names}) "
            f"UNION ALL SELECT 'TABLE', table_schema, table_name, privilege_type FROM {base}.table_privileges "
            f"WHERE grantee = '{who}' AND privilege_type IN ({names})")


def _stale_write_revokes(ctx, sp, catalog):
    """The REVOKE statements for the write privileges the App still holds on a source catalog. The install schema of the install catalog is the
    App's own (schema mode) and is left alone."""
    rows = _statement_rows(ctx["w"], ctx["WAREHOUSE_ID"], _write_privilege_sql(catalog, sp))
    own = catalog == ctx["CATALOG"] and str(ctx.get("SCHEMA") or "").lower()
    held = {}
    for row in rows:
        kind, schema, table = row["kind"], row.get("schema_name") or "", row.get("table_name") or ""
        if own and kind != "CATALOG" and schema.lower() == own:
            continue
        name = ".".join(f"`{part}`" for part in (catalog, schema, table) if part)
        held.setdefault((kind, name), []).append(str(row["privilege_type"]).replace("_", " "))
    return [f"REVOKE {', '.join(sorted(set(privileges)))} ON {kind} {name} FROM `{sp}`" for (kind, name), privileges in held.items()]


def _revoke_stale_writes(ctx, sp, targets):
    """REQ-1468: the App only ever reads source data. An App an older build installed kept the MANAGE, MODIFY or ALL PRIVILEGES that build gave it on
    the data catalogs (SEC-01 stopped granting them but never took them back), and /api/run/check refuses a run while any is held. Every install
    revokes them on the picked catalogs; a refusal is printed for the catalog owner and never stops the install."""
    revokes, unread = [], []

    def check(catalog):
        try:
            return _stale_write_revokes(ctx, sp, catalog), None
        except Exception as exc:
            return [], (catalog, _error_words(exc, 120))

    with ThreadPoolExecutor(max_workers=SCAN_GRANT_WORKERS) as pool:
        for found, error in pool.map(check, list(targets)):
            revokes += found
            if error:
                unread.append(error)
    if unread:
        print(f"  ⚠️ Could not check whether the App holds a write privilege on {_plural(len(unread), 'catalog', 'catalogs')} "
              f"({_plain_list(c for c, _ in unread)}): {unread[0][1]}")
    if not revokes:
        return []
    print(f"Inspire's App only reads your data, so the installer takes back the write privileges an earlier install gave it: {len(revokes):,} REVOKE")
    failed = _run_scan_grants(ctx["w"], ctx["WAREHOUSE_ID"], revokes)
    if failed:
        print(f"  ⚠️ Could not revoke {len(failed):,} of {len(revokes):,}: {next(iter(failed.values()))}")
        print("Permission Required: ask your admin to run these, so the App holds no write privilege on your data:")
        for sql in list(failed)[:SCAN_SHOWN]:
            print(sql)
    ctx["WRITE_REVOKED"] = [sql for sql in revokes if sql not in failed]
    ctx["WRITE_REVOKE_REFUSED"] = list(failed)
    return list(failed)


def _grant_data_catalogs(ctx, sp):
    """The third setting (REQ-132): the consent line, one read GRANT per picked catalog, and a Permission Required block for refusals.

    A refused grant is printed copy-friendly, then stops the install before the deploy (FX-47, REQ-456, REQ-458): the App never ships
    without the read access the person asked for. Catalogs the person cannot grant on were already left out by the All pick.
    """
    w, warehouse_id, catalog = ctx["w"], ctx["WAREHOUSE_ID"], ctx["CATALOG"]
    targets = _read_catalogs(ctx)
    if targets:
        print(f"Inspire's App will get read access ({CONSENT_PRIVILEGES}) on: {_plain_list(targets)}")
    else:
        print(f"Inspire's App gets read access on no catalog besides `{catalog}`. To let it read your data, pick the catalogs in {W_DATA} "
              "and run this installer again.")
    grants = [_scan_grant(sp, cat) for cat in targets] + [_write_grant(sp, cat) for cat in targets if cat == catalog]
    failed = _run_scan_grants(w, warehouse_id, grants)
    if grants:
        print(f"  Catalog grants: {len(grants) - len(failed):,} of {len(grants):,} ran {'✅' if not failed else '⚠️'}")
    ctx["READ_GRANTED"] = [cat for cat in targets if _scan_grant(sp, cat) not in failed]  # a refused CREATE SCHEMA stays in READ_REFUSED below
    ctx["READ_REFUSED"] = [sql for sql in grants if sql in failed]
    _revoke_dropped_catalogs(ctx, sp, targets)
    _revoke_stale_writes(ctx, sp, targets)
    if failed:
        print(f"  Refused on {_plural(len(failed), 'catalog', 'catalogs')}, first reason: {next(iter(failed.values()))}")
        print("Permission Required: ask your admin to grant this permission:")
        for sql in ctx["READ_REFUSED"]:
            print(sql)
        raise RuntimeError(f"Inspire's App cannot read {_plural(len(failed), 'data catalog')} you picked (first reason: {str(next(iter(failed.values())))}). "
                           f"A catalog owner runs {'; '.join(ctx['READ_REFUSED'])}, "
                           "or you pick other catalogs in the data-catalog setting. "
                           "go/inspire stopped before it deploys the new App version, so the App keeps its last working version. "
                           "Then run this installer again.")
    return failed


VALUE_LEDGER_TABLE = "__inspire_value_ledger"
VALUE_LEDGER_COLUMNS = (("session_id", "STRING"), ("result_table", "STRING"), ("use_case_id", "STRING"), ("run_id", "STRING"),
                        ("record_key", "STRING"), ("kind", "STRING"), ("currency", "STRING"), ("unit", "STRING"), ("at_stake", "DOUBLE"),
                        ("saved", "DOUBLE"), ("recorded_at", "TIMESTAMP"), ("recorded_by", "STRING"))


def _value_ledger(catalog, schema):
    return f"`{catalog}`.`{schema}`.`{VALUE_LEDGER_TABLE}`"


def _value_ledger_grants(sp, catalog, schema):
    table = _value_ledger(catalog, schema)
    return [f"GRANT {privilege} ON TABLE {table} TO `{sp}`" for privilege in ("SELECT", "MODIFY")]


def _ensure_value_ledger(w, warehouse_id, catalog, schema):
    table = _value_ledger(catalog, schema)
    columns = ", ".join(f"`{name}` {kind}" for name, kind in VALUE_LEDGER_COLUMNS)
    sql = f"CREATE TABLE IF NOT EXISTS {table} ({columns})"
    error = _grant_error(w, warehouse_id, sql)
    if error:
        raise RuntimeError(f"The installer could not create the value ledger {table}: {error}. "
                           "Run this installer again once the schema is writable for you.")


def _lakebase_grant(sp, lakebase_catalog):
    return f"GRANT ALL PRIVILEGES ON CATALOG `{lakebase_catalog}` TO `{sp}`"


def _grant_plan(sp, catalog, schema, visible, lakebase_catalog=""):
    plan = [f"GRANT {p} ON CATALOG `{catalog}` TO `{sp}`" for p in ("USE CATALOG", "BROWSE", "CREATE SCHEMA")]
    plan += [f"GRANT {p} ON SCHEMA `{catalog}`.`{schema}` TO `{sp}`"
             for p in ("USE SCHEMA", "CREATE TABLE", "SELECT", "MODIFY", "CREATE MODEL", "CREATE VOLUME", "READ VOLUME", "WRITE VOLUME", "MANAGE")]
    if lakebase_catalog and lakebase_catalog in visible and lakebase_catalog != catalog:
        plan.append(_lakebase_grant(sp, lakebase_catalog))
    return plan + _value_ledger_grants(sp, catalog, schema)


def _missing_privileges(w, sp, grants):
    """Read back what the SP effectively holds (REQ-822) and list each privilege of the plan it lacks, as 'PRIVILEGE on securable'."""
    missing = []
    for sql in grants:
        privileges, rest = sql[len("GRANT "):].split(" ON ", 1)
        kind, name = rest.rsplit(" TO ", 1)[0].split(" ", 1)
        full_name = name.replace("`", "")
        try:
            # raw JSON: an old SDK's Privilege enum lacks BROWSE and would drop it; all returned assignments count (as before)
            effective = w.api_client.do("GET", f"/api/2.1/unity-catalog/effective-permissions/{kind.lower()}/{urllib.parse.quote(full_name, safe='.')}", query={"principal": sp})
            held = {str(p["privilege"]).replace(" ", "_") for a in (effective.get("privilege_assignments") or []) for p in (a.get("privileges") or [])}
        except Exception as exc:
            missing += [f"{p} on {kind.lower()} {full_name} (could not be read: {_error_words(exc)})" for p in privileges.split(", ")]
            continue
        missing += [f"{p} on {kind.lower()} {full_name}" for p in privileges.split(", ") if p.replace(" ", "_") not in held and "ALL_PRIVILEGES" not in held]
    return missing


READ_PRIVILEGES = ("USE_CATALOG", "BROWSE", "USE_SCHEMA", "SELECT", "READ_VOLUME")


def _blocking_read_grants(failed):
    """The failed grants of the install's own plan that a new App needs to read its data (REQ-039).

    The data catalogs are not in this list: a catalog the person cannot grant on is printed as a Permission Required statement (REQ-132).
    """
    blocking = {}
    for sql, error in failed.items():
        privileges = sql[len("GRANT "):sql.index(" ON ")].replace(" ", "_").split(", ")
        if any(privilege in READ_PRIVILEGES for privilege in privileges):
            blocking[sql] = error
    return blocking


def _own_folder_read_access(ctx, api, sp):
    """Schema mode keeps every folder under the person's own home, never /Shared: the App's principal gets CAN_READ on the notebook folder
    and on the assets folder, so a run opens its notebook and reads its assets (C66-INST-SCHEMA-NOREAD)."""
    own = lambda folder: str(folder or "").startswith(("/Users/", "/Workspace/Users/"))
    lines = []
    if own(ctx.get("APP_FOLDER")):
        lines.append(_app_folder_access(api, ctx["APP_FOLDER"], sp, "CAN_READ"))
    if own(ctx.get("ASSETS_PARENT")):
        lines.append(_assets_folder_access(api, ctx.get("ASSETS_PATH"), sp, ctx["ASSETS_PARENT"]))
    return lines


def _schema_mode_access(ctx):
    """Schema mode (REQ-113, REQ-418): the App's service principal reads and writes everything, for every person (D-SL-10B). The person owns
    the schema, so the schema-level grants run with their own sign-in. The catalog-level grants are the catalog owner's to give: they are asked
    once, for the principal, and the install does not stop for them."""
    warehouse_id, catalog, schema, api, w = ctx["WAREHOUSE_ID"], ctx["CATALOG"], ctx["SCHEMA"], ctx["api"], ctx["w"]
    sp = ctx.get("NEW_SP_APP_ID") or ""
    if warehouse_id:
        _ensure_value_ledger(w, warehouse_id, catalog, schema)
    schema_sql = [sql for sql in _grant_plan(sp, catalog, schema, set()) if " ON SCHEMA " in sql] if sp else []
    catalog_sql = [f"GRANT {p} ON CATALOG `{catalog}` TO `{sp}`" for p in ("USE CATALOG", "BROWSE", "CREATE SCHEMA")] if sp else []
    failed = {sql: error for sql in schema_sql + catalog_sql if (error := _grant_error(w, warehouse_id, sql))}
    print(f"  The App's service principal reads `{catalog}`.`{schema}` with its own access. "
          f"Grants: {len(schema_sql) + len(catalog_sql) - len(failed)} of {len(schema_sql) + len(catalog_sql)} ran {'✅' if not failed else '⚠️'}")
    for sql, error in failed.items():
        print(f"  ⚠️ {sql}: {error}")
    ctx["SCHEMA_MODE_CATALOG_ASK"] = [sql for sql in catalog_sql if sql in failed]
    if sp:
        # REQ-456, REQ-458: the same new-App access as every install (overrides REQ-113's no-stop contract for these grants)
        print(f"  {_catalog_access_for_new_apps(ctx, sp)}")
        _leave_out_unmanaged_catalogs(ctx, sp)
        account_failed = _grant_account_users(ctx)
        _grant_data_catalogs(ctx, sp)  # C69-INST-SCHEMA-SAMECAT: schema mode never gave the App read access on the picked data catalogs
        # C66-INST-SCHEMA-NOREAD: this early return skipped the two folder grants, so a run could not open the notebook or the assets
        for line in _own_folder_read_access(ctx, api, sp):
            print(f"  {line}")
    ctx["LAKEBASE_NOTE"] = "an install into a chosen schema does not grant Lakebase to the App's principal, so Lakebase is not wired for Apps that Implement builds"
    ctx["LAKEBASE_SUMMARY"] = f"⚠️ {ctx['LAKEBASE_NOTE']}"
    shared_ok, shared_said = _own_output_access(api, ctx["NOTEBOOK_PATH"])
    print(f"  {'' if shared_ok else '⚠️ '}{shared_said}")
    if not shared_ok:
        raise RuntimeError(f"{shared_said}. Inspire stopped before it deploys the new App version, so the App keeps its last working version. "
                           "Then run this installer again.")
    if sp:
        _new_apps_access_check(ctx, sp)
        _stop_on_refused_account_grants(account_failed, ctx)
        _stop_on_unread_account_use(ctx)
        _stop_on_unread_app_rights(ctx, sp)
        _warn_unread_app_source_rights(ctx, sp)


# REQ-405: the App's service principal runs Discover, so it must be able to query the chat model the agent would pick. The installer
# runs the agent's own family matching (LLM_FAMILY_SPECS and the family functions in the bundled notebook), so the two never disagree.
MODEL_ACCESS_CONSTANTS = ("LLM_FAMILY_SPECS", "_AI_QUERY_TEXT_TASKS")
MODEL_ACCESS_FUNCTIONS = ("_llm_endpoint_version", "_served_model_names", "_endpoint_family_name", "_endpoint_ai_query_exclusion",
                          "_family_endpoints")


def agent_model_matching(notebook_text):
    import ast
    import json as _json
    import re as _re
    try:
        cells = _json.loads(notebook_text).get("cells") or []
        source = cells[1].get("source") if len(cells) > 1 else ""
    except ValueError:
        source = notebook_text  # inspire_lib.py is plain Python text, not a notebook
    source = "".join(source) if isinstance(source, list) else str(source or "")
    wanted = set(MODEL_ACCESS_CONSTANTS) | set(MODEL_ACCESS_FUNCTIONS)
    body = [node for node in ast.parse(source).body
            if (isinstance(node, ast.FunctionDef) and node.name in wanted)
            or (isinstance(node, ast.Assign) and len(node.targets) == 1 and isinstance(node.targets[0], ast.Name)
                and node.targets[0].id in wanted)]
    found = {getattr(node, "name", None) or node.targets[0].id for node in body}
    missing = sorted(wanted - found)
    if missing:
        raise ValueError(f"the bundled agent notebook defines no {', '.join(missing)}")
    namespace = {"re": _re}
    exec(compile(ast.Module(body=body, type_ignores=[]), "<bundled agent notebook>", "exec"), namespace)
    return namespace


def model_endpoints_to_grant(endpoints, matching):
    """Every chat endpoint the agent's roster can pick: all members of each family, newest first, in the agent's family order.
    The roster's fallbacks and the vision verdict pick from the same families, so a newer-only grant leaves them refused."""
    seen, picks = set(), []
    for spec in matching["LLM_FAMILY_SPECS"]:
        members = matching["_family_endpoints"](endpoints, spec[0], spec[1], seen)
        seen.update(name for name, _version in members)
        picks.extend(name for name, _version in members)
    return list(dict.fromkeys(picks))


def grant_model_access(api, w, sp, notebook_text, gateway_get=None):
    """CAN_QUERY for the App's service principal on the chat model endpoints the agent would pick. Returns the lines the install prints."""
    try:
        matching = agent_model_matching(notebook_text)
    except Exception as exc:
        return [f"⚠️ not granted: the bundled agent notebook does not say which models Inspire uses ({_error_words(exc)}); the App needs CAN_QUERY on a chat model"]
    try:
        endpoints = list(w.serving_endpoints.list())
    except Exception as exc:
        return [f"⚠️ not granted: the installer could not list the serving endpoints ({_error_words(exc)}); the App needs CAN_QUERY on a chat model"]
    by_name = {ep.name: ep for ep in endpoints if getattr(ep, "name", None)}
    picks = model_endpoints_to_grant(endpoints, matching)
    if not picks and gateway_get:
        lines = _grant_gateway_models(api, gateway_get, sp)
        if lines:
            return lines
    if not picks:
        return ["⚠️ not granted: no chat model endpoint is listed for the installer, so the App gets no model access from this install; "
                "a workspace admin grants CAN_QUERY on a chat model to the App's service principal, or the App shows Permission Required"]
    lines = []
    for name in picks:
        endpoint_id = getattr(by_name.get(name), "id", None)
        if endpoint_id:
            resp = api("PATCH", f"/api/2.0/permissions/serving-endpoints/{endpoint_id}",
                       {"access_control_list": [{"service_principal_name": sp, "permission_level": "CAN_QUERY"}]})
            lines.append(f"  {name}: CAN_QUERY for the App's service principal ✅" if resp.status_code == 200
                         else f"  ⚠️ {name}: CAN_QUERY not granted ({resp.status_code} {_api_message(resp)}); the App shows Permission Required until an admin grants it")
        else:
            lines.append(_grant_system_model(api, sp, name))
    if any("admin action" in line or "Permission Required" in line for line in lines):
        lines.append("⚠️ admin action: the model grants above need a metastore admin; the App shows Permission Required until they are run")
    return [f"Model access for the App ({_plural(len(picks), 'endpoint')}):"] + lines


def system_model_service(endpoint_name):
    """The Unity Catalog model service behind a pay-per-token foundation endpoint: databricks-<model> is served by system.ai.<model>.
    Such endpoints have no id, so there is no serving-endpoint ACL to write; their query access is EXECUTE on the model service."""
    prefix = "databricks-"
    if not endpoint_name.startswith(prefix) or len(endpoint_name) == len(prefix):
        return ""
    return f"system.ai.{endpoint_name[len(prefix):]}"


# REQ-422: a model service is queried by EXECUTE on it, plus USE CATALOG on system and USE SCHEMA on system.ai
# (Unity Gateway migration docs, AWS). Each usage grant is sent with the EXECUTE grant.
UNITY_USAGE_GRANTS = (
    ("catalog", "system", "USE_CATALOG", "GRANT USE CATALOG ON CATALOG system TO"),
    ("schema", "system.ai", "USE_SCHEMA", "GRANT USE SCHEMA ON SCHEMA system.ai TO"),
)


def _grant_usage_on_system_ai(api, sp, name):
    """The USE grants after EXECUTE: granted when this identity can, otherwise the exact GRANT SQL is the admin's Permission Required step."""
    refused = []
    for securable, full_name, privilege, sql in UNITY_USAGE_GRANTS:
        resp = api("PATCH", f"/api/2.1/unity-catalog/permissions/{securable}/{full_name}", {"changes": [{"principal": sp, "add": [privilege]}]})
        if resp.status_code != 200:
            refused.append(f"{sql} `{sp}`;")
    if refused:
        return (f" (the usage grants were not all granted; Permission Required: a metastore admin runs {' '.join(refused)} "
                "Account users hold EXECUTE on system.ai models by default, so check the App first)")
    return ", USE CATALOG on system and USE SCHEMA on system.ai ✅"


GATEWAY_MODEL_LISTS = (("/ai-gateway/anthropic/v1/models", "data", "id"), ("/ai-gateway/codex/v1/models", "models", "slug"))


def _gateway_system_models(gateway_get):
    """The system.ai models the Unity Gateway lists (the same two routes app/backend/lib/modelAccess.js reads); empty when none or unreadable."""
    found = []
    for path, key, field in GATEWAY_MODEL_LISTS:
        try:
            resp = gateway_get("GET", path)
            items = (resp.json() or {}).get(key) or [] if resp.status_code == 200 else []
        except Exception:
            continue
        found.extend(item[field] for item in items if isinstance(item, dict) and str(item.get(field) or "").startswith("system.ai."))
    return list(dict.fromkeys(found))


def _grant_gateway_models(api, gateway_get, sp):
    """No serving endpoint is listed but the gateway lists system.ai models: grant the App what the gateway needs (REQ-471)."""
    services = _gateway_system_models(gateway_get)
    if not services:
        return []
    lines = [_grant_system_model(api, sp, service, service) for service in services]
    return [f"Model access for the App ({_plural(len(services), 'gateway model')}):"] + lines


def _grant_system_model(api, sp, name, service=None):
    service = service or system_model_service(name)
    if not service:
        return (f"  ⚠️ {name}: not granted (the endpoint has no id and no system model service to grant on); "
                "a workspace admin grants CAN_QUERY on it, or the App shows Permission Required")
    resp = api("PATCH", f"/api/2.1/unity-catalog/permissions/model_service/{service}", {"changes": [{"principal": sp, "add": ["EXECUTE"]}]})
    if resp.status_code == 200:
        return f"  {name}: EXECUTE on {service} for the App's service principal ✅" + _grant_usage_on_system_ai(api, sp, name)
    command = f"databricks grants update model_service {service} --json '{{\"changes\": [{{\"principal\": \"{sp}\", \"add\": [\"EXECUTE\"]}}]}}'"
    if name == service:
        admin = " ".join([f"GRANT EXECUTE ON MODEL {service} TO `{sp}`;"] + [f"{sql} `{sp}`;" for *_x, sql in UNITY_USAGE_GRANTS])
        return (f"  ⚠️ {name}: EXECUTE on {service} not granted ({resp.status_code} {_api_message(resp)}); "
                f"Permission Required: a metastore admin runs {admin} Account users hold EXECUTE on system.ai models by default, so the App may be covered already.")
    return (f"  ⚠️ {name}: EXECUTE on {service} not granted ({resp.status_code} {_api_message(resp)}); "
            f"Permission Required: a metastore admin runs `{command}`. Account users already hold EXECUTE on system.ai models by default, "
            "so the App may be covered already.")


def _grant_app_warehouse(ctx):
    """C93-APPSP-WAREHOUSE: the App's own service principal holds CAN_MANAGE on the picked warehouse in every install mode, so Implement can
    attach it to the Apps it creates and its access check passes. Schema mode used to return before this grant."""
    sp, warehouse_id = ctx.get("NEW_SP_APP_ID"), ctx.get("WAREHOUSE_ID")
    if not (sp and warehouse_id):
        return
    resp = ctx["api"]("PATCH", f"/api/2.0/permissions/sql/warehouses/{warehouse_id}",
                      {"access_control_list": [{"service_principal_name": sp, "permission_level": "CAN_MANAGE"}]})
    print("  CAN_MANAGE on warehouse, so Implement can attach it to the Apps it creates: "
          f"{'✅' if resp.status_code == 200 else '⚠️ ' + _api_message(resp)}")


def step_grant_permissions(ctx):
    users = ctx["api"]("PATCH", f"/api/2.0/permissions/sql/warehouses/{ctx['WAREHOUSE_ID']}",
                       {"access_control_list": [{"group_name": "users", "permission_level": "CAN_USE"}]})
    print(f"  CAN_USE on the warehouse for the users group, so every person who opens the App can run its queries: "
          f"{'✅' if users.status_code == 200 else '⚠️ ' + _api_message(users)}")
    if users.status_code != 200:
        GRANTS_FAILED["Compute → SQL Warehouses → Permissions: give the users group Can use"] = _api_message(users)
    _grant_builder(ctx)
    _grant_app_warehouse(ctx)  # C93-APPSP-WAREHOUSE: every install mode, schema mode returns below
    if ctx.get("SCHEMA_MODE"):
        return _schema_mode_access(ctx)
    new_sp_app_id = ctx.get("NEW_SP_APP_ID")
    warehouse_id = ctx["WAREHOUSE_ID"]
    w = ctx["w"]
    catalog = ctx["CATALOG"]
    schema = ctx["SCHEMA"]
    api = ctx["api"]

    if new_sp_app_id and warehouse_id:
        sp = new_sp_app_id
        visible, owners = set(ctx["available_catalogs"]), {}
        try:
            for cat in w.catalogs.list():
                visible.add(cat.name)
                if getattr(cat, "owner", None):
                    owners[cat.name] = cat.owner
        except Exception:
            pass
        ctx["CATALOG_OWNERS"] = owners
        lakebase = ctx.get("LAKEBASE") or {}
        lakebase_ready, lakebase_said = _lakebase_setup(ctx)
        print(f"  {'' if lakebase_ready else '⚠️ '}{lakebase_said}")
        if lakebase_ready:
            visible.add(lakebase["catalog"])
        else:
            ctx["LAKEBASE_NOTE"] = lakebase_said
        _ensure_value_ledger(w, warehouse_id, catalog, schema)
        grants = _grant_plan(sp, catalog, schema, visible, lakebase.get("catalog", ""))
        lakebase_sql = _lakebase_grant(sp, lakebase["catalog"]) if lakebase else ""
        print(f"Grant plan for {sp}: {_plural(len(grants), 'statement')} on `{catalog}`.`{schema}`"
              f"{' and the Lakebase catalog' if lakebase_sql in grants else ''}")
        for sql in grants:
            print(f"  {sql}")

        failed = {}
        for sql in grants:
            error = _grant_error(w, warehouse_id, sql)
            if error:
                failed[sql] = error
                print(f"  ⚠️ {sql}: {error}")
        print(f"  Grants: {len(grants) - len(failed)} of {len(grants)} ran {'✅' if not failed else '⚠️'}")
        ledger_failed = [failed[sql] for sql in _value_ledger_grants(sp, catalog, schema) if sql in failed]
        if ledger_failed:
            raise RuntimeError(f"The installer could not let {sp} read and change the value ledger {_value_ledger(catalog, schema)}: "
                               f"{ledger_failed[0]}. A catalog owner can run the GRANT, then run this installer again.")
        if lakebase_ready and lakebase_sql in failed:
            ctx["LAKEBASE_NOTE"] = (f"{sp} cannot use the catalog `{lakebase['catalog']}`, because {lakebase_sql} failed "
                                    f"({str(failed[lakebase_sql])}). Its owner can run that grant, or run this installer again; {LAKEBASE_DELTA}")
            print(f"  ⚠️ {ctx['LAKEBASE_NOTE']}")

        print(f"  {_catalog_access_for_new_apps(ctx, sp)}")
        if lakebase:
            granted, granted_said = _lakebase_project_access(api, sp, lakebase["project"])
            print(f"  {'' if granted else '⚠️ '}{granted_said}")
            if not granted and not ctx.get("LAKEBASE_NOTE"):
                ctx["LAKEBASE_NOTE"] = granted_said
        ctx["LAKEBASE_SUMMARY"] = (f"⚠️ {ctx['LAKEBASE_NOTE']}" if ctx.get("LAKEBASE_NOTE") else
                                   f"Apps that Implement builds read Lakebase: project {lakebase['project']}, catalog `{lakebase['catalog']}` ✅")
        print(f"  {_app_folder_access(api, ctx['APP_FOLDER'], sp)}")
        print(f"  {_assets_folder_access(api, ctx.get('ASSETS_PATH'), sp, ctx['ASSETS_PARENT'])}")
        for line in grant_model_access(api, w, sp, ctx.get("AGENT_NOTEBOOK_TEXT") or "", gateway_get=api):
            print(line)
        shared_ok, shared_said = _shared_output_access(api, ctx["NOTEBOOK_PATH"], sp)
        print(f"  {'' if shared_ok else '⚠️ '}{shared_said}")
        print(f"  {_own_inspire_output_access(api, ctx.get('USER_EMAIL'), sp)}")
        _leave_out_unmanaged_catalogs(ctx, sp)
        account_failed = _grant_account_users(ctx)
        _grant_data_catalogs(ctx, sp)
        missing = _missing_privileges(w, sp, [sql for sql in grants if sql != lakebase_sql])
        if missing:
            raise RuntimeError(f"{sp} does not hold every privilege the install needs. Missing: {'; '.join(missing)}. "
                               "go/inspire stopped before it deploys the new App version, so the App keeps its last working version. "
                               "A catalog owner can run the missing grants, then run this installer again.")
        blocking = _blocking_read_grants(failed)
        if blocking:
            shown = "; ".join(f"{sql}: {str(error)}" for sql, error in blocking.items())
            raise RuntimeError(f"{sp} could not be given read access to {_plural(len(blocking), 'grant')}: {shown}. "
                               "go/inspire stopped before it deploys the new App version, so the App keeps its last working version. "
                               "A catalog owner can run the grant, then run this installer again.")
        if not shared_ok:
            raise RuntimeError(f"{shared_said}. Inspire stopped before it deploys the new App version, so the App keeps its last working version. "
                               "Then run this installer again.")
        _new_apps_access_check(ctx, sp)
        _stop_on_refused_account_grants(account_failed, ctx)
        _stop_on_unread_account_use(ctx)
        _stop_on_unread_app_rights(ctx, sp)
        _warn_unread_app_source_rights(ctx, sp)
    elif not new_sp_app_id:
        print("⚠️ Skipped: SP not found. Grant manually after checking /api/health.")
    elif not warehouse_id:
        print("⚠️ Skipped: no warehouse.")


def step_render_done(ctx):
    api_get = ctx["api_get"]
    app_name = ctx["APP_NAME"]
    inspire_db = ctx["INSPIRE_DB"]
    warehouse_name = ctx["WAREHOUSE_NAME"]
    new_sp_app_id = ctx.get("NEW_SP_APP_ID")
    version = ctx["RELEASE_VERSION"]

    app_url = _app_url(api_get(f"/api/2.0/apps/{app_name}")) or ctx.get("app_url", "")
    ctx["app_url"] = app_url
    not_reported = f"Databricks has not reported the App URL yet: open it from Compute → Apps → {app_name}"
    new_address = ("A new App's address can take a few minutes to start working. If the page does not open, "
                   "wait a few minutes and try again.")

    print("=" * 60)
    print(f"  {app_description(version)} is ready")
    print("=" * 60)
    print(f"  Databricks App: {app_name}  (Compute → Apps → {app_name})")
    print("  Open this URL to use go/inspire (Apps runtime, not this notebook):")
    print(f"  URL:         {app_url or not_reported}")
    print(f"  {new_address}")
    link = (
        f'<a href="{app_url}" target="_blank" style="display:inline-block;padding:14px 36px;background:linear-gradient(135deg,#ff6b35,#f7931e);'
        'color:white;text-decoration:none;border-radius:8px;font-size:18px;font-weight:600;box-shadow:0 4px 15px rgba(255,107,53,0.3)">'
        f'Open go/inspire (Databricks App)</a>\n        <p style="color:#666;margin-top:14px;font-size:12px">{app_url}</p>'
        if app_url else f'<p style="color:#f7931e;font-size:14px">{not_reported}</p>'
    )
    print(f"  Database:    {inspire_db}")
    print(f"  Warehouse:   {warehouse_name}")
    granted, refused = ctx.get("READ_GRANTED") or [], ctx.get("READ_REFUSED") or []
    print(f"  Read access: {_plain_list(granted) + ' ✅' if granted else 'none granted'}")
    if refused:
        print(f"Permission Required on {_plural(len(refused), 'catalog', 'catalogs')}: ask your admin to grant these permissions:")
        for sql in refused:
            print(sql)
    print(f"  SP:          {new_sp_app_id or 'NOT FOUND'}")
    print(f"  Assets:      {ctx.get('ASSETS_PATH') or 'NOT INSTALLED'}")
    if ctx.get("USER_SCOPES_NOTE"):
        print(f"  Sign-in:     {ctx['USER_SCOPES_NOTE']}")
    if ctx.get("APP_USERS_SUMMARY"):
        print(f"  App access:  {ctx['APP_USERS_SUMMARY']}")
    if ctx.get("LAKEBASE_SUMMARY"):
        print(f"  Lakebase:    {ctx['LAKEBASE_SUMMARY']}")
    if ctx.get("GENIE_CODE_SUMMARY"):
        print(f"  Databricks AI:  {ctx['GENIE_CODE_SUMMARY']}")
    for line in _grants_failed_summary():
        print(line)
    print("=" * 60)

    displayHTML(
        f"""
        <div style="padding:24px;background:linear-gradient(135deg,#1a1a2e,#16213e);border-radius:12px;text-align:center;margin:20px 0">
        <h2 style="color:#e0e0e0;margin-bottom:8px">{app_description(version)}: Databricks App ready</h2>
        <p style="color:#aaa;font-size:13px;margin-bottom:8px">Installer finished. Run the product from the <strong>Databricks App</strong> below (hosted Apps compute + <code>start.sh</code>).</p>
        <p style="color:#888;font-size:12px;margin-bottom:20px">Do not rely on this notebook for day-to-day use: open the App.</p>
        {link}
        <p style="color:#aaa;font-size:12px;margin-top:14px">{new_address}</p>
        </div>"""
    )


def _app_users_access(api, app_name):
    """REQ-502: PATCH adds the users group to the App's permissions, so the installer keeps Can Manage. Never raises."""
    manual = (f"A person with Can Manage on it can open Compute → Apps → {app_name} → Permissions and give the users group Can Use")
    try:
        resp = api("PATCH", f"/api/2.0/permissions/apps/{app_name}",
                   {"access_control_list": [{"group_name": "users", "permission_level": "CAN_USE"}]})
        if resp.status_code == 200:
            return f"CAN_USE on the App {app_name} for the users group, so every workspace user can open it: ✅"
        try:
            body = json.loads(resp.text)
            words = " ".join(str(body.get(k)) for k in ("error_code", "message") if isinstance(body, dict) and body.get(k))
        except Exception:
            words = ""
        error = _error_words(words or f"HTTP {resp.status_code} {_api_message(resp)}")
    except Exception as exc:
        error = _error_words(exc)
    return f"⚠️ Workspace users cannot open the App {app_name} yet ({error}). {manual}"


def _assets_folder_access(api, assets_path, sp, assets_parent=ASSETS_PARENT):
    folder = _workspace_api_path(assets_parent)
    if not assets_path:
        return f"⚠️ No Inspire assets were installed in {folder}, so runs cannot read them. Run this installer again"
    found = api("GET", f"/api/2.0/workspace/get-status?path={folder}")
    object_id = found.json().get("object_id") if found.status_code == 200 else None
    if not object_id:
        return (f"⚠️ Could not find {folder} ({_api_message(found)}), so runs may not read the Inspire assets. "
                f"A workspace admin can give {sp} and the users group Can Read on that folder")
    resp = api(
        "PATCH",
        f"/api/2.0/permissions/directories/{object_id}",
        {"access_control_list": [{"service_principal_name": sp, "permission_level": "CAN_READ"},
                                 {"group_name": "users", "permission_level": "CAN_READ"}]},
    )
    if resp.status_code == 200:
        return f"CAN_READ on {folder} for {sp} and the users group, so every run reads the Inspire assets: ✅"
    return (f"⚠️ Runs may not read the Inspire assets in {folder} yet ({_api_message(resp)}). "
            f"A workspace admin can give {sp} and the users group Can Read on that folder")


def _sha256_file(path):
    digest, size = hashlib.sha256(), 0
    with open(path, "rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
            size += len(block)
    return digest.hexdigest(), size


def _safe_relative(name):
    name = str(name or "")
    return bool(name) and not name.startswith("/") and "\\" not in name and all(p not in ("", ".", "..") for p in name.split("/"))


def _assets_listing(tar, version):
    try:
        manifest_member = tar.getmember(ASSETS_MANIFEST)
        data = json.loads(tar.extractfile(manifest_member).read().decode("utf-8"))
    except (KeyError, AttributeError, ValueError) as exc:
        raise RuntimeError(f"{ASSETS_TAR} holds no readable {ASSETS_MANIFEST} ({_error_words(exc)}). Download the release again.") from None
    if not isinstance(data, dict) or data.get("format") != ASSETS_FORMAT or not isinstance(data.get("files"), list):
        raise RuntimeError(f"{ASSETS_TAR} holds an {ASSETS_MANIFEST} this installer does not read. Download the release again.")
    if data.get("inspire_version") != version:
        raise RuntimeError(f"{ASSETS_TAR} is for Inspire {str(data.get('inspire_version'))[:40]}, not {version}, so the files "
                           "come from two releases. Download every file of one release again.")
    for entry in data["files"]:
        file = str((entry or {}).get("file") or "") if isinstance(entry, dict) else ""
        if not _safe_relative(file) or file == ASSETS_MANIFEST or not isinstance(entry.get("size"), int) \
                or not re.fullmatch(r"[0-9a-f]{64}", str(entry.get("sha256") or "")):
            raise RuntimeError(f"{ASSETS_TAR} lists an entry this installer refuses: {file[:120]!r}. Download the release again.")
    return manifest_member, data["files"]


def _write_assets_manifest(root, manifest_bytes, files):
    """D-50: installs of one build share root, so the manifest is the union of every install's entries, never one install's alone.

    An entry already listed for a file this install does not carry (the other CPU's CLI) is kept when the file on disk still matches
    its sha256 and size, dropped when the file is gone, and refused when the file on disk disagrees. The write goes to a temp file
    and is renamed into place, so a reader never sees a half-written manifest.
    """
    path = f"{root}/{ASSETS_MANIFEST}"
    merged = manifest_bytes
    try:
        with open(path, "rb") as handle:
            existing = json.loads(handle.read().decode("utf-8"))
    except (OSError, ValueError):
        existing = None
    if isinstance(existing, dict) and existing.get("format") == ASSETS_FORMAT and isinstance(existing.get("files"), list):
        mine = {entry["file"] for entry in files}
        kept = []
        for entry in existing["files"]:
            file = str(entry.get("file") or "") if isinstance(entry, dict) else ""
            if not file or file in mine or not _safe_relative(file) or not os.path.isfile(f"{root}/{file}"):
                continue
            if _sha256_file(f"{root}/{file}") != (entry.get("sha256"), entry.get("size")):
                raise RuntimeError(f"{root}/{file} on disk does not match its sha256 and size in the {ASSETS_MANIFEST} another install "
                                   "wrote there, so the installer will not drop or replace that entry. Delete the file, then run this installer again.")
            kept.append(entry)
        if kept:
            data = json.loads(manifest_bytes.decode("utf-8"))
            data["files"] = sorted(data["files"] + kept, key=lambda entry: entry["file"])
            merged = json.dumps(data, indent=2, sort_keys=True).encode("utf-8") + b"\n"
    temp = f"{path}.{os.getpid()}.tmp"
    try:
        with open(temp, "wb") as handle:
            handle.write(merged)
        os.replace(temp, path)
    finally:
        if os.path.exists(temp):
            os.remove(temp)


def step_assets(ctx):
    """Install the build's files into its own folder: ASSETS_ROOT holds one folder per build, named by assets_build_id."""
    tar_path, version_root, version = ctx["ASSETS_TAR"], ctx["ASSETS_ROOT"], ctx["RELEASE_VERSION"]
    print(f"Inspire assets: checking every file in {ASSETS_TAR} ...")
    stage = tempfile.mkdtemp(prefix="inspire_assets_")
    try:
        with tarfile.open(tar_path, "r:") as tar:
            manifest_member, files = _assets_listing(tar, version)
            root = assets_root_for(version_root, assets_build_id(files))
            for entry in files:
                try:
                    member = tar.getmember(entry["file"])
                except KeyError:
                    raise RuntimeError(f"{ASSETS_TAR} misses {entry['file']}, which its {ASSETS_MANIFEST} lists. "
                                       "Download the release again.") from None
                if not member.isfile():
                    raise RuntimeError(f"{entry['file']} in {ASSETS_TAR} is not a plain file. Download the release again.")
                local = os.path.join(stage, entry["file"])
                os.makedirs(os.path.dirname(local), exist_ok=True)
                with tar.extractfile(member) as source, open(local, "wb") as target:
                    shutil.copyfileobj(source, target, 1 << 20)
                if _sha256_file(local) != (entry["sha256"], entry["size"]):
                    raise RuntimeError(f"{entry['file']} in {ASSETS_TAR} does not match its size and sha256 in "
                                       f"{ASSETS_MANIFEST}. Download the release again.")
            manifest_bytes = tar.extractfile(manifest_member).read()
        copied = kept = 0
        for entry in files:
            dest = f"{root}/{entry['file']}"
            if os.path.isfile(dest) and _sha256_file(dest) == (entry["sha256"], entry["size"]):
                kept += 1
                continue
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            shutil.copyfile(os.path.join(stage, entry["file"]), dest)
            if _sha256_file(dest) != (entry["sha256"], entry["size"]):
                raise RuntimeError(f"{dest} does not read back with its sha256 after the copy. Run this installer again.")
            copied += 1
        os.makedirs(root, exist_ok=True)
        _write_assets_manifest(root, manifest_bytes, files)
        fonts = [entry["file"] for entry in files if entry["file"].startswith("fonts/") and entry["file"].endswith(".woff")]
        if fonts and ctx.get("SOURCE_FOLDER"):  # REQ-503 BUG-14b: the PDF fonts are not in the App zip (10 MB limit); the App serves them as static files
            os.makedirs(f"{ctx['SOURCE_FOLDER']}/frontend/dist/fonts", exist_ok=True)
            for file in fonts:
                shutil.copyfile(f"{root}/{file}", f"{ctx['SOURCE_FOLDER']}/frontend/dist/{file}")
    finally:
        shutil.rmtree(stage, ignore_errors=True)
    ctx["ASSETS_PATH"] = root
    print(f"Inspire assets: ✅ {_plural(len(files), 'file')} in {root} ({copied} copied, {kept} already there)")


def _wait_statement(w, stmt, limit_s=120, sleep=time.sleep):
    waited = 0
    while stmt.status and stmt.status.state in (StatementState.PENDING, StatementState.RUNNING) and waited < limit_s:
        sleep(5)
        waited += 5
        stmt = w.statement_execution.get_statement(stmt.statement_id)
    return stmt


def _metastore_admin(ctx):
    if "METASTORE_ADMIN" not in ctx:
        try:
            ctx["METASTORE_ADMIN"] = str(ctx["api_get"]("/api/2.1/unity-catalog/metastore_summary").get("owner") or "").lower()
        except Exception:
            ctx["METASTORE_ADMIN"] = ""
    return ctx["METASTORE_ADMIN"]


def _catalog_privileges(ctx, catalog):
    w, api_get = ctx["w"], ctx["api_get"]
    mine = {ctx["USER_EMAIL"].lower(), *[str(g).lower() for g in ctx.get("USER_GROUPS") or [] if g]}
    owners = ctx.get("CATALOG_OWNERS") or {}
    owner = str((owners[catalog] if catalog in owners else getattr(w.catalogs.get(catalog), "owner", "")) or "").lower()
    admin = _metastore_admin(ctx)
    if owner in mine or (admin and admin in mine):
        return True, set()
    principal = urllib.parse.quote(ctx["USER_EMAIL"])
    data = api_get(f"/api/2.1/unity-catalog/effective-permissions/catalog/{urllib.parse.quote(catalog)}?principal={principal}")
    held = {str(p.get("privilege") or "").upper() for a in data.get("privilege_assignments") or [] for p in a.get("privileges") or []}
    return False, held


def _catalog_rights(ctx):
    w, catalog, schema = ctx["w"], ctx["CATALOG"], ctx["SCHEMA"]
    full, held = _catalog_privileges(ctx, catalog)
    try:
        w.schemas.get(f"{catalog}.{schema}")
        schema_exists = True
    except Exception:
        schema_exists = False
    return {"grant": _can_grant(_person_privileges(full, held)), "held": held,
            "schema": schema_exists or full or bool({"CREATE_SCHEMA", "ALL_PRIVILEGES"} & held)}


def _person_privileges(full, held):
    return (["OWNER"] if full else []) + sorted(held)


def _grant_refusal(ctx, held):
    """Inspire's own catalog only: the target is bound to ctx["CATALOG"]."""
    name, person = ctx["CATALOG"], ctx["USER_EMAIL"]
    if _customer_catalog(ctx):
        return (f"you are not its owner or a metastore admin, and `{name}` holds customer data, so Inspire asks for no grant that lets it "
                f"grant on `{name}`. The catalog owner can run GRANT USE CATALOG ON CATALOG `{name}` TO `{person}`")
    why = " (ALL PRIVILEGES does not include MANAGE)" if "ALL_PRIVILEGES" in held else ""
    return (f"you are not its owner or a metastore admin and hold no MANAGE on it{why}. The catalog owner can run "
            f"GRANT MANAGE ON CATALOG `{name}` TO `{person}`, or make you the owner of `{name}`")


def _schema_mode_problems(ctx):
    """Schema mode checks, read only: you can use the catalog, and the schema is creatable or its owner is you."""
    catalog, schema, person = ctx["CATALOG"], ctx["SCHEMA"], ctx["USER_EMAIL"]
    problems = []
    try:
        full, held = _catalog_privileges(ctx, catalog)
    except Exception as exc:
        return [f"go/inspire cannot check catalog `{catalog}`: {_rights_unread(exc, ctx)}."]
    try:
        existing = ctx["w"].schemas.get(f"{catalog}.{schema}")
    except Exception:
        existing = None
    if not (full or {"USE_CATALOG", "ALL_PRIVILEGES"} & held):
        # The App acts as the person, so the person needs the catalog itself. The App's principal needs nothing.
        problems.append(f"You cannot use catalog `{catalog}`, and the App runs as you, so it cannot read `{catalog}`. A catalog owner can run "
                        f"GRANT USE CATALOG ON CATALOG `{catalog}` TO `{person}`, then run this installer again.")
    if existing is not None:
        mine = {person.lower(), *[str(g).lower() for g in ctx.get("USER_GROUPS") or [] if g]}
        owner = str(getattr(existing, "owner", "") or "").lower()
        admin = _metastore_admin(ctx)
        if owner not in mine and not (admin and admin in mine):
            problems.append(f"The schema `{catalog}`.`{schema}` exists and you are not its owner, so the App, running as you, cannot manage it. "
                            f"Its owner or a catalog owner can run GRANT MANAGE ON SCHEMA `{catalog}`.`{schema}` TO `{person}`, "
                            "or make you the owner, then run this installer again.")
    elif not (full or {"CREATE_SCHEMA", "ALL_PRIVILEGES"} & held):
        problems.append(f"You cannot create the schema `{catalog}`.`{schema}`. A catalog owner can run "
                        f"GRANT CREATE SCHEMA ON CATALOG `{catalog}` TO `{person}`.")
    return problems


def _create_catalog_problems(ctx):
    """REQ-521 A3, read only: `_inspire_ai` is free to create, and the person may create a catalog on the metastore."""
    w, person = ctx["w"], ctx["USER_EMAIL"]
    try:
        w.catalogs.get(INSPIRE_CATALOG)
        return [f"A catalog named `{INSPIRE_CATALOG}` already exists and you cannot use it. Ask its owner for USE CATALOG, or pick another catalog in {W_CAT}."]
    except Exception as exc:
        if not (type(exc).__name__ == "NotFound" or "NOT_FOUND" in str(exc) or "does not exist" in str(exc)):
            return [f"A catalog named `{INSPIRE_CATALOG}` already exists and you cannot use it. Ask its owner for USE CATALOG, or pick another catalog in {W_CAT}."]
    ask = (f"You cannot create catalog `{INSPIRE_CATALOG}`. A metastore admin runs: GRANT CREATE CATALOG ON METASTORE TO `{person}`; "
           f"or pick an existing catalog in {W_CAT}.")
    try:
        summary = ctx["api_get"]("/api/2.1/unity-catalog/metastore_summary")
        mine = {str(person).lower(), *[str(g).lower() for g in ctx.get("USER_GROUPS") or [] if g]}
        if str(summary.get("owner") or "").lower() in mine:
            return []
        principal = urllib.parse.quote(person)
        data = ctx["api_get"](f"/api/2.1/unity-catalog/effective-permissions/metastore/{urllib.parse.quote(str(summary.get('metastore_id') or ''))}?principal={principal}")
    except Exception:
        return [ask]
    held = {str(p.get("privilege") or "").upper() for a in data.get("privilege_assignments") or [] for p in a.get("privileges") or []}
    return [] if {"CREATE_CATALOG", "ALL_PRIVILEGES"} & held else [ask]


def _create_catalog(ctx):
    """Creates `_inspire_ai` in the metastore's default storage (no MANAGED LOCATION), after every other check has passed."""
    w = ctx["w"]
    fail = None
    try:
        stmt = _wait_statement(w, w.statement_execution.execute_statement(
            warehouse_id=ctx["WAREHOUSE_ID"], statement=f"CREATE CATALOG IF NOT EXISTS `{INSPIRE_CATALOG}`", wait_timeout="30s"))
        if not (stmt.status and stmt.status.state == StatementState.SUCCEEDED):
            fail = str(stmt.status.error.message if stmt.status and stmt.status.error else stmt.status)
    except Exception as exc:
        fail = _error_words(exc)
    if fail:
        raise RuntimeError(f"Nothing was replaced: the installed Inspire App and its service principal are untouched. Catalog `{INSPIRE_CATALOG}` "
                           f"could not be created. Databricks said: {fail}. Pick an existing catalog in {W_CAT}, "
                           "or ask a metastore admin to set a default storage location.")
    print(f"  Created catalog `{INSPIRE_CATALOG}`")


def step_preflight(ctx):
    api, w = ctx["api"], ctx["w"]
    app_name, catalog, schema = ctx["APP_NAME"], ctx["CATALOG"], ctx["SCHEMA"]
    print("Checking your rights before anything is replaced...")
    problems = []
    found = api("GET", f"/api/2.0/apps/{app_name}")
    if found.status_code == 200:
        perm = api("GET", f"/api/2.0/permissions/apps/{app_name}")
        if perm.status_code != 200:
            problems.append(f"You cannot manage the App {app_name} ({perm.status_code} {_api_message(perm)}). "
                            "Its owner can give you Can Manage on it.")
        else:
            other = _other_app_problem(api, app_name, found.json() or {})
            if other:
                problems.append(other)
    elif found.status_code == 404:
        listed = api("GET", "/api/2.0/apps?page_size=1")
        if listed.status_code != 200:
            problems.append(f"You cannot create Databricks Apps here ({listed.status_code} {_api_message(listed)}). "
                            "A workspace admin can let you use Apps.")
    else:
        problems.append(f"The App {app_name} could not be read ({found.status_code} {_api_message(found)}).")
    try:
        stmt = _wait_statement(w, w.statement_execution.execute_statement(
            warehouse_id=ctx["WAREHOUSE_ID"], statement="SELECT 1", wait_timeout="30s"))
        if not (stmt.status and stmt.status.state == StatementState.SUCCEEDED):
            detail = stmt.status.error.message if stmt.status and stmt.status.error else str(stmt.status)
            problems.append(f"The SQL warehouse {ctx['WAREHOUSE_NAME']} does not run a query for you ({str(detail)}). "
                            "You need Can Use on it.")
    except Exception as exc:
        problems.append(f"The SQL warehouse {ctx['WAREHOUSE_NAME']} does not run a query for you ({_error_words(exc)}). "
                        "You need Can Use on it.")
    schema_mode = bool(ctx.get("SCHEMA_MODE"))
    if schema_mode:
        problems += _schema_mode_problems(ctx)
    elif ctx.get("CREATE_CATALOG"):
        problems += _create_catalog_problems(ctx)
    else:
        try:
            rights = _catalog_rights(ctx)
            if not rights["grant"]:
                problems.append(f"You cannot grant on catalog `{catalog}`, and the Inspire App needs USE CATALOG on it: "
                                f"{_grant_refusal(ctx, rights['held'])}.")
            if not rights["schema"]:
                problems.append(f"You cannot create the schema `{catalog}`.`{schema}`. A catalog owner can run "
                                f"GRANT CREATE SCHEMA ON CATALOG `{catalog}` TO `{ctx['USER_EMAIL']}`.")
        except Exception as exc:
            problems.append(f"go/inspire cannot check catalog `{catalog}`: {_rights_unread(exc, ctx)}.")
    for folder in ((ctx["APP_FOLDER"], _workspace_api_path(ctx["BUNDLE_ROOT"]), _workspace_api_path(ctx["ASSETS_PARENT"]))
                   if not problems else ()):
        made = api("POST", "/api/2.0/workspace/mkdirs", {"path": folder})
        if made.status_code != 200:
            problems.append(f"You cannot write the workspace folder {folder} ({made.status_code} {_api_message(made)}). "
                            "A workspace admin can give you Can Manage on it.")
    if problems:
        raise RuntimeError("Nothing was replaced: the installed Inspire App and its service principal are untouched. "
                           "Fix these, then run this installer again:\n" + "\n".join(f"  • {p}" for p in problems))
    if ctx.get("CREATE_CATALOG"):
        _create_catalog(ctx)
    print(f"  Rights: ✅ App {app_name}, warehouse {ctx['WAREHOUSE_NAME']}, catalog `{catalog}` and the workspace folders")
    if ctx.get("SCHEMA_MODE"):
        print(f"  The App reads only `{catalog}`.`{schema}`; {SCHEMA_MODE_CATALOG_NOTE}")


def run(env):
    global dbutils, displayHTML
    dbutils = env["dbutils"]
    displayHTML = env["displayHTML"]
    try:
        ctx = build_runtime_context(env)
        if not ctx.get("ready"):
            return None  # the banner already says which picker is empty; the entry point (inspire_installer.py) fails the job (C66-INST-NODEPLOY)
        for step in (step_preflight, step_bundle, step_assets, step_cleanup, step_schema_and_notebooks,
                     step_create_app_and_find_sp, step_grant_permissions, step_deploy_source, step_render_done):
            step(ctx)
        return ctx
    except (FileNotFoundError, RuntimeError, requests.exceptions.HTTPError) as exc:
        show_warning_banner("Setup incomplete", _error_words(exc, None))
        raise
