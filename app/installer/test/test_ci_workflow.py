# REQ-1474: a push that only adds walk results or docs must not start the shard fan-out that queues dev runs behind it,
# and dev runs are never cancelled while every other ref's older run is.
import pathlib
import unittest

import yaml

CI = yaml.safe_load((pathlib.Path(__file__).resolve().parents[3] / ".github/workflows/ci.yml").read_text(encoding="utf-8"))
ON = CI.get("on", CI.get(True))


class CiWorkflow(unittest.TestCase):
    def test_docs_only_push_skips_ci(self):
        ignored = ON["push"].get("paths-ignore", [])
        self.assertIn("app/walks/**", ignored)
        self.assertIn("app/docs/**", ignored)

    def test_dev_is_never_cancelled_others_are(self):
        expr = CI["concurrency"]["cancel-in-progress"]
        self.assertIn("refs/heads/dev", expr)
        self.assertIn("!=", expr)

    def test_pull_requests_stay_required_checks(self):
        self.assertNotIn("paths-ignore", ON["pull_request"])


if __name__ == "__main__":
    unittest.main()
