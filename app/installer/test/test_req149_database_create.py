"""REQ-149 / REQ-478: the install gives the identity Implement builds as CREATE on the Lakebase database (and nothing wider), so the Build
log never shows 'permission denied for database'; when it cannot, it says one plain line with the fallback."""
import unittest

import support
import test_setup as ts

setup = support.load_setup()
Resp, LAKEBASE = ts.Resp, ts.LAKEBASE
ROLES = f"/api/2.0/postgres/{LAKEBASE['branch']}/roles"
ENDPOINT = f"/api/2.0/postgres/{LAKEBASE['endpoint']}"


class Conn:
    def __init__(self, ran, refuse):
        self.ran, self.refuse = ran, refuse

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False

    def cursor(self):
        return self

    def execute(self, sql):
        if self.refuse:
            raise RuntimeError("permission denied for database " + LAKEBASE["database"])
        self.ran.append(sql)


def run(roles=(), roles_status=200, refuse=False, host="pg.example"):
    calls, ran = [], []

    def api(method, path, body=None):
        calls.append((method, path.split("?")[0]))
        if path == ROLES:
            return Resp(roles_status, {"roles": [{"status": {"postgres_role": r}} for r in roles]})
        if path.startswith(ROLES):
            return Resp(200, {})
        if path == ENDPOINT:
            return Resp(200, {"status": {"hosts": {"host": host}}})
        if path == "/api/2.0/postgres/credentials":
            return Resp(200, {"token": "t"})
        raise AssertionError(path)

    ctx = {"api": api, "USER_EMAIL": "owner@example.com", "LAKEBASE": LAKEBASE}
    said = setup._lakebase_database_create(ctx, "sp-id", LAKEBASE, connect=lambda **kw: Conn(ran, refuse))
    return said, calls, ran


class DatabaseCreateTest(unittest.TestCase):
    def test_the_role_is_made_and_given_exactly_create_on_the_database(self):
        (ok, said), calls, ran = run()
        self.assertTrue(ok, said)
        self.assertEqual(ran, [f'GRANT CREATE ON DATABASE "{LAKEBASE["database"]}" TO "sp-id"'])
        self.assertIn(("POST", ROLES), calls)

    def test_an_existing_role_is_not_made_again(self):
        _, calls, _ = run(roles=("sp-id",))
        self.assertNotIn(("POST", ROLES), calls)

    def test_a_refused_grant_is_one_plain_line_with_the_fallback_and_no_raw_postgres_error_prefix(self):
        (ok, said), _, _ = run(refuse=True)
        self.assertFalse(ok)
        self.assertEqual(said.count("\n"), 0)
        self.assertIn(f'GRANT CREATE ON DATABASE {LAKEBASE["database"]} TO "sp-id"', said)
        self.assertIn(setup.LAKEBASE_DELTA, said)

    def test_unreadable_roles_or_no_host_stop_before_any_statement(self):
        for kw in ({"roles_status": 403}, {"host": ""}):
            (ok, said), _, ran = run(**kw)
            self.assertFalse(ok)
            self.assertEqual(ran, [])
            self.assertIn(setup.LAKEBASE_DELTA, said)

    def test_a_notebook_without_psycopg_installs_nothing_and_returns_the_fallback_line(self):
        import builtins, subprocess
        from unittest import mock
        real = builtins.__import__

        def no_psycopg(name, *a, **k):
            if name == "psycopg":
                raise ImportError(name)
            return real(name, *a, **k)

        posts = []
        api = lambda method, path, body=None: (posts.append(path) or Resp(200, {"roles": [{"status": {"postgres_role": "sp-id"}}]}) if path == ROLES else
                                               Resp(200, {"status": {"hosts": {"host": "pg.example"}}}) if path == ENDPOINT else Resp(200, {"token": "t"}))
        ctx = {"api": api, "USER_EMAIL": "owner@example.com", "LAKEBASE": LAKEBASE}
        with mock.patch("builtins.__import__", no_psycopg), mock.patch.object(subprocess, "run") as sub, mock.patch.object(subprocess, "Popen") as pop:
            ok, said = setup._lakebase_database_create(ctx, "sp-id", LAKEBASE)
        sub.assert_not_called()
        self.assertEqual(posts, [], "no role or credential is made when the notebook cannot connect")
        pop.assert_not_called()
        self.assertFalse(ok)
        self.assertIn(f'GRANT CREATE ON DATABASE {LAKEBASE["database"]} TO "sp-id"', said)

    def test_the_install_runs_it_after_the_project_access_for_the_new_app_identity(self):
        src = open(setup.__file__, encoding="utf-8").read()
        self.assertLess(src.index("_lakebase_project_access(api, sp,"), src.index("_lakebase_database_create(ctx, sp, lakebase)"))


NEEDED = ("USE CATALOG", "BROWSE", "CREATE SCHEMA")
NEEDED_SCHEMA = ("USE SCHEMA", "CREATE TABLE", "SELECT", "MODIFY", "MANAGE")


def missing_up_front(plan):
    """REQ-478 / REQ-479: the privileges Inspire needs that a grant plan does not hold, so no Build asks a person for them."""
    have = " | ".join(plan)
    return [p for p in NEEDED if f"GRANT {p} ON CATALOG" not in have] + [p for p in NEEDED_SCHEMA if f"GRANT {p} ON SCHEMA" not in have]


class UpFrontGrantsTest(unittest.TestCase):
    def test_the_install_plan_holds_every_privilege_up_front_and_a_plan_missing_one_is_caught(self):
        plan = setup._grant_plan("sp", "cat", "sch", {"cat"})
        self.assertEqual(missing_up_front(plan), [])
        self.assertEqual(missing_up_front([s for s in plan if "MANAGE" not in s]), ["MANAGE"])
        self.assertEqual(missing_up_front([s for s in plan if "CREATE TABLE" not in s]), ["CREATE TABLE"])
