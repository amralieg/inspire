"""REQ-593d (pin): the installer makes the ONE Inspire builder service principal, and lets the App's principal run jobs as it."""
import unittest
import urllib.parse

import support

setup = support.load_setup()


class Resp:
    def __init__(self, status_code=200, payload=None, text=""):
        self.status_code, self.payload, self.text = status_code, payload or {}, text

    def json(self):
        return self.payload


class BuilderServicePrincipal(unittest.TestCase):
    def test_an_existing_builder_is_reused_and_never_created_twice(self):
        calls = []
        found = {"Resources": [{"id": "55", "applicationId": "app-55"}]}
        got = setup.ensure_builder_service_principal(lambda *a: calls.append(a), lambda path: found)
        self.assertEqual(got, ("55", "app-55"))
        self.assertEqual(calls, [], "an existing builder is not created again")

    def test_a_missing_builder_is_created_by_its_name_and_a_refusal_is_raised(self):
        calls = []

        def api(method, path, body=None):
            calls.append((method, path, body))
            return Resp(200, {"id": "9", "applicationId": "app-9"})
        got = setup.ensure_builder_service_principal(api, lambda path: {"Resources": []})
        self.assertEqual(got, ("9", "app-9"))
        self.assertEqual(calls, [("POST", "/api/2.0/preview/scim/v2/ServicePrincipals", {"displayName": "Inspire builder", "active": True})])
        with self.assertRaisesRegex(RuntimeError, "not an admin"):
            setup.ensure_builder_service_principal(lambda *a: Resp(403, {"message": "not an admin"}), lambda path: {})

    def test_the_app_principal_gets_the_service_principal_user_role_keeping_the_rules_and_etag(self):
        calls = []
        existing = {"principals": ["users/x"], "role": "roles/servicePrincipal.manager"}
        name = "accounts/acc1/servicePrincipals/builder-app/ruleSets/default"

        def api_get(path):
            self.assertIn(urllib.parse.quote(name, safe=""), path)
            return {"etag": "E1", "grant_rules": [existing]}

        def api(method, path, body=None):
            calls.append((method, path, body))
            return Resp(200)
        setup.allow_builder_run_as(api, api_get, "acc1", "builder-app", "app-sp")
        grant = {"principals": ["servicePrincipals/app-sp"], "role": "roles/servicePrincipal.user"}
        self.assertEqual(calls, [("PUT", "/api/2.0/preview/accounts/access-control/rule-sets",
                                  {"account_id": "acc1", "name": name, "rule_set": {"name": name, "etag": "E1", "grant_rules": [existing, grant]}})])

    def test_a_grant_already_there_is_not_added_twice_and_no_account_id_is_a_plain_error(self):
        grant = {"principals": ["servicePrincipals/app-sp"], "role": "roles/servicePrincipal.user"}
        calls = []

        def api(method, path, body=None):
            calls.append(body)
            return Resp(200)
        setup.allow_builder_run_as(api, lambda path: {"etag": "E", "grant_rules": [grant]}, "acc1", "b", "app-sp")
        self.assertEqual(calls[0]["rule_set"]["grant_rules"], [grant])
        with self.assertRaisesRegex(RuntimeError, "account id"):
            setup.allow_builder_run_as(api, lambda path: {}, "", "b", "app-sp")


if __name__ == "__main__":
    unittest.main()
