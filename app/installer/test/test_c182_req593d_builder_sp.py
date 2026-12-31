"""REQ-593d: the installer creates the one builder service principal when it is missing and reuses it when present."""
import types
import unittest

import support

setup = support.load_setup()


class Resp:
    def __init__(self, code, body):
        self.status_code, self._body = code, body

    def json(self):
        return self._body


class BuilderSp(unittest.TestCase):
    def test_creates_it_once_when_missing(self):
        posts = []

        def api(method, path, body=None):
            posts.append((method, path, body))
            return Resp(201, {"id": "77", "applicationId": "app-77"})

        got = setup.ensure_builder_service_principal(api, lambda url: {"Resources": []})
        self.assertEqual(got, ("77", "app-77"))
        self.assertEqual(posts, [("POST", "/api/2.0/preview/scim/v2/ServicePrincipals", {"displayName": "Inspire builder", "active": True})])

    def test_reuses_the_existing_one_and_creates_nothing(self):
        def api(*a, **k):
            raise AssertionError("must not create a second builder")

        got = setup.ensure_builder_service_principal(api, lambda url: {"Resources": [{"id": "5", "applicationId": "app-5"}]})
        self.assertEqual(got, ("5", "app-5"))

    def test_a_refused_create_raises_instead_of_returning_blank_ids(self):
        with self.assertRaises(RuntimeError):
            setup.ensure_builder_service_principal(lambda *a, **k: Resp(403, {"message": "admin only"}), lambda url: {"Resources": []})


if __name__ == "__main__":
    unittest.main()
