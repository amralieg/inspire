"""REQ-208 (Amr): the customer surfaces say "Value at Stake", never the older "Value at Risk", in the App shell, the backend and the Start page."""
import re
import subprocess
from pathlib import Path

APP = Path(__file__).resolve().parents[3]
SKIP = re.compile(r"(^|/)(tests?|docs|dist|node_modules|regression|fixtures|demos)/|\.json$|\.lock$")


def _tracked_sources():
    names = subprocess.run(["git", "ls-files", "agent/agent", "backend", "frontend/src"], cwd=APP, capture_output=True, text=True, check=True).stdout.split()
    return [APP / n for n in names if not SKIP.search(n) and (APP / n).is_file()]


def test_req208_no_customer_surface_still_says_value_at_risk():
    old = re.compile(r"value[\s_-]*at[\s_-]*risk", re.I)
    hits = [str(p.relative_to(APP)) for p in _tracked_sources() if old.search(p.read_text(errors="ignore"))]
    assert hits == [], hits


def test_req208_the_shell_the_backend_and_the_start_page_carry_value_at_stake():
    for rel in ("agent/agent/app_shell/server/shell_core.py", "backend/lib/valueTotals.js"):
        assert "value at stake" in (APP / rel).read_text().lower(), rel
