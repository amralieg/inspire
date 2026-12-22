import os, sys, tempfile, unittest, zipfile
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import deck_check as D


def deck(path, slides, gif=True):
    with zipfile.ZipFile(path, "w") as z:
        for i, text in enumerate(slides, 1):
            z.writestr("ppt/slides/slide%d.xml" % i, "<p><a:t>%s</a:t></p>" % text)
        if gif:
            z.writestr("ppt/media/walk.gif", b"GIF89a")


GOOD = ["Mission", "Value saved per use case", "Download the generated PDF"]


class ReqAud14(unittest.TestCase):
    def check(self, slides, **kw):
        with tempfile.TemporaryDirectory() as t:
            p = os.path.join(t, "d.pptx")
            deck(p, slides, **kw)
            return D.problems(p)

    def test_a_complete_small_deck_passes(self):
        self.assertEqual(self.check(GOOD), [])

    def test_a_deck_over_twenty_slides_is_flagged(self):
        self.assertEqual(self.check(GOOD + ["x"] * 18), ["deck has 21 slides, the limit is 20"])

    def test_missing_value_slide_gif_and_pdf_link_are_each_flagged(self):
        self.assertEqual(len(self.check(["Mission"], gif=False)), 3)

    def test_a_deck_of_twenty_mb_or_more_is_flagged(self):
        with tempfile.TemporaryDirectory() as t:
            p = os.path.join(t, "d.pptx")
            deck(p, GOOD)
            with zipfile.ZipFile(p, "a") as z:
                z.writestr("ppt/media/big.bin", b"0" * (21 * 1024 * 1024))
            self.assertTrue(any("20 MB" in x for x in D.problems(p)))
