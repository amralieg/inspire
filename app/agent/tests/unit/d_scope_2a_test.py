import json
import os

KINDS = os.path.join(os.path.dirname(__file__), "..", "..", "agent", "app_shell", "kinds.json")
UNSTRUCTURED_ROLE_HINTS = ("document", "image", "audio", "video", "pdf", "file_path", "blob", "volume_file")


def _registry():
    return json.load(open(KINDS, encoding="utf-8"))


def test_d_scope_2a_exactly_twelve_app_styles_and_every_kind_uses_a_defined_one():
    reg = _registry()
    styles = [s["id"] for s in reg["app_styles"]]
    assert len(styles) == 12 and len(set(styles)) == 12
    used = {k["app_style"] for k in reg["kinds"]}
    assert used == set(styles), f"styles never used: {set(styles) - used}; undefined: {used - set(styles)}"
    assert {f["app_style"] for f in reg["families"] if f.get("app_style")} <= set(styles)
    for style in reg["app_styles"]:
        assert style["theme"] and style["lead"], style["id"]


def test_d_scope_2a_unstructured_kinds_are_parked_no_kind_reads_documents_or_files():
    reg = _registry()
    role_ids = [r["id"] for r in reg["roles"]]
    for hint in UNSTRUCTURED_ROLE_HINTS:
        assert not [r for r in role_ids if hint in r], f"role {hint} would make an unstructured kind"
    for kind in reg["kinds"]:
        sig = kind["signature"]
        needed = set(sig.get("roles_all", [])) | set(sig.get("roles_any", []))
        assert needed <= set(role_ids), f"{kind['id']} needs a role the registry does not define"

