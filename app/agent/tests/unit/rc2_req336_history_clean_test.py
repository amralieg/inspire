"""REQ-336 (D-SQUASH): the history of the publisher scripts and the leak gate holds no customer name.

Names are kept as hashes, so the names stay out of the repository. The scan is over `git log -p` of the paths the ledger row names.
"""
import hashlib
import os
import pathlib
import re
import subprocess

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[4]
PATHS = ["app/scripts", "app/agent/tests/unit/ledger_leak_gate_test.py"]
# Same hashes as the gold-set check in v130_recall_benchmark_test.py. The override lets a run prove the scan fires on a word that is present.
BANNED = {"a8c05092f80a979f", "cea322699451e503", "9d998215870ac377"}
if os.environ.get("REQ336_EXTRA_BANNED_WORD"):
    BANNED = BANNED | {hashlib.sha256(os.environ["REQ336_EXTRA_BANNED_WORD"].encode()).hexdigest()[:16]}


def word_hashes(text):
    return {hashlib.sha256(w.encode()).hexdigest()[:16] for w in re.findall(r"[a-z]+", text.lower())}


def history():
    out = subprocess.run(["git", "-C", str(ROOT), "log", "-p", "HEAD", "--", *PATHS], capture_output=True, text=True)
    if out.returncode:
        pytest.skip("no git history here")
    return out.stdout


def test_publisher_and_leak_gate_history_holds_no_customer_name():
    text = history()
    assert text, "the scan read no history"
    assert not BANNED & word_hashes(text)
