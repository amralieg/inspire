import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))), "scripts"))

import walk_policy


def test_amr_screen_comments_require_verdict_screenshot_and_unmet_catalog_recheck():
    record = {
        "results": {"1440x900": "PASS", "1280x800": "PASS"},
        "asset_hash_compared": True,
        "pngs_viewed": True,
        "amr_screen_comments": [
            {"text": "Keep the first choice clear", "verdict": "met", "screenshot": "REQ-759-01.png"},
            {"text": "Show why matching is useful", "verdict": "not met", "screenshot": "REQ-759-02.png", "catalog_check": "REQ-759-C02", "rc_rechecked": True},
        ],
    }
    assert walk_policy.walk_state(record) == "DONE"
    assert walk_policy.walk_state({**record, "amr_screen_comments": [{"text": "Missing review"}]}) == "DEV"
    assert walk_policy.walk_state({**record, "amr_screen_comments": [{"text": "Missed", "verdict": "not met", "screenshot": "REQ-759-03.png"}]}) == "DEV"
    assert walk_policy.walk_state({**record, "amr_screen_comments": [{"text": "Missed", "verdict": "not met", "screenshot": "REQ-759-03.png", "catalog_check": "REQ-759-C03", "rc_rechecked": False}]}) == "DEV"
