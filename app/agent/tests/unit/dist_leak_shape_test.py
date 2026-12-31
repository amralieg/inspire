"""REQ-071, REQ-1454: the committed pdf.js worker carries no text the CI leak scan reads as a leak.

The worker ships a data string with an email-shaped run (a word, an at sign, a dotted word) and, before REQ-1396, a 19-digit run. The build plugin in
frontend/vite.config.js spells the "@" as the escape \\x40 (same string value), so no email shape is left in the dist file.
Must-fail: the shape is caught by the repo's own scan rules when planted, and the escaped spelling is not.
"""
import pathlib
import re
import sys

APP = pathlib.Path(__file__).resolve().parents[3]  # app/
sys.path.insert(0, str(APP / "scripts"))
import secret_scan  # noqa: E402

WORKERS = sorted((APP / "frontend" / "dist" / "assets").glob("pdf.worker*.js"))


def email_hits(text):
    return [rule for _line, rule in secret_scan.scan_text(text) if rule == "email"]


def test_the_scan_reads_an_email_shape_and_not_its_escaped_spelling():
    planted = "in" + "@" + "kbswfq.pkbgltMlwbaof"  # built from parts: this file holds no email shape itself
    assert email_hits(f"a data string with {planted} inside") == ["email"]
    assert email_hits("a data string with " + planted.replace("@", r"\x40") + " inside") == []
    assert email_hits("me" + "@" + "example.com") == []


def test_the_pdf_worker_has_no_email_shape_and_no_long_digit_run():
    assert WORKERS, "the dist pdf worker is missing"
    for worker in WORKERS:
        text = worker.read_text(encoding="utf-8")
        assert email_hits(text) == [], f"{worker.name} holds an email-shaped run"
        assert not re.search(r"(?<![\d.])\d{17,19}(?![\d.])", text), f"{worker.name} holds a 17-19 digit run"


def test_the_build_plugin_escapes_the_at_sign_of_that_run():
    config = (APP / "frontend" / "vite.config.js").read_text(encoding="utf-8")
    assert "pdfWorkerEmailShape" in config and "\\\\x40" in config
