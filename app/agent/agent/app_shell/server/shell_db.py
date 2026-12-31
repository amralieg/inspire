import contextvars
import datetime
import json
import random
import re
import threading
import time
import urllib.error
import urllib.parse
import urllib.request

from shell_redact import inspire_parse_time, inspire_redact_text
from shell_sql import error_text, plain_error

NUMBER_TYPES = ("BYTE", "SHORT", "INT", "LONG", "FLOAT", "DOUBLE", "DECIMAL")
WHOLE_TYPES = ("BYTE", "SHORT", "INT", "LONG")
BROWSER_SAFE_WHOLE = 2 ** 53 - 1
NESTED_TYPES = ("ARRAY", "MAP", "STRUCT")
TERMINAL = ("SUCCEEDED", "FAILED", "CANCELED", "CLOSED")
QUERY_DEADLINE_S = 240
GENIE_DONE = ("COMPLETED",)
GENIE_FAILED = ("FAILED", "CANCELLED", "QUERY_RESULT_EXPIRED")
GENIE_STEPS = {"SUBMITTED": "Reading your question", "FILTERING_CONTEXT": "Finding the tables that answer it",
               "FETCHING_METADATA": "Finding the tables that answer it", "ASKING_AI": "Writing the SQL",
               "PENDING_WAREHOUSE": "Waiting for the SQL warehouse", "EXECUTING_QUERY": "Running the query"}
JOB_RUNS_PAGE = 25
TABLE_HISTORY_ROWS = 20
BLOCKED_TEXT = ("this is worked out over rows some viewers may not see, so the App does not show it; the records list shows the rows "
                "you may read")
CONCURRENT = re.compile(r"DELTA_CONCURRENT_\w+|DELTA_(METADATA|PROTOCOL)_CHANGED|CONCURRENT_(APPEND|DELETE|TRANSACTION|WRITE)|"
                        r"Concurrent\w*Exception|(Metadata|Protocol)ChangedException", re.I)
CONFLICT_WINDOW_S = 60.0
CONFLICT_BASE_DELAY_S = 0.5
CONFLICT_MAX_DELAY_S = 10.0


def conflict_delay(attempt: int, rng=random.random) -> float:
    ceiling = min(CONFLICT_MAX_DELAY_S, CONFLICT_BASE_DELAY_S * 2 ** (attempt - 1))
    return ceiling + rng() * ceiling


def conflict_attempts() -> int:
    attempts, spent = 1, 0.0
    while spent + 1.5 * min(CONFLICT_MAX_DELAY_S, CONFLICT_BASE_DELAY_S * 2 ** (attempts - 1)) <= CONFLICT_WINDOW_S:
        spent += 1.5 * min(CONFLICT_MAX_DELAY_S, CONFLICT_BASE_DELAY_S * 2 ** (attempts - 1))
        attempts += 1
    return attempts


CONFLICT_ATTEMPTS = conflict_attempts()
BUSY_ATTEMPTS = 4
BUSY_BASE_DELAY_S = 2.0
BUSY_MAX_DELAY_S = 30.0


def busy_delay(attempt: int, retry_after="", rng=random.random) -> float:
    try:
        asked = float(str(retry_after or "").strip())
    except ValueError:
        asked = -1.0
    if asked >= 0:
        return min(asked, BUSY_MAX_DELAY_S)
    ceiling = min(BUSY_MAX_DELAY_S, BUSY_BASE_DELAY_S * 2 ** (attempt - 1))
    return min(BUSY_MAX_DELAY_S, ceiling + rng() * ceiling * 0.25)


def busy_status(method: str, status: int) -> bool:
    return status == 429 or (status == 503 and method == "GET")


class QueryError(RuntimeError):
    pass


def stamp_of(value):
    try:
        stamp = inspire_parse_time(value)
    except ValueError:
        return None
    return stamp.astimezone(datetime.timezone.utc)


class HttpError(Exception):
    def __init__(self, status: int, message: str, extra=None, code: str = ""):
        super().__init__(message)
        self.status, self.message, self.extra, self.code = status, message, dict(extra or {}), code


def error_body(message: str, code: str = "", extra=None) -> dict:
    return dict(extra or {}, error=message, **({"code": code} if code else {}))


def normalize_host(host: str) -> str:
    text = str(host or "").strip().rstrip("/")
    if text and not text.startswith(("https://", "http://")):
        text = f"https://{text}"
    return text


def browser_whole(value):
    if isinstance(value, bool):
        return value
    if isinstance(value, int):
        return value if -BROWSER_SAFE_WHOLE <= value <= BROWSER_SAFE_WHOLE else str(value)
    if isinstance(value, list):
        return [browser_whole(item) for item in value]
    if isinstance(value, dict):
        return {key: browser_whole(item) for key, item in value.items()}
    return value


def _whole_text(text: str):
    digits = text[1:] if text[:1] in ("+", "-") else text
    return int(text) if digits.isascii() and digits.isdigit() else None


def cell_value(value, kind: str):
    if value is None:
        return None
    kind = str(kind or "").upper()
    if kind in NUMBER_TYPES:
        whole = _whole_text(str(value).strip())
        if whole is not None and (kind in WHOLE_TYPES or abs(whole) > BROWSER_SAFE_WHOLE):
            return browser_whole(whole)
        try:
            number = float(value)
        except (TypeError, ValueError):
            return value
        return int(number) if kind in WHOLE_TYPES else number
    if kind == "BOOLEAN":
        return str(value).lower() == "true"
    if kind in NESTED_TYPES:
        try:
            return json.loads(value, parse_int=lambda text: browser_whole(int(text)))
        except (TypeError, ValueError):
            return value
    return value


def rows_of(manifest: dict, chunks: list, limit: int) -> dict:
    columns = [{"name": c.get("name"), "type": str(c.get("type_name") or "STRING").upper(),
                "type_text": str(c.get("type_text") or c.get("type_name") or "STRING").upper()}
               for c in ((manifest or {}).get("schema") or {}).get("columns") or []]
    rows = []
    for chunk in chunks:
        for raw in chunk or []:
            if len(rows) >= limit:
                break
            rows.append({c["name"]: cell_value(v, c["type"]) for c, v in zip(columns, raw)})
    total = (manifest or {}).get("total_row_count")
    truncated = bool((manifest or {}).get("truncated")) or (total is not None and int(total) > len(rows))
    return {"columns": columns, "rows": rows, "truncated": truncated}


QUERY_TAG_APP = "dbx_inspire_ai_app_name"


def app_query_tags(app_name) -> list:
    name = " ".join(str(app_name or "").split())[:128]
    return [{"key": QUERY_TAG_APP, "value": name}] if name else []


QUERY_USE_CASE = contextvars.ContextVar("inspire_query_use_case", default="")
QUERY_USE_CASE_NAME = contextvars.ContextVar("inspire_query_use_case_name", default="")
QUERY_USE_CASE_NAME_TAG = "dbx_inspire_ai_usecase_name"
NO_PERSON_GRANTS_HEADER = "x-inspire-no-person-grants"
NO_PERSON_GRANTS = contextvars.ContextVar("inspire_no_person_grants", default=False)
JOB_LAUNCH = re.compile(r"/jobs/(?:run-now|create|reset|update|runs/submit|runs/repair)/?$")
GRANT_PATH = re.compile(r"/(?:permissions|access-control|rule-sets)/|/scim/v2/", re.I)
GRANT_SQL = re.compile(r"\b(?:GRANT|REVOKE|DENY)\b|\bOWNER\s+TO\b|\bSET\s+OWNER\b|\bEXECUTE\s+IMMEDIATE\b", re.I)
SQL_TEXT_OR_COMMENT = re.compile(r"'(?:[^'\\]|\\.)*'|\"(?:[^\"\\]|\\.)*\"|`[^`]*`|--[^\n]*|/\*[\s\S]*?\*/")


def grant_not_run(method: str, path: str, body) -> str:
    if not NO_PERSON_GRANTS.get() or method.upper() in ("GET", "HEAD"):
        return ""
    path = str(path or "").split("?")[0]
    statement = str(body.get("statement") or "") if isinstance(body, dict) else ""
    sql = SQL_TEXT_OR_COMMENT.sub(" ", statement)
    changes = (f"{method} {path}" if GRANT_PATH.search(path) else f"{method} {path} (a job whose code may grant)" if JOB_LAUNCH.search(path) else " ".join(re.sub(r"--[^\n]*|/\*[\s\S]*?\*/", " ", statement).split())[:200] if re.search(r"/sql/statements/?$", path) and GRANT_SQL.search(sql)
               else f"{method} {path} (owner)" if "/unity-catalog/" in path and isinstance(body, dict) and "owner" in body else "")
    return f"not run: {changes} (this request asked go/inspire to change no grants)" if changes else ""


def use_case_query_tags(use_case_id, use_case_name_tag="") -> list:
    """The use case id and its encoded name (written by the notebook on the page) as statement query tags."""
    value = " ".join(str(use_case_id or "").split())[:128]
    name = " ".join(str(use_case_name_tag or "").split())[:128]
    tags = [{"key": "dbx_inspire_ai_usecase_id", "value": value}] if value else []
    return tags + ([{"key": QUERY_USE_CASE_NAME_TAG, "value": name}] if value and name else [])


def submit_in_request(pool, fn, *args):
    return pool.submit(contextvars.copy_context().run, fn, *args)


class Reply:
    """What Workspace.call reads from an answer: status_code, headers, content, text and json()."""

    def __init__(self, status_code: int, headers, content: bytes):
        self.status_code, self.headers, self.content = status_code, dict(headers or {}), content
        self.text = content.decode("utf-8", "replace")

    def json(self):
        return json.loads(self.text)


class UrlSession:
    """The one HTTP client of the App, on the standard library: the Apps runtime installs only what requirements.txt names, so the
    shell never imports requests or the Databricks SDK (C66-C47004-CHIP: every /api route answered 500 on ModuleNotFoundError)."""

    def __init__(self, opener):
        self.opener = opener

    def request(self, method, url, headers=None, params=None, data=None, timeout=60):
        if params:
            url += ("&" if "?" in url else "?") + urllib.parse.urlencode(params, doseq=True)
        body = data.encode("utf-8") if isinstance(data, str) else data
        call = urllib.request.Request(url, data=body, headers=dict(headers or {}), method=method)
        try:
            with self.opener.open(call, timeout=timeout) as answer:
                return Reply(answer.status, answer.headers, answer.read())
        except urllib.error.HTTPError as error:
            return Reply(error.code, error.headers, error.read())


def service_principal_headers(env, session=None, clock=time.time):
    """The App's own OAuth client-credentials token (DATABRICKS_CLIENT_ID / DATABRICKS_CLIENT_SECRET, set by the Apps platform), refreshed a minute before it ends."""
    session, lock, cached = session or Workspace(env.get('DATABRICKS_HOST', ''), None).session, threading.Lock(), {"token": "", "until": 0.0}

    def headers() -> dict:
        with lock:
            if clock() >= cached["until"]:
                answer = session.request("POST", f"{normalize_host(env.get('DATABRICKS_HOST', ''))}/oidc/v1/token", headers={
                    "Content-Type": "application/x-www-form-urlencoded"}, data=urllib.parse.urlencode({
                        "grant_type": "client_credentials", "scope": "all-apis", "client_id": env.get("DATABRICKS_CLIENT_ID", ""),
                        "client_secret": env.get("DATABRICKS_CLIENT_SECRET", "")}), timeout=30)
                if answer.status_code >= 400:
                    raise QueryError(f"the App's service principal could not sign in (HTTP {answer.status_code})")
                body = answer.json()
                cached["token"], cached["until"] = body["access_token"], clock() + max(int(body.get("expires_in") or 3600) - 60, 0)
            return {"Authorization": f"Bearer {cached['token']}"}
    return headers


class Workspace:
    def __init__(self, host: str, auth_headers, session=None, sleep=time.sleep, clock=time.time, query_tags=None):
        self.host = normalize_host(host)
        self.secrets = (self.host, urllib.parse.urlsplit(self.host).netloc)
        self.auth_headers = auth_headers
        self.sleep, self.clock = sleep, clock
        self.blocked = ()
        self.query_tags = list(query_tags or [])
        self.session = session or UrlSession(urllib.request.build_opener())  # the one network site of the shell: the workspace host

    def call(self, method: str, path: str, body=None, params=None, timeout: int = 60) -> dict:
        refused = grant_not_run(method, path, body)
        if refused:
            raise HttpError(403, refused, code="PERMISSION_DENIED")
        for attempt in range(1, BUSY_ATTEMPTS + 1):
            headers = dict(self.auth_headers())
            headers["Content-Type"] = "application/json"
            try:
                response = self.session.request(method, f"{self.host}{path}", headers=headers, params=params,
                                                data=None if body is None else json.dumps(body), timeout=timeout)
            except OSError as error:
                raise QueryError(f"{method} {path.split('?')[0]} did not answer: {error_text(error, self.secrets)}") from error
            if attempt == BUSY_ATTEMPTS or not busy_status(method, response.status_code):
                break
            self.sleep(busy_delay(attempt, (getattr(response, "headers", None) or {}).get("Retry-After")))
        if response.status_code >= 400:
            try:
                detail = response.json()
                message = detail.get("message") or detail.get("error") or json.dumps(detail)
            except ValueError:
                message = response.text
            message = inspire_redact_text(message, set(), "", self.secrets)[:400]
            raise QueryError(f"{method} {path.split('?')[0]} answered HTTP {response.status_code}: {message}")
        if not response.content:
            return {}
        try:
            return response.json()
        except ValueError as error:
            raise QueryError(f"{method} {path.split('?')[0]} answered with something other than JSON") from error

    def run_sql(self, warehouse_id: str, statement: str, parameters=None, limit: int = 5000,
                deadline_s: int = QUERY_DEADLINE_S) -> dict:
        query = str(statement or "").replace("`", "").lower()
        if any(re.search(rf"(?<![\w.]){re.escape(table)}(?![\w])", query) for table in self.blocked):
            raise QueryError(BLOCKED_TEXT)
        started = self.clock()
        for attempt in range(1, CONFLICT_ATTEMPTS + 1):
            try:
                return self._run_once(warehouse_id, statement, parameters, limit, deadline_s, started)
            except QueryError as error:
                if attempt >= CONFLICT_ATTEMPTS or not CONCURRENT.search(str(error)) or self.clock() - started > deadline_s:
                    raise
                self.sleep(conflict_delay(attempt))

    def _run_once(self, warehouse_id: str, statement: str, parameters, limit: int, deadline_s: int, started: float) -> dict:
        body = {
            "statement": statement, "warehouse_id": warehouse_id, "parameters": parameters or [], "wait_timeout": "30s",
            "on_wait_timeout": "CONTINUE", "disposition": "EXTERNAL_LINKS", "format": "JSON_ARRAY", "row_limit": limit + 1}
        tags = self.query_tags + use_case_query_tags(QUERY_USE_CASE.get(), QUERY_USE_CASE_NAME.get())
        if tags:
            body["query_tags"] = tags
        response = self.call("POST", "/api/2.0/sql/statements", body)
        statement_id = response.get("statement_id")
        while str((response.get("status") or {}).get("state")) not in TERMINAL:
            if self.clock() - started > deadline_s:
                self.call("POST", f"/api/2.0/sql/statements/{statement_id}/cancel")
                raise QueryError(f"the query ran longer than {deadline_s} seconds and was stopped")
            self.sleep(1.5)
            response = self.call("GET", f"/api/2.0/sql/statements/{statement_id}")
        status = response.get("status") or {}
        if status.get("state") != "SUCCEEDED":
            error = status.get("error") or {}
            raise QueryError(inspire_redact_text(error.get("message"), set(), "", self.secrets) or f"the query ended {status.get('state')}")
        return self._collect(response, limit)

    def _part(self, part: dict):
        rows, link = list(part.get("data_array") or []), part.get("next_chunk_internal_link")
        for item in part.get("external_links") or []:
            try:
                got = self.session.request("GET", item["external_link"], timeout=120)
            except OSError as error:
                raise QueryError(f"a result chunk did not answer: {error_text(error, self.secrets)}") from error
            if got.status_code >= 400:
                raise QueryError(f"a result chunk answered HTTP {got.status_code}")
            rows += got.json()
            link = item.get("next_chunk_internal_link") or link
        return rows, link

    def _collect(self, response: dict, limit: int) -> dict:
        rows, link = self._part(response.get("result") or {})
        chunks = [rows]
        seen = len(rows)
        while link and seen <= limit:
            rows, link = self._part(self.call("GET", link))
            chunks.append(rows)
            seen += len(rows)
        out = rows_of(response.get("manifest") or {}, chunks, limit)
        out["truncated"] = out["truncated"] or seen > limit
        return out

    def genie_ask(self, space_id: str, question: str, conversation_id: str = "") -> dict:
        if conversation_id:
            message = self.call("POST", f"/api/2.0/genie/spaces/{space_id}/conversations/{conversation_id}/messages",
                                {"content": question})
            return {"conversation_id": conversation_id, "message_id": message.get("message_id") or message.get("id")}
        started = self.call("POST", f"/api/2.0/genie/spaces/{space_id}/start-conversation", {"content": question})
        return {"conversation_id": started.get("conversation_id") or (started.get("conversation") or {}).get("id"),
                "message_id": started.get("message_id") or (started.get("message") or {}).get("id")}

    def genie_feedback(self, space_id: str, conversation_id: str, message_id: str, rating: str) -> None:
        self.call("POST", f"/api/2.0/genie/spaces/{space_id}/conversations/{conversation_id}/messages/{message_id}/feedback",
                  {"rating": rating})

    def genie_message(self, space_id: str, conversation_id: str, message_id: str, row_limit: int = 50) -> dict:
        base = f"/api/2.0/genie/spaces/{space_id}/conversations/{conversation_id}/messages/{message_id}"
        message = self.call("GET", base)
        status = str(message.get("status") or "")
        if status in GENIE_FAILED:
            return {"state": "failed", "error": plain_error(inspire_redact_text((message.get("error") or {}).get("error"), set(), "", self.secrets))
                    or f"Genie ended {status.lower()}"}
        if status not in GENIE_DONE:
            return {"state": "running", "step": GENIE_STEPS.get(status, "Working on it")}
        texts, sql, description, attachment = [], "", "", ""
        for item in message.get("attachments") or []:
            if (item.get("text") or {}).get("content"):
                texts.append(item["text"]["content"])
            query = item.get("query") or {}
            if query.get("query") and not sql:
                sql, description = query["query"], query.get("description") or ""
                attachment = item.get("attachment_id") or item.get("id") or ""
        out = {"state": "done", "text": "\n\n".join(texts) or description, "sql": sql, "description": description,
               "columns": [], "rows": [], "truncated": False,
               "question": str(message.get("content") or "")}
        if sql and attachment:
            try:
                result = self.call("GET", f"{base}/attachments/{attachment}/query-result")
            except QueryError as error:
                out["result_error"] = str(error)
            else:
                statement = result.get("statement_response") or result
                out.update(rows_of(statement.get("manifest") or {}, [(statement.get("result") or {}).get("data_array") or []], row_limit))
        if not out["text"] and sql:
            out["text"] = "Here is what the data shows."
        return out

    def table_history(self, warehouse: str, name: str, limit: int = TABLE_HISTORY_ROWS) -> list:
        quoted = ".".join(f"`{part.strip().strip('`')}`" for part in str(name).split("."))
        rows = self.run_sql(warehouse, f"DESCRIBE HISTORY {quoted} LIMIT {int(limit)}", [], limit=limit)["rows"]
        return [{"version": int(r["version"]), "operation": str(r.get("operation") or ""), "timestamp": r.get("timestamp")}
                for r in rows if r.get("version") is not None]

    def table_properties(self, name: str) -> dict:
        found = self.call("GET", f"/api/2.1/unity-catalog/tables/{urllib.parse.quote(str(name))}")
        return dict(found.get("properties") or {})

    def job(self, job_id: str) -> dict:
        return self.call("GET", "/api/2.2/jobs/get", params={"job_id": job_id})

    def job_runs(self, job_id: str, active_only: bool = False, limit: int = JOB_RUNS_PAGE) -> dict:
        runs, token = [], ""
        while True:
            params = {"job_id": job_id, "active_only": "true" if active_only else "false",
                      "limit": min(JOB_RUNS_PAGE, limit - len(runs)), "expand_tasks": "false"}
            if token:
                params["page_token"] = token
            page = self.call("GET", "/api/2.2/jobs/runs/list", params=params)
            runs += page.get("runs") or []
            token = "" if page.get("has_more") is False else str(page.get("next_page_token") or "")
            if not token or len(runs) >= limit:
                return {"runs": runs[:limit], "more": bool(token) or len(runs) > limit}

    def job_run(self, run_id: str) -> dict:
        return self.call("GET", "/api/2.2/jobs/runs/get", params={"run_id": run_id})

    def run_now(self, job_id: str, parameters=None, kind: str = "job_parameters") -> dict:
        if kind not in ("job_parameters", "notebook_params"):
            raise ValueError(f"a run is started with job_parameters or notebook_params, not {kind}")
        body = {"job_id": int(job_id)}
        if parameters:
            body[kind] = dict(parameters)
        return self.call("POST", "/api/2.2/jobs/run-now", body)
