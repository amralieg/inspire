import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from walk_ip_acl import classify, asks_step


class IpAcl(unittest.TestCase):
    # REQ-0809: an IP ACL rejection is named as the blocker with the egress IP, and the allow-list change becomes one owner step.
    def test_rejection_is_classified_with_the_ip(self):
        v = classify("403: Source IP address: 203.0.113.7 is blocked by Databricks IP ACL")
        self.assertEqual(v, {"kind": "ip-acl", "egress_ip": "203.0.113.7"})
        self.assertIn("203.0.113.7", asks_step(v, "scratch"))

    def test_other_errors_are_not_classified(self):
        self.assertIsNone(classify("404: warehouse not found"))


if __name__ == "__main__":
    unittest.main()
