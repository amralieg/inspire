"""C65-INSTALL-GRANT: a catalog whose type takes no READ VOLUME still gets every privilege that applies; the install does not stop."""
import unittest

import support
import test_setup as ts

setup = support.load_setup()
NOT_APPLICABLE = Exception("[INVALID_PARAMETER_VALUE.PRIVILEGE_NOT_APPLICABLE_TO_ENTITY] Privilege READ VOLUME is not applicable to this entity")


class GrantEntityTypeTest(unittest.TestCase):
    def grant(self, fail):
        return ts.GrantPlanTest.grant(self, ["fed"], listed=("ops", "fed"), catalog="ops", fail=fail)

    def test_a_catalog_that_refuses_read_volume_is_granted_the_other_five_and_the_install_goes_on(self):
        _, _, executed, said = self.grant({"READ VOLUME ON CATALOG `fed`": NOT_APPLICABLE})
        sent = [q for q, _ in executed if "ON CATALOG `fed` TO `SP`" in q and q.startswith("GRANT USE CATALOG")]
        self.assertEqual(sent[-1], "GRANT USE CATALOG, USE SCHEMA, SELECT, BROWSE, READ METADATA ON CATALOG `fed` TO `SP`")
        self.assertNotIn("Permission Required", said)

    def test_any_other_refusal_still_stops_the_install(self):
        with self.assertRaisesRegex(RuntimeError, "cannot read 1 data catalog"):
            self.grant({"ON CATALOG `fed`": Exception("PERMISSION_DENIED: nope")})
