"""REQ-149 / REQ-478: the install gives the identity Implement builds as CREATE on the Lakebase database (and nothing wider), so the Build
log never shows 'permission denied for database'; when it cannot, it says one plain line with the fallback."""
import unittest
from unittest import mock

import support
import test_setup as ts

setup = support.load_setup()
Resp, LAKEBASE = ts.Resp, ts.LAKEBASE
ROLES = f"/api/2.0/postgres/{LAKEBASE['branch']}/roles"
ENDPOINT = f"/api/2.0/postgres/{LAKEBASE['endpoint']}"


class Conn:
    def __init__(self, ran, refuse):
        self.ran, self.refuse = ran, refuse

    autocommit = False
    closed = False

    def close(self):
        self.closed = True

    def cursor(self):
        return self

    def execute(self, sql):
        if self.refuse:
            raise RuntimeError("permission denied for database " + LAKEBASE["database"])
        self.ran.append(sql)


def run(roles=(), roles_status=200, refuse=False, host="pg.example", connect=None, lag=0):
    """lag: how many roles GETs after the POST still lack the new role (role creation is async)."""
    calls, ran, state, sleeps = [], [], {"posted": False, "gets": 0}, []

    def api(method, path, body=None):
        calls.append((method, path.split("?")[0]))
        if path == ROLES:
            seen = list(roles)
            if state["posted"]:
                state["gets"] += 1
                if state["gets"] > lag:
                    seen.append("sp-id")
            return Resp(roles_status, {"roles": [{"status": {"postgres_role": r}} for r in seen]})
        if path.startswith(ROLES):
            state["posted"] = True
            return Resp(200, {})
        if path == ENDPOINT:
            return Resp(200, {"status": {"hosts": {"host": host}}})
        if path == "/api/2.0/postgres/credentials":
            return Resp(200, {"token": "t"})
        raise AssertionError(path)

    ctx = {"api": api, "USER_EMAIL": "owner@example.com", "LAKEBASE": LAKEBASE}
    with mock.patch.object(setup.time, "sleep", sleeps.append):
        said = setup._lakebase_database_create(ctx, "sp-id", LAKEBASE, connect=connect or (lambda **kw: Conn(ran, refuse)))
    run.sleeps = sleeps
    return said, calls, ran


class DatabaseCreateTest(unittest.TestCase):
    def test_the_role_is_made_and_given_exactly_create_on_the_database(self):
        (ok, said), calls, ran = run()
        self.assertTrue(ok, said)
        self.assertEqual(ran, [f'GRANT CREATE ON DATABASE "{LAKEBASE["database"]}" TO "sp-id"'])
        self.assertIn(("POST", ROLES), calls)

    def test_the_grant_waits_for_the_new_role_to_exist_before_it_runs(self):
        (ok, said), calls, ran = run(lag=2)
        self.assertTrue(ok, said)
        self.assertEqual(ran, [f'GRANT CREATE ON DATABASE "{LAKEBASE["database"]}" TO "sp-id"'])
        self.assertEqual(run.sleeps, [setup.LAKEBASE_POLL_S] * 2)
        self.assertNotIn("run this installer again", said)
        self.assertLess(calls.index(("POST", ROLES)), len(calls) - 1 - calls[::-1].index(("GET", ROLES)))
        self.assertLess(max(i for i, c in enumerate(calls) if c == ("GET", ROLES)), calls.index(("POST", "/api/2.0/postgres/credentials")))

    def test_a_role_that_never_appears_stops_before_any_statement_with_the_fallback(self):
        (ok, said), _, ran = run(lag=10 ** 6)
        self.assertFalse(ok)
        self.assertEqual(ran, [])
        self.assertIn(setup.LAKEBASE_DELTA, said)

    def test_an_existing_role_is_not_made_again(self):
        _, calls, _ = run(roles=("sp-id",))
        self.assertNotIn(("POST", ROLES), calls)

    def test_a_refused_grant_is_one_plain_line_with_the_fallback_and_no_raw_postgres_error_prefix(self):
        (ok, said), _, _ = run(refuse=True)
        self.assertFalse(ok)
        self.assertEqual(said.count("\n"), 0)
        self.assertIn(f'GRANT CREATE ON DATABASE {LAKEBASE["database"]} TO "sp-id"', said)
        self.assertIn(setup.LAKEBASE_DELTA, said)
        self.assertNotIn("permission denied", said)

    def test_unreadable_roles_or_no_host_stop_before_any_statement(self):
        for kw in ({"roles_status": 403}, {"host": ""}):
            (ok, said), _, ran = run(**kw)
            self.assertFalse(ok)
            self.assertEqual(ran, [])
            self.assertIn(setup.LAKEBASE_DELTA, said)

    def test_a_notebook_without_a_postgres_driver_installs_nothing_and_returns_the_fallback_line(self):
        import builtins, subprocess
        from unittest import mock
        real = builtins.__import__

        def no_psycopg(name, *a, **k):
            if name in ("psycopg", "psycopg2"):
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

    def test_the_real_driver_lookup_uses_psycopg2_that_serverless_ships_and_closes_the_connection(self):
        """The installer notebook has psycopg2 (client 2) and no psycopg: the real _lakebase_driver path must reach it."""
        import sys, types
        from unittest import mock
        ran, made = [], []
        fake = types.ModuleType("psycopg2")
        fake.connect = lambda **kw: (made.append(kw), Conn(ran, False))[1]
        with mock.patch.dict(sys.modules, {"psycopg2": fake, "psycopg": None}):
            api = lambda method, path, body=None: (Resp(200, {"roles": [{"status": {"postgres_role": "sp-id"}}]}) if path == ROLES else
                                                   Resp(200, {"status": {"hosts": {"host": "pg.example"}}}) if path == ENDPOINT else Resp(200, {"token": "t"}))
            ctx = {"api": api, "USER_EMAIL": "owner@example.com", "LAKEBASE": LAKEBASE}
            ok, said = setup._lakebase_database_create(ctx, "sp-id", LAKEBASE)
        self.assertTrue(ok, said)
        self.assertEqual(ran, [f'GRANT CREATE ON DATABASE "{LAKEBASE["database"]}" TO "sp-id"'])
        self.assertNotIn("autocommit", made[0], "psycopg2.connect rejects autocommit as a keyword")

    def test_the_connection_is_autocommit_and_closed_after_the_grant(self):
        conns = []

        def connect(**kw):
            conns.append(Conn([], False))
            return conns[-1]
        run(connect=connect)
        self.assertTrue(conns[0].autocommit)
        self.assertTrue(conns[0].closed)
