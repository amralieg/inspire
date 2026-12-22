import unittest

import support
import test_setup

setup = support.load_setup()
WIZARD_OK = {"envSkipsSetupWizard": True}


class BlockedWithoutStepsTest(unittest.TestCase):
    def run_install(self, record):
        driver = test_setup.DeployedSettingsTest("test_the_app_yaml_is_saved_through_the_workspace_before_the_deploy_copies_it")
        _calls, _deployed, said, error = test_setup.DeployedSettingsTest.deploy(
            driver, [test_setup.WANTED_YAML], defaults=[(200, dict(WIZARD_OK, modelAccess=record))])
        return said, error

    def test_REQ_424_a_blocked_app_that_recorded_no_steps_still_stops_with_the_exact_admin_step(self):
        record = {"state": "checked", "blocked": True, "callable": "", "setup": "enforced", "steps": [], "limited": [],
                  "principal": "SPX", "checkedAt": "2026-12-22T12:00:00.000Z"}
        said, error = self.run_install(record)
        self.assertIsNotNone(error)
        self.assertIn("  1. Grant SPX CAN_QUERY on a chat model endpoint in Serving, or EXECUTE on its system.ai model service.", error)
        self.assertNotIn("model check: ✅", said)


if __name__ == "__main__":
    unittest.main()
