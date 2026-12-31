import os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from walk_token import TokenFile


class TokenRefresh(unittest.TestCase):
    # REQ-515: the walk token expires after about an hour; the file must carry a re-minted token and keep every old one for scrubbing.
    def test_refresh_replaces_the_token_and_keeps_all_for_scrubbing(self):
        n = iter(range(10))
        path = os.path.join(tempfile.mkdtemp(), "t")
        tf = TokenFile(lambda: f"tok{next(n)}", path)
        self.assertEqual(open(path).read(), "tok0")
        tf.refresh()
        self.assertEqual(open(path).read(), "tok1")
        self.assertEqual(tf.tokens, ["tok0", "tok1"])
        self.assertEqual(os.stat(path).st_mode & 0o777, 0o600)

    def test_a_failed_mint_keeps_the_last_good_token(self):
        calls = []
        def mint():
            calls.append(1)
            if len(calls) > 1:
                raise OSError("net")
            return "good"
        path = os.path.join(tempfile.mkdtemp(), "t")
        tf = TokenFile(mint, path, every=0.01)
        tf.start()
        import time; time.sleep(0.1); tf.stop()
        self.assertEqual(open(path).read(), "good")


if __name__ == "__main__":
    unittest.main()
