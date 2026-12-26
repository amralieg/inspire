from pathlib import Path


WEB = Path(__file__).parents[2] / "agent" / "app_shell" / "web" / "src"


def test_req065_use_case_dropdown_contains_only_pages_delivered_by_this_app():
    switcher = (WEB / "Switcher.jsx").read_text()
    menu = (WEB / "CaseMenu.jsx").read_text()
    app = (WEB / "App.jsx").read_text()
    assert "siblings" not in switcher
    assert "siblings" not in menu
    assert "siblings" not in app
    assert "switcherMatches(pages, text)" in menu
    assert 'aria-label="Use cases"' in menu
