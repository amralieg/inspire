import base64, ctypes, http.client, http.server, json, posixpath, re, socket, ssl, threading, urllib.parse

PLACEHOLDER_TOKEN = "walk-proxy"
NO_PERSON_GRANTS = "X-Inspire-No-Person-Grants"
GRANTISH = re.compile(r"\b(?:GRANT|REVOKE|DENY|IMMEDIATE)\b|\bALTER\b[\s\S]*\bOWNER\b", re.I)
SECRET_READS = re.compile(r"^/api/2\.[01]/(?:secrets|token|token-management|preview/scim/v2/ServicePrincipals/[^/]+/credentials|accounts)(?:/|$)|^/oidc/", re.I)
APP_GRANT_PATHS = re.compile(r"grant|permission", re.I)
APP_CATALOG_ROUTES = re.compile(r"^/api/inspire/implement/(?:create-schema|submit|uninstall-one)/*$", re.I)
TYPES = ("CATALOG", "SCHEMA", "DATABASE", "TABLE", "VIEW", "VOLUME", "FUNCTION")
PART = r"(?:`(?:[^`]|``)+`|[A-Za-z0-9_\-]+)"
KEY = rf"{PART}(?:\.{PART}){{0,2}}"
PRIV = r"[A-Za-z][A-Za-z_ ]*?"
RESTORE = re.compile(rf"^\s*GRANT\s+({PRIV})\s+ON\s+({'|'.join(TYPES)})\s+({KEY})\s+TO\s+({PART})\s*;?\s*$", re.I)
REVOKE = re.compile(rf"^\s*REVOKE\s+({PRIV})\s+ON\s+({'|'.join(TYPES)})\s+({KEY})\s+FROM\s+({PART})\s*;?\s*$", re.I)
DIR_ACL = re.compile(r"^/api/2\.0/permissions/directories/(\d+)$")
MKDIRS = "/api/2.0/workspace/mkdirs"
SCHEMAS = "/api/2.1/unity-catalog/schemas"
FIXTURE_PREFIX = "walk_fixture_"
WRITE_PATHS = re.compile(r"^/api/2\.[01]/(?:sql/statements(?:/[\w-]+/cancel)?|workspace/(?:mkdirs|import|delete)|alerts(?:/[\w-]+)?|sql/alerts(?:/[\w-]+)?|lakeview/dashboards(?:/[\w/-]+)?|genie/spaces(?:/[\w/-]+)?|jobs/runs/cancel|jobs/delete)$")
UPSTREAM = "X-Walk-Upstream"
HOP = {"x-walk-upstream", "connection", "keep-alive", "proxy-authorization", "proxy-connection", "te", "trailer", "transfer-encoding", "upgrade", "host", "authorization", "content-length"}


def unquote_part(p):
    return p[1:-1].replace("``", "`") if p.startswith("`") else p


def split_key(key):
    return [unquote_part(m) for m in re.findall(PART, key)]


def quote(name):
    return "`" + str(name).replace("`", "``") + "`"


def quote_key(key):
    return ".".join(quote(p) for p in (split_key(key) if "`" in key else str(key).split(".")))


def securable(kind, key):
    kind = {"DATABASE": "SCHEMA", "VIEW": "TABLE"}.get(kind.upper(), kind.upper())
    return kind, ".".join(split_key(key)).lower()


def priv(p):
    return " ".join(p.replace("_", " ").upper().split())


def clean_path(raw):
    p = urllib.parse.urlsplit(raw).path or "/"
    for _ in range(6):
        n = posixpath.normpath(urllib.parse.unquote(p).replace("\\", "/"))
        n = "/" + n.lstrip("/")
        if n == p:
            break
        p = n
    return p


def texts(body):
    raw = body.decode("utf-8", "replace")
    out = [raw]
    try:
        stack = [json.loads(raw)]
    except ValueError:
        stack = []
    while stack:
        v = stack.pop()
        if isinstance(v, dict):
            stack += list(v.keys()) + list(v.values())
        elif isinstance(v, list):
            stack += v
        elif isinstance(v, str):
            out.append(v)
            if len(out) > 20000:
                raise RuntimeError("a body too deep to check")
            if v.lstrip()[:1] in ("{", "["):
                try:
                    stack.append(json.loads(v))
                except ValueError:
                    pass
            if len(v) >= 8 and re.fullmatch(r"[A-Za-z0-9+/=\s]+", v):
                try:
                    stack.append(base64.b64decode(v, validate=False).decode("utf-8", "replace"))
                except ValueError:
                    pass
    return out


class Upstream:
    def __init__(self, origin, token, siblings=False):
        self.origin, self.token, self.siblings = origin.rstrip("/"), token, siblings
        u = urllib.parse.urlsplit(self.origin)
        self.https, self.netloc = u.scheme == "https", u.netloc

    def pick(self, origin):
        if not origin:
            return self
        u = urllib.parse.urlsplit(origin)
        domain = self.netloc.partition(".")[2]
        if self.siblings and domain and u.scheme == "https" and (u.hostname or "").endswith("." + domain):
            return Upstream(f"https://{u.netloc}", self.token)
        raise ValueError(f"an upstream outside the App domain: {u.netloc or origin}")

    def connect(self):
        if self.https:
            return http.client.HTTPSConnection(self.netloc, timeout=600, context=ssl.create_default_context())
        return http.client.HTTPConnection(self.netloc, timeout=600)

    def get(self, path):
        c = self.connect()
        c.request("GET", path, headers={"Authorization": f"Bearer {self.token()}"})
        r = c.getresponse()
        j = json.loads(r.read() or b"{}")
        c.close()
        return j if r.status == 200 else {}

    def missing(self, path):
        c = self.connect()
        c.request("GET", "/api/2.0/workspace/get-status?" + urllib.parse.urlencode({"path": path}), headers={"Authorization": f"Bearer {self.token()}"})
        r = c.getresponse()
        r.read()
        c.close()
        return r.status == 404

    def sql(self, warehouse, statement):
        c = self.connect()
        c.request("POST", "/api/2.0/sql/statements", json.dumps({"warehouse_id": warehouse, "statement": statement, "wait_timeout": "50s"}),
                  {"Authorization": f"Bearer {self.token()}", "Content-Type": "application/json"})
        j = json.loads(c.getresponse().read() or b"{}")
        c.close()
        state = (j.get("status") or {}).get("state", "")
        if state != "SUCCEEDED":
            raise RuntimeError(f"{statement[:80]}: {state} {((j.get('status') or {}).get('error') or {}).get('message', j.get('message', ''))[:200]}")
        return (j.get("result") or {}).get("data_array") or []


class GrantLedger:
    def __init__(self, upstream):
        self.up, self.before, self.warehouse, self.me, self.lock = upstream, {}, None, None, threading.Lock()
        self.folders, self.schemas = set(), set()

    def made(self, body):
        try:
            j = json.loads(body)
        except ValueError:
            return
        if isinstance(j, dict) and isinstance(j.get("path"), str) and j["path"].startswith("/"):
            path = posixpath.normpath(j["path"])
            if self.up.missing(path):
                self.folders.add(path)

    def schema_write(self, method, path, body):
        if method == "POST" and path == SCHEMAS:
            try:
                j = json.loads(body)
            except ValueError:
                return False
            ok = isinstance(j, dict) and set(j) <= {"name", "catalog_name"} and all(isinstance(j.get(k), str) and j[k] for k in ("name", "catalog_name")) and j["name"].lower().startswith(FIXTURE_PREFIX) and "." not in j["name"] + j["catalog_name"]
            if ok:
                with self.lock:
                    self.schemas.add(f"{j['catalog_name']}.{j['name']}".lower())
            return ok
        if method == "DELETE" and path.startswith(SCHEMAS + "/"):
            with self.lock:
                return path[len(SCHEMAS) + 1:] in self.schemas
        return False

    def own_folder(self, folder_id):
        with self.lock:
            paths = sorted(self.folders)
        return any(str(self.up.get("/api/2.0/workspace/get-status?" + urllib.parse.urlencode({"path": f})).get("object_id")) == folder_id for f in paths)

    def manages_folder(self, folder_id):
        self.me = self.me or self.up.get("/api/2.0/preview/scim/v2/Me").get("userName")
        acl = self.up.get(f"/api/2.0/permissions/directories/{folder_id}").get("access_control_list") or []
        return bool(self.me) and any(self.me in (a.get("user_name"), a.get("service_principal_name")) and any(x.get("permission_level") in ("CAN_MANAGE", "IS_OWNER") for x in a.get("all_permissions") or []) for a in acl)

    def own_manage_grant(self, body):
        try:
            j = json.loads(body)
        except ValueError:
            return False
        acl = j.get("access_control_list") if isinstance(j, dict) and set(j) == {"access_control_list"} else None
        return bool(acl) and isinstance(acl, list) and all(isinstance(a, dict) and set(a) == {"service_principal_name", "permission_level"} and a["permission_level"] == "CAN_MANAGE" for a in acl)

    def show(self, sec):
        rows = self.up.sql(self.warehouse, f"SHOW GRANTS ON {sec[0]} {quote_key(sec[1])}")
        return {(str(r[0]), priv(str(r[1])), *securable(str(r[2]), str(r[3]))) for r in rows}

    def owned(self, sec):
        self.me = self.me or self.up.sql(self.warehouse, "SELECT current_user()")[0][0]
        rows = self.up.sql(self.warehouse, f"DESCRIBE {sec[0]} EXTENDED {quote_key(sec[1])}")
        return any(str(r[0]).lower() == "owner" and r[1] == self.me for r in rows)

    def allow(self, statement, warehouse):
        m = REVOKE.match(statement) or RESTORE.match(statement)
        if not m:
            return "a statement that changes grants"
        sec = securable(m.group(2), m.group(3))
        if not isinstance(warehouse, str) or not warehouse:
            return "a grant change without a warehouse"
        with self.lock:
            if m.re is RESTORE and (unquote_part(m.group(4)), priv(m.group(1)), *sec) not in self.before.get(sec, set()):
                return f"GRANT {priv(m.group(1))} on {sec[0]} {sec[1]}: not a grant the walk revoked"
            self.warehouse = self.warehouse or warehouse
            if not self.owned(sec):
                return f"{sec[0]} {sec[1]}: the walk identity does not own it"
            if m.re is REVOKE:
                self.before.setdefault(sec, self.show(sec))
        return None

    def verify(self):
        lines = []
        for sec, was in self.before.items():
            now = self.show(sec)
            if now == was:
                continue
            owned = self.owned(sec)
            for p, pr, *_ in sorted(was - now):
                lines.append(f"missing {pr} on {sec[0]} {sec[1]} for {p}" + ("" if owned else " (not owned, not restored)"))
                if owned:
                    self.up.sql(self.warehouse, f"GRANT {pr} ON {sec[0]} {quote_key(sec[1])} TO {quote(p)}")
            for p, pr, *_ in sorted(now - was):
                lines.append(f"added {pr} on {sec[0]} {sec[1]} for {p}" + ("" if owned else " (not owned, not revoked)"))
                if owned:
                    self.up.sql(self.warehouse, f"REVOKE {pr} ON {sec[0]} {quote_key(sec[1])} FROM {quote(p)}")
        return lines


def host_policy(ledger):
    def check(method, path, body, query=""):
        if SECRET_READS.match(path):
            return f"{method} {path}: a credential endpoint"
        if method in ("GET", "HEAD", "OPTIONS"):
            return None
        p = path.lower()
        d = DIR_ACL.match(p)
        if d and method == "PATCH":
            if not ledger.own_manage_grant(body):
                return f"{method} {path}: not a CAN_MANAGE grant to a service principal"
            if not (ledger.own_folder(d.group(1)) or ledger.manages_folder(d.group(1))):
                return f"{method} {path}: not a folder the walk created"
            return None
        if p == MKDIRS:
            ledger.made(body)
        if not WRITE_PATHS.match(p) and not ledger.schema_write(method, p, body):
            return f"{method} {path}: not a walk write endpoint"
        bad = [t for t in texts(body) if GRANTISH.search(t)]
        if not bad:
            return None
        if p != "/api/2.0/sql/statements":
            return f"a grant change in the body of {path}"
        try:
            j = json.loads(body)
        except ValueError:
            return "an unreadable statement body"
        st = j.get("statement") if isinstance(j, dict) else None
        if not isinstance(st, str) or any(GRANTISH.search(t) for t in texts(json.dumps({k: v for k, v in j.items() if k != "statement"}).encode())):
            return "a grant change outside the statement"
        return ledger.allow(st, j.get("warehouse_id"))
    return check


LOOPBACK = "::1"


class LoopbackServer(http.server.ThreadingHTTPServer):
    address_family = socket.AF_INET6


class WalkProxy:
    def __init__(self, upstream, policy=lambda m, p, b, q="": None, extra=None, bare=lambda p: False):
        self.up, self.policy, self.refused, self.extra, self.bare = upstream, policy, [], extra or {}, bare
        proxy = self

        class Handler(http.server.BaseHTTPRequestHandler):
            protocol_version = "HTTP/1.1"

            def log_message(self, *a):
                pass

            def body(self):
                if "chunked" in self.headers.get("Transfer-Encoding", "").lower():
                    out = b""
                    while True:
                        size = int(self.rfile.readline().split(b";")[0].strip() or b"0", 16)
                        if not size:
                            while self.rfile.readline().strip():
                                pass
                            return out
                        out += self.rfile.read(size)
                        self.rfile.readline()
                return self.rfile.read(int(self.headers.get("Content-Length") or 0))

            def handle_one(self):
                self.close_connection = True
                body = self.body()
                path = clean_path(self.path)
                query = urllib.parse.urlsplit(self.path).query
                enc = self.headers.get("Content-Encoding", "identity").lower()
                why = f"an encoded body ({enc})" if body and enc not in ("", "identity") else None
                try:
                    up = proxy.up.pick(self.headers.get(UPSTREAM))
                    why = why or proxy.policy(self.command, path, body, query)
                except Exception as e:
                    why = f"a request the proxy could not check: {str(e)[:160]}"
                if why:
                    proxy.refused.append(f"{self.command} {path}: {why}")
                    data = json.dumps({"error_code": "PERMISSION_DENIED", "message": f"walk proxy refuses {why}"}).encode()
                    self.send_response(403)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Content-Length", str(len(data)))
                    self.send_header("Connection", "close")
                    self.end_headers()
                    self.wfile.write(data)
                    return
                headers = {k: v for k, v in self.headers.items() if k.lower() not in HOP and k.lower() not in {x.lower() for x in proxy.extra}}
                headers.update({} if proxy.bare(path) else proxy.extra)
                headers["Authorization"] = f"Bearer {up.token()}"
                for k in list(headers):
                    if k.lower() in ("origin", "referer"):
                        headers[k] = headers[k].replace(proxy.origin, proxy.up.origin)
                headers["Content-Length"] = str(len(body))
                c = up.connect()
                c.request(self.command, urllib.parse.quote(path, safe="/:@!$&'()*+,;=-._~") + (f"?{query}" if query else ""), body, headers)
                r = c.getresponse()
                self.send_response(r.status, r.reason)
                for k, v in r.getheaders():
                    if k.lower() in HOP:
                        continue
                    if k.lower() == "location" and up is proxy.up and v.startswith(up.origin):
                        v = proxy.origin + v[len(up.origin):]
                    self.send_header(k, v)
                self.send_header("Connection", "close")
                self.end_headers()
                while chunk := r.read1(65536):
                    self.wfile.write(chunk)
                    self.wfile.flush()
                c.close()

            do_GET = do_POST = do_PUT = do_PATCH = do_DELETE = do_HEAD = do_OPTIONS = handle_one

        self.server = LoopbackServer((LOOPBACK, 0), Handler)
        self.server.daemon_threads = True
        self.origin = f"http://[{LOOPBACK}]:{self.server.server_address[1]}"
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def close(self):
        self.server.shutdown()
        self.server.server_close()


SECRET_NAME = re.compile(r"TOKEN|SECRET|PASSWORD|CLIENT_ID|^DATABRICKS_|^AWS_|^AZURE_|^GOOGLE_|^ARM_", re.I)


def hide_from_child():
    if ctypes.CDLL(None).prctl(4, 0, 0, 0, 0) != 0:
        raise SystemExit("walk job could not hide its memory and environment from the walk (prctl PR_SET_DUMPABLE)")


def named_catalogs(body, query):
    out, stack = [], [urllib.parse.parse_qs(query)]
    if body.strip():
        stack.append(json.loads(body))
    while stack:
        v = stack.pop()
        if isinstance(v, dict):
            for k, x in v.items():
                if isinstance(x, dict) or (isinstance(x, list) and any(isinstance(i, (dict, list)) for i in x)):
                    stack.append(x)
                elif re.search(r"catalog", k, re.I):
                    out += x if isinstance(x, list) else [x]
                elif k.lower() == "inspire_database":
                    out += [str(i).split(".")[0] for i in (x if isinstance(x, list) else [x])]
        elif isinstance(v, list):
            stack += v
    return {str(c).strip().strip("`").lower() for c in out}


def app_policy(method, path, body, query="", catalog=None):
    if method in ("GET", "HEAD", "OPTIONS"):
        return None
    if APP_CATALOG_ROUTES.match(path) and not APP_GRANT_PATHS.search(path):
        try:
            named = named_catalogs(body, query)
        except ValueError:
            return f"{method} {path}: an unreadable body"
        if catalog and named <= {catalog.lower()}:
            return None
        return f"{method} {path}: an App route naming a catalog other than the walk's own"
    if APP_GRANT_PATHS.search(path):
        return f"{method} {path}: an App route that changes grants"
    return None


def start_walk(host, app, token, catalog=None):
    up = Upstream(host, token)
    ledger = GrantLedger(up)
    return ledger, WalkProxy(up, host_policy(ledger)), WalkProxy(Upstream(app, token, True), lambda m, p, b, q="": app_policy(m, p, b, q, catalog), {NO_PERSON_GRANTS: "1"}, lambda p: bool(APP_CATALOG_ROUTES.match(p)))


def child_env(base, host_proxy, app_proxy, **extra):
    env = {k: v for k, v in base.items() if not SECRET_NAME.search(k)}
    return {**env, **extra, "WALK_TOKEN": PLACEHOLDER_TOKEN, "WALK_HOST": host_proxy.origin, "WALK_APP": app_proxy.origin, "WALK_APPS_DOMAIN": app_proxy.up.netloc.partition(".")[2]}
