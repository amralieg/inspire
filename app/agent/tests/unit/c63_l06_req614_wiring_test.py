"""REQ-614 wiring pins: the dry-run prune and the hard-linked assets are actually called by the release path."""
import pathlib
import re

RELEASE = pathlib.Path(__file__).resolve().parents[2] / "release"


def test_req614_kinds_rc_prunes_the_dry_run_only_in_dry_run_mode():
    text = (RELEASE / "kinds_rc.sh").read_text(encoding="utf-8")
    line = next((l for l in text.splitlines() if "prune_dry" in l), "")
    assert line, "kinds_rc.sh never calls rc_release.prune_dry"
    assert re.match(r'\s*\[ "\$MODE" != --dry-run \] \|\|', line), line


def test_req614_build_copies_assets_through_the_shared_cache():
    text = (RELEASE / "rc_release.py").read_text(encoding="utf-8")
    body = text.split("def build(", 1)[1]
    assert "copy_assets(args.assets, assets)" in body
    assert "copytree(args.assets" not in body
