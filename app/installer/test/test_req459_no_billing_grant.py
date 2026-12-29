import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[3]
FILES = [ROOT / "inspire_installer.py", ROOT / "app" / "installer" / "inspire_setup.py", ROOT / "app" / "installer" / "release.py"]
BILLING = re.compile(r"system\.billing|system\.access\.(?:billable|workspaces)|billable_usage|\bBILLING_TABLE\b|usecase-dbus", re.I)


def billing_hits(text):
    return [m.group(0) for m in BILLING.finditer(text)]


class NoBillingGrantAtInstall(unittest.TestCase):
    def test_installer_sources_name_no_billing_table_or_grant(self):
        for f in FILES:
            self.assertTrue(f.exists(), f)
            self.assertEqual(billing_hits(f.read_text(encoding="utf-8")), [], str(f))

    def test_scan_catches_a_planted_billing_grant(self):
        self.assertTrue(billing_hits('run("GRANT SELECT ON TABLE system.billing.usage TO `sp`")'))
        self.assertTrue(billing_hits('"GRANT USE SCHEMA ON SCHEMA system.billing TO"'))

    def test_every_installer_grant_statement_avoids_the_system_billing_schema(self):
        text = (ROOT / "app" / "installer" / "inspire_setup.py").read_text(encoding="utf-8")
        grants = re.findall(r"GRANT [A-Z_ ,]+ ON [A-Z ]*([\w.`]+)", text)
        self.assertFalse([g for g in grants if "billing" in g.lower()])


if __name__ == "__main__":
    unittest.main()
