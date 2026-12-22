"""REQ-1114: the installer tests' `requests` stand-in has the full exception hierarchy and every verb the setup module calls.

Must-keep: support.requests_stub() passes the check. Planted: a copy of the stub with ConnectTimeout and the verbs removed (the state before the fix) is caught.
"""
import unittest

import support

VERBS = ("get", "post", "put", "patch", "delete")


def stand_in_problems(requests):
    ex, problems = requests.exceptions, []
    for name in ("RequestException", "HTTPError", "ConnectionError", "Timeout", "ConnectTimeout", "ReadTimeout"):
        if not hasattr(ex, name):
            problems.append(f"missing exceptions.{name}")
    if not problems:
        if not issubclass(ex.ConnectTimeout, ex.ConnectionError) or not issubclass(ex.ConnectTimeout, ex.Timeout):
            problems.append("ConnectTimeout is not both a ConnectionError and a Timeout")
        if not issubclass(ex.HTTPError, ex.RequestException):
            problems.append("HTTPError is not a RequestException")
    problems += [f"missing verb {v}" for v in VERBS if not callable(getattr(requests, v, None))]
    return problems


class Req1114(unittest.TestCase):
    def test_the_real_stand_in_has_the_tree_and_the_verbs(self):
        self.assertEqual(stand_in_problems(support.requests_stub()), [])

    def test_planted_stand_in_without_connect_timeout_and_verbs_is_caught(self):
        broken = support.requests_stub()
        del broken.exceptions.ConnectTimeout
        for v in VERBS:
            delattr(broken, v)
        problems = stand_in_problems(broken)
        self.assertIn("missing exceptions.ConnectTimeout", problems)
        self.assertIn("missing verb post", problems)


if __name__ == "__main__":
    unittest.main()
