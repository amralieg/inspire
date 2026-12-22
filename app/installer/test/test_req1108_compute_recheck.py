import unittest

import support

setup = support.load_setup()


class ComputeRecheckTest(unittest.TestCase):
    def test_a_compute_that_turned_active_after_the_wait_is_not_a_failure(self):
        seen = []
        get = lambda path: seen.append(path) or {"compute_status": {"state": "ACTIVE"}}
        self.assertTrue(setup.compute_active_now(get, "app1"))
        self.assertEqual(seen, ["/api/2.0/apps/app1"])
        self.assertFalse(setup.compute_active_now(lambda p: {"compute_status": {"state": "STARTING"}}, "app1"))


if __name__ == "__main__":
    unittest.main()
