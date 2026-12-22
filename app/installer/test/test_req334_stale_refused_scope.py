import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
import inspire_setup as setup  # noqa: E402


class Resp:
    status_code = 200
    text = ""


class StaleRefusedScopeTest(unittest.TestCase):
    def test_req_334_an_older_app_holding_unity_catalog_is_rewritten_without_it(self):
        sent = []

        def api(method, path, body=None):
            sent.append(body)
            return Resp()

        stale = {"user_api_scopes": [*setup.INSPIRE_APP_OWN_SCOPES, "unity-catalog"]}
        note = setup._apply_user_scopes(api, lambda path: {"status": {"state": "SUCCEEDED"}}, "inspire", list(setup.INSPIRE_APP_OWN_SCOPES), stale, sleep=lambda s: None)
        self.assertEqual(note, "")
        self.assertEqual(len(sent), 1)
        self.assertNotIn("unity-catalog", sent[0]["app"]["user_api_scopes"])
        self.assertEqual(setup._merged_scopes(["unity-catalog", "sql"], []), ["sql"])

    def test_req_334_an_app_with_exactly_the_scopes_is_left_alone(self):
        sent = []
        setup._apply_user_scopes(lambda *a, **k: sent.append(a), None, "inspire", list(setup.INSPIRE_APP_OWN_SCOPES),
                                 {"user_api_scopes": list(setup.INSPIRE_APP_OWN_SCOPES)})
        self.assertEqual(sent, [])


if __name__ == "__main__":
    unittest.main()
