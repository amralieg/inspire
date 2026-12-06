"""REQ-822: after granting, the installer reads the App service principal's effective privileges and fails naming any that are missing."""
import types
import unittest

import support

setup = support.load_setup()
PLAN = setup._grant_plan("sp-id", "cat", "inspire", set())


def fake_w(drop=(), fail=False):
    held = {}
    for sql in PLAN:
        privileges, rest = sql[len("GRANT "):].split(" ON ", 1)
        kind, name = rest.rsplit(" TO ", 1)[0].split(" ", 1)
        held.setdefault((kind.lower(), name.replace("`", "")), set()).update(p.replace(" ", "_") for p in privileges.split(", "))

    def get_effective(kind, name, principal=None):
        if fail:
            raise RuntimeError("denied")
        privileges = [{"privilege": p} for p in held[(kind, name)] if (name, p) not in drop]
        return {"privilege_assignments": [{"privileges": privileges}]}
    return types.SimpleNamespace(api_client=types.SimpleNamespace(do=lambda method, path, query=None: get_effective(path.split("/")[-2], path.split("/")[-1], query)))


class VerifyGrantsTest(unittest.TestCase):
    def test_complete_grants_pass(self):
        self.assertEqual(setup._missing_privileges(fake_w(), "sp-id", PLAN), [])

    def test_missing_privilege_is_named(self):
        missing = setup._missing_privileges(fake_w(drop={("cat.inspire", "CREATE_MODEL")}), "sp-id", PLAN)
        self.assertEqual(missing, ["CREATE MODEL on schema cat.inspire"])

    def test_unreadable_grants_are_a_failure_not_a_pass(self):
        self.assertTrue(setup._missing_privileges(fake_w(fail=True), "sp-id", PLAN))


if __name__ == "__main__":
    unittest.main()
