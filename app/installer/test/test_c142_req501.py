import unittest

import support

setup = support.load_setup()


class Resp:
    def __init__(self, status):
        self.status_code = status

    def json(self):
        return {}

    text = ""


class AnEarlierInspireAppIsUpdatedNotRefused(unittest.TestCase):
    def app(self, description):
        return {"description": description, "active_deployment": {"source_code_path": "/Workspace/x"}}

    def test_an_app_described_go_inspire_with_or_without_a_version_is_ours_even_when_its_files_cannot_be_read(self):
        api = lambda *a, **k: Resp(403)
        for text in ("go/inspire", "go/inspire 1.5.4", "go/inspire\n1.5.4"):
            self.assertIsNone(setup._other_app_problem(api, "inspire", self.app(text)), text)

    def test_a_foreign_app_with_unreadable_files_is_still_left_alone(self):
        api = lambda *a, **k: Resp(403)
        for text in ("someone else's app", "go/inspired by", ""):
            self.assertIn("not an Inspire App", setup._other_app_problem(api, "inspire", self.app(text)) or "", text)


if __name__ == "__main__":
    unittest.main()
