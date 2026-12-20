import os, sys, tempfile, unittest
HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(APP, "scripts", "live_walk"))
sys.path.insert(0, os.path.join(APP, "scripts"))


# REQ-1534: every run-stamped dashboard, Genie space, alert and job is deleted when the run ends, whatever ends it.
import json, signal, subprocess, textwrap
from owned_cleanup import AppCreateRefused, RunAssets, refuse_app_create, require_existing_app

KINDS = [("dashboard", "d1"), ("genie", "g1"), ("alert", "a1"), ("job", "j1")]


class RunStampedCleanup(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp()
        self.ledger = os.path.join(self.dir, "assets.tsv")
        self.gone = []

    def delete(self, kind, asset_id):
        self.gone.append((kind, asset_id))

    def other_run_row(self):
        with open(self.ledger, "a") as h:
            h.write("run-other\tdashboard\tkeep-me\n")

    def left(self, run_id):
        with open(self.ledger) as h:
            return [l for l in h if l.startswith(run_id + "\t")]

    def test_exception_deletes_every_stamped_asset_and_spares_other_runs(self):
        self.other_run_row()
        with self.assertRaises(RuntimeError):
            with RunAssets("run-1", self.delete, self.ledger, lambda m: None) as a:
                for kind, rid in KINDS:
                    a.register(kind, rid)
                raise RuntimeError("walk failed")
        self.assertEqual(sorted(self.gone), sorted(KINDS))
        self.assertEqual(self.left("run-1"), [])
        self.assertEqual(self.left("run-other"), ["run-other\tdashboard\tkeep-me\n"])

    def test_sigterm_deletes_every_stamped_asset(self):
        self.other_run_row()
        script = textwrap.dedent('''
            import os, signal, sys
            sys.path.insert(0, %r)
            from owned_cleanup import RunAssets
            out = %r
            def delete(kind, i):
                open(out, "a").write(kind + " " + i + "\\n")
            with RunAssets("run-2", delete, %r, lambda m: None) as a:
                for k, i in %r:
                    a.register(k, i)
                os.kill(os.getpid(), signal.SIGTERM)
                import time; time.sleep(5)
        ''') % (os.path.join(APP, "scripts", "live_walk"), os.path.join(self.dir, "deleted.txt"), self.ledger, KINDS)
        proc = subprocess.run([sys.executable, "-c", script], timeout=30)
        self.assertEqual(proc.returncode, 128 + signal.SIGTERM)
        with open(os.path.join(self.dir, "deleted.txt")) as h:
            self.assertEqual(sorted(h.read().split("\n")[:-1]), sorted("%s %s" % k for k in KINDS))
        self.assertEqual(self.left("run-2"), [])
        self.assertEqual(self.left("run-other"), ["run-other\tdashboard\tkeep-me\n"])

    def test_failed_delete_stays_in_the_ledger_for_a_retry(self):
        def flaky(kind, rid):
            raise OSError("down")
        with RunAssets("run-3", flaky, self.ledger, lambda m: None) as a:
            a.register("job", "j9")
        self.assertEqual(self.left("run-3"), ["run-3\tjob\tj9\n"])

    def test_app_create_is_refused_and_an_existing_app_is_reused(self):
        with RunAssets("run-4", self.delete, self.ledger, lambda m: None) as a:
            with self.assertRaises(AppCreateRefused):
                a.register("app", "inspire-new")
        with self.assertRaises(AppCreateRefused):
            refuse_app_create("x")
        with self.assertRaises(AppCreateRefused):
            require_existing_app("missing", lambda n: False)
        self.assertEqual(require_existing_app("scratch", lambda n: True), "scratch")
        self.assertEqual(self.gone, [])


class PrivateLedger(unittest.TestCase):
    """c124f5c finding 8: run_assets() writes to a temp ledger, never the real per-user one."""
    def setUp(self):
        import owned_cleanup
        path = os.path.join(tempfile.mkdtemp(), "ledger.tsv")
        real = owned_cleanup.run_ledger
        owned_cleanup.run_ledger = lambda: path
        self.addCleanup(setattr, owned_cleanup, "run_ledger", real)


class CiWaiterCancelsItsRun(PrivateLedger):
    def test_a_failing_wait_cancels_the_submitted_run(self):
        import serverless_ci
        posts = []
        class Api:
            def post(self, path, body):
                posts.append((path, body))
        def boom(api, run_id):
            raise KeyboardInterrupt
        with self.assertRaises(KeyboardInterrupt):
            serverless_ci.wait_cleaned(Api(), 77, boom)
        self.assertEqual(posts, [("/api/2.2/jobs/runs/cancel", {"run_id": 77})])
        posts.clear()
        self.assertEqual(serverless_ci.wait_cleaned(Api(), 78, lambda a, r: (True, {})), (True, {}))
        self.assertEqual(posts, [])


# REQ-1534 review fixes (c124f5b): gate, ledger lock, second signal.
class GateKilledCancelsItsShards(PrivateLedger):
    def test_keyboard_interrupt_cancels_every_unfinished_shard_and_no_finished_one(self):
        import serverless_ci
        posts, ids = [], iter(range(100, 200))

        class Api:
            def post(self, path, body):
                posts.append(body["run_id"])
        api = Api()
        real = (serverless_ci.submit, serverless_ci.poll_state, serverless_ci.time.sleep)
        calls = []

        def fake_poll(a, run_id):
            calls.append(run_id)
            if run_id == 100:
                return True, True, {"life_cycle_state": "TERMINATED", "result_state": "SUCCESS"}
            if len(calls) > 2:
                raise KeyboardInterrupt
            return False, False, {}
        def fake_submit(args, a, assets=None, key=str):  # the real submit registers the run itself (c124f5c finding 9)
            rid = next(ids)
            if assets:
                assets.register("run", key(rid))
            return rid
        serverless_ci.submit = fake_submit
        serverless_ci.poll_state = fake_poll
        serverless_ci.time.sleep = lambda s: None
        try:
            with self.assertRaises(KeyboardInterrupt):
                serverless_ci.gate("a" * 40, ".", ["p1"], ["py"], {"p1": api})
        finally:
            serverless_ci.submit, serverless_ci.poll_state, serverless_ci.time.sleep = real
        submitted = set(range(100, 100 + serverless_ci.GATE_PY_SHARDS))
        self.assertEqual(set(posts), submitted - {100})
        self.assertNotIn(100, posts)


class LedgerIsSharedSafely(unittest.TestCase):
    def test_concurrent_registers_and_releases_keep_every_row(self):
        d = tempfile.mkdtemp()
        ledger = os.path.join(d, "l.tsv")
        script = textwrap.dedent('''
            import sys
            sys.path.insert(0, %r)
            from owned_cleanup import RunAssets
            a = RunAssets(sys.argv[1], lambda k, i: None, %r, lambda m: None)
            for n in range(60):
                a.register("job", "j%%d" %% n)
                if n %% 2:
                    a.release("job", "j%%d" %% (n - 1))
        ''') % (os.path.join(APP, "scripts", "live_walk"), ledger)
        procs = [subprocess.Popen([sys.executable, "-c", script, "run-%d" % i]) for i in range(4)]
        for p in procs:
            self.assertEqual(p.wait(timeout=60), 0)
        with open(ledger) as h:
            rows = [l.rstrip("\n").split("\t") for l in h if l.strip()]
        for i in range(4):
            self.assertEqual(sorted(r[2] for r in rows if r[0] == "run-%d" % i), sorted("j%d" % n for n in range(60) if n % 2 == 1))


class SecondSignalDuringCleanup(unittest.TestCase):
    def test_a_second_sigterm_mid_sweep_still_deletes_everything(self):
        d = tempfile.mkdtemp()
        out = os.path.join(d, "deleted.txt")
        script = textwrap.dedent('''
            import os, signal, sys
            sys.path.insert(0, %r)
            from owned_cleanup import RunAssets
            first = [True]
            def delete(kind, i):
                if first[0]:
                    first[0] = False
                    os.kill(os.getpid(), signal.SIGTERM)
                open(%r, "a").write(kind + " " + i + "\\n")
            with RunAssets("run-s", delete, %r, lambda m: None) as a:
                for k, i in %r:
                    a.register(k, i)
                os.kill(os.getpid(), signal.SIGTERM)
                import time; time.sleep(5)
        ''') % (os.path.join(APP, "scripts", "live_walk"), out, os.path.join(d, "l.tsv"), KINDS)
        proc = subprocess.run([sys.executable, "-c", script], timeout=30)
        self.assertEqual(proc.returncode, 128 + signal.SIGTERM)
        with open(out) as h:
            self.assertEqual(sorted(h.read().split("\n")[:-1]), sorted("%s %s" % k for k in KINDS))



# REQ-1534 review c124f5b round 2: bounded CLI deletes, unique stamps, no untracked window after a submit, loud deploy cancel.
LIVE_WALK = os.path.join(APP, "scripts", "live_walk")


class SweepCliCallsAreBounded(PrivateLedger):
    def fake_cli(self, body):
        d = tempfile.mkdtemp()
        with open(os.path.join(d, "databricks"), "w") as h:
            h.write("#!/bin/sh\n" + body + "\n")
        os.chmod(os.path.join(d, "databricks"), 0o755)
        old = os.environ["PATH"]
        os.environ["PATH"] = d + os.pathsep + old
        self.addCleanup(os.environ.__setitem__, "PATH", old)
        return d

    def test_a_hung_delete_times_out_and_stays_in_the_ledger(self):
        import time
        from owned_cleanup import RunAssets, cli_deleter
        self.fake_cli("exec sleep 30")  # exec: the timeout kill reaches the hung call itself
        ledger = os.path.join(tempfile.mkdtemp(), "l.tsv")
        t0 = time.time()
        with RunAssets("run-h", cli_deleter("p", timeout=1), ledger, lambda m: None) as a:
            a.register("job", "j1")
        self.assertLess(time.time() - t0, 15)
        with open(ledger) as h:
            self.assertEqual(h.read(), "run-h\tjob\tj1\n")

    def test_the_child_gets_default_signals_while_the_sweep_ignores_them(self):
        from owned_cleanup import cli_deleter
        d = self.fake_cli('grep SigIgn /proc/self/status > "$(dirname "$0")/sigign"')
        old = signal.signal(signal.SIGTERM, signal.SIG_IGN)
        try:
            cli_deleter("p")("job", "j1")
        finally:
            signal.signal(signal.SIGTERM, old)
        with open(os.path.join(d, "sigign")) as h:
            mask = int(h.read().split()[1], 16)
        self.assertFalse(mask & (1 << (signal.SIGTERM - 1)), "SIGTERM is still ignored in the child")


class StampsAreUnique(PrivateLedger):
    def test_two_runs_with_the_same_prefix_never_share_a_stamp(self):
        from owned_cleanup import run_assets
        a, b = run_assets("ci-abc-1", lambda r: None), run_assets("ci-abc-1", lambda r: None)
        self.assertNotEqual(a.run_id, b.run_id)
        self.assertTrue(a.run_id.startswith("ci-abc-1-"))


class NoUntrackedWindowAfterSubmit(unittest.TestCase):
    def test_a_sigterm_between_submit_and_register_still_cancels_the_run(self):
        d = tempfile.mkdtemp()
        out = os.path.join(d, "deleted.txt")
        script = textwrap.dedent('''
            import os, signal, sys
            sys.path.insert(0, %r)
            from owned_cleanup import RunAssets
            with RunAssets("run-w", lambda k, i: open(%r, "a").write(k + " " + i + "\\n"), %r, lambda m: None) as a:
                with a.submitting():
                    os.kill(os.getpid(), signal.SIGTERM)  # lands after the submit answer, before register
                    a.register("run", "r1")
                import time; time.sleep(5)
        ''') % (LIVE_WALK, out, os.path.join(d, "l.tsv"))
        proc = subprocess.run([sys.executable, "-c", script], timeout=30)
        self.assertEqual(proc.returncode, 128 + signal.SIGTERM)
        with open(out) as h:
            self.assertEqual(h.read(), "run r1\n")

    def test_submit_registers_the_run_it_created(self):
        import serverless_ci
        from owned_cleanup import RunAssets
        ledger = os.path.join(tempfile.mkdtemp(), "l.tsv")

        class Api:
            def me(self): return "u"
            def mkdirs(self, p): pass
            def exists(self, p): return True
            def import_notebook(self, p, f): pass
            def post(self, path, body): return {"run_id": 4242}
        args = serverless_ci.parse_args(["--profile", "p", "--sha", "a" * 40, "--suite", "py", "--repo", "."])
        real = serverless_ci.preflight
        serverless_ci.preflight = lambda *a: None
        try:
            assets = RunAssets("run-s", lambda k, i: None, ledger, lambda m: None)
            self.assertEqual(serverless_ci.submit(args, Api(), lister=lambda r, s: [], assets=assets, key=lambda r: "p:%s" % r), 4242)
        finally:
            serverless_ci.preflight = real
        with open(ledger) as h:
            self.assertEqual(h.read(), "run-s\trun\tp:4242\n")


class DeployCancelIsLoud(unittest.TestCase):
    def run_bash(self, setup):
        with open(os.path.join(APP, "scripts", "deploy-inspire-full.sh")) as h:
            text = h.read()
        snippet = text[text.index('RUN_IN_FLIGHT=""'):text.index("trap cancel_in_flight_run EXIT")]
        return subprocess.run(["bash", "-c", "DB=(false)\n" + snippet + setup + "\ncancel_in_flight_run"],
                              stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=30)

    def test_a_failed_cancel_is_printed(self):
        self.assertIn("cancel of run 55 failed", self.run_bash("RUN_IN_FLIGHT=55").stderr)

    def test_a_run_whose_answer_arrived_before_RUN_IN_FLIGHT_is_still_cancelled(self):
        self.assertIn("cancel of run 66 failed", self.run_bash("echo '{\"run_id\": 66}' > \"$RUN_ANSWER\"").stderr)
