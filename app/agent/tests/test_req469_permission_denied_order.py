"""REQ-469: a refused read of the assets folder must say so; the helper it uses is defined before the code that can call it while loading."""
import ast
import pathlib

LIB = pathlib.Path(__file__).resolve().parents[1] / "agent" / "inspire_lib.py"


def test_permission_denied_helper_is_defined_before_the_assets_class():
    body = ast.parse(LIB.read_text(encoding="utf-8")).body
    line = {n.name: n.lineno for n in body if isinstance(n, (ast.FunctionDef, ast.ClassDef))}
    assert line["implement_is_permission_denied"] < line["InspireAssets"]
