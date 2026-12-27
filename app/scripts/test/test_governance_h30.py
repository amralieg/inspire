import os, sys, unittest
HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPTS = os.path.dirname(HERE)
REPO = os.path.dirname(os.path.dirname(SCRIPTS))
sys.path.insert(0, SCRIPTS)
import heartbeat_format as hb
import comment_verdicts as cv
import importlib.util, tempfile

GOOD = "| Yet to come | feature A 19:10Z; live run 19:40Z |\n| Delivery | ETA DONE 18:40Z (was 18:10Z: CI queue) |"


class Heartbeat(unittest.TestCase):
    # REQ-702 / REQ-750
    def test_must_fail_duration_unknown_and_missing_row(self):
        self.assertTrue(hb.check_reply("ETA DONE 120m\n| Yet to come | A 19:10Z |"))
        self.assertTrue(hb.check_reply("ETA unknown\n| Yet to come | A 19:10Z |"))
        self.assertIn("no 'Yet to come' row", hb.check_reply("ETA DONE 18:40Z"))
        self.assertTrue(hb.check_reply("| Yet to come | feature A soon |"))
        self.assertTrue(hb.eta_problems("ETA DONE 18:40Z (was 18:10Z)".replace("(was 18:10Z)", "18:10Z")))  # moved, no reason

    def test_unknown_eta_is_honest_only_with_missing_input_and_known_time(self):
        self.assertEqual(hb.eta_problems("ETA unknown, missing the CI result, known 19:10Z"), [])
        self.assertTrue(hb.eta_problems("ETA unknown, missing the CI result"))
        self.assertTrue(hb.eta_problems("ETA unknown, known 19:10Z"))

    def test_must_keep_clock_time_with_previous_and_reason(self):
        self.assertEqual(hb.check_reply(GOOD), [])

    def test_repo_claude_md_states_clock_time_rule_not_unknown(self):
        doc = open(os.path.join(REPO, "CLAUDE.md"), encoding="utf-8").read()
        self.assertNotIn("is written as unknown", doc)  # the old rule that contradicted REQ-702 / REQ-750
        self.assertIn("UTC clock time", doc)
        self.assertIn('says "ETA unknown" only with the missing input', doc)
        self.assertIn('"Yet to come" row', doc)

    def test_repo_claude_md_eta_rule_does_not_repeat_the_missing_input_phrase(self):
        doc = open(os.path.join(REPO, "CLAUDE.md"), encoding="utf-8").read()
        line = next(l for l in doc.splitlines() if l.startswith("ETA (REQ-AUD-17)"))
        self.assertEqual(line.count("missing input"), 1)

    def test_repo_claude_md_gates_big_benchmark_on_green_small_one(self):
        doc = open(os.path.join(REPO, "CLAUDE.md"), encoding="utf-8").read()
        line = next(l for l in doc.splitlines() if l.startswith("- **Small before big (B-216).**"))
        self.assertIn("100% green", line)
        self.assertIn("blocks the big one", line)


class CommentVerdicts(unittest.TestCase):
    # REQ-759
    ROWS = [{"comment": "step 1 shows the catalog picker", "screen": "Discovery wizard", "verdict": "met", "screenshot": "a.png"},
            {"comment": "next stays disabled until a catalog is chosen", "screen": "Discovery wizard", "verdict": "not met", "screenshot": "b.png"}]

    def test_must_keep_only_not_met_become_walk_checks(self):
        checks = cv.walk_checks(self.ROWS)
        self.assertEqual(len(checks), 1)
        self.assertIn("next stays disabled", checks[0]["check"])
        self.assertEqual(checks[0]["screenshot"], "b.png")

    def test_must_fail_missing_verdict_or_screenshot_blocks(self):
        for bad in ({"verdict": None}, {"verdict": "maybe"}, {"screenshot": ""}):
            rows = [dict(self.ROWS[1], **bad)]
            self.assertTrue(cv.problems(rows))
            with self.assertRaises(ValueError):
                cv.walk_checks(rows)


def _find_leaks():
    names = tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False)
    names.write("contoso\n"); names.close()
    os.environ["INSPIRE_LEDGER_PRIVATE_NAMES"] = names.name
    import ledger_publish
    return ledger_publish.find_leaks


class RepoGovernanceDocs(unittest.TestCase):
    # REQ-701: the ledger and CLAUDE.md live in the repo, say how work and tests run, and carry no secrets or personal data.
    def test_must_keep_real_files_exist_link_and_are_clean(self):
        find_leaks = _find_leaks()
        doc = open(os.path.join(REPO, "CLAUDE.md"), encoding="utf-8").read()
        ledger = os.path.join(REPO, "app", "docs", "requirements", "ledger.md")
        self.assertTrue(os.path.isfile(ledger))
        self.assertIn("app/docs/requirements/ledger.md", doc)
        self.assertIn("How we test", doc)
        self.assertEqual(find_leaks(doc), [])
        self.assertEqual(find_leaks(open(ledger, encoding="utf-8").read()), [])

    def test_must_fail_planted_leaks_are_caught(self):
        find_leaks = _find_leaks()
        doc = open(os.path.join(REPO, "CLAUDE.md"), encoding="utf-8").read()
        for planted in ("\nmail someone@example.com\n", "\nsee /home/jane.doe/work\n", "\ncustomer contoso\n"):
            self.assertTrue(find_leaks(doc + planted), planted)


def _load(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


class WalkPersonaSpsPresent(unittest.TestCase):
    # REQ-758: the create-the-SPs commands exist and are least-privilege; a planted stub that grants admin must be caught.
    @staticmethod
    def _admin_free(mod):
        out = mod.render("p", "cat", "wh1", ["src"])
        return all(bad not in out for bad in ("ALL PRIVILEGES", "admins", "METASTORE")) and "inspire-walk-installer" in out

    def test_must_keep_real_module(self):
        self.assertTrue(self._admin_free(_load(os.path.join(SCRIPTS, "walk_persona_sps.py"), "real_sps")))

    def test_must_fail_planted_admin_stub(self):
        src = open(os.path.join(SCRIPTS, "walk_persona_sps.py"), encoding="utf-8").read()
        self.assertIn('"USE CATALOG", "CREATE SCHEMA"', src)
        d = tempfile.mkdtemp()
        stub = os.path.join(d, "stub_sps.py")
        with open(stub, "w") as f:
            f.write(src.replace('"USE CATALOG", "CREATE SCHEMA"', '"ALL PRIVILEGES",'))
        self.assertFalse(self._admin_free(_load(stub, "stub_sps")))


if __name__ == "__main__":
    unittest.main()
