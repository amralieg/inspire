"""REQ-593d (build half): the installer creates one Inspire builder service principal, found by name and never created twice."""
import types
import unittest

import support

setup = support.load_setup()


class BuilderSp(unittest.TestCase):
    def test_must_keep_missing_builder_is_created_once_and_an_existing_one_is_reused(self):
        posts = []

        def api(method, path, body=None):
            posts.append((method, body))
            return types.SimpleNamespace(status_code=200, json=lambda: {"id": "7", "applicationId": "app-7"})

        got = setup.ensure_builder_service_principal(api, lambda path: {"Resources": []})
        self.assertEqual(got, ("7", "app-7"))
        self.assertEqual(posts, [("POST", {"displayName": "Inspire builder", "active": True})])
        posts.clear()
        again = setup.ensure_builder_service_principal(api, lambda path: {"Resources": [{"id": "7", "applicationId": "app-7"}]})
        self.assertEqual(again, ("7", "app-7"))
        self.assertEqual(posts, [], "an existing builder is not created again")

    def test_must_fail_a_refused_create_raises_instead_of_returning_an_empty_builder(self):
        refused = lambda method, path, body=None: types.SimpleNamespace(status_code=403, text="no", json=lambda: {"message": "no"})
        with self.assertRaises(Exception):
            setup.ensure_builder_service_principal(refused, lambda path: {"Resources": []})


if __name__ == "__main__":
    unittest.main()
