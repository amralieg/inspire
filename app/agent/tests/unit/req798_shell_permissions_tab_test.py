import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from v141_app_shell_test import PAGE  # noqa: E402,F401

import shell_core  # noqa: E402


def test_shell_request_page_url_opens_the_permissions_tab():
    url = shell_core.rfa_explorer_url("h.example.com", {"type": "TABLE", "full_name": "main.s.orders"})
    assert url == "https://h.example.com/explore/data/main/s/orders?activeTab=permissions"


def test_shell_volume_link_keeps_the_schema_page_with_the_tab():
    url = shell_core.rfa_explorer_url("https://h.example.com/", {"type": "VOLUME", "full_name": "main.s.v"})
    assert url == "https://h.example.com/explore/data/main/s?activeTab=permissions"
