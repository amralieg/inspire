import json
import pathlib
import sys

root = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(root / "app" / "scripts"))
import style_variety  # noqa: E402


def _reg(*styles):
    return {"app_styles": [{"id": s} for s in "abcdefghij"], "kinds": [{"id": f"k{i}", "app_style": s} for i, s in enumerate(styles)]}


def test_the_shipped_registry_draws_kinds_in_varied_defined_styles():
    reg = json.load(open(root / style_variety.KINDS))
    assert style_variety.problems(reg) == []


def test_one_fixed_shell_for_every_kind_is_flagged():
    out = style_variety.problems(_reg(*["a"] * 9))
    assert any("only 1 styles" in p for p in out) and any("share limit" in p for p in out)


def test_an_undefined_or_missing_style_is_named_by_kind():
    out = style_variety.problems(_reg("a", "b", "zz", None), min_styles=1, max_share=1)
    assert [p.split(":")[0] for p in out] == ["k2", "k3"]


def test_a_varied_registry_passes():
    assert style_variety.problems(_reg(*"abcdefghabcdefgh")) == []
