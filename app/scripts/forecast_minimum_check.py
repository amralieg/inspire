import ast
import pathlib

_LIB = pathlib.Path(__file__).resolve().parents[1] / "agent" / "agent" / "inspire_lib.py"
_scope = {}
exec(compile(ast.Module(body=[n for n in ast.parse(_LIB.read_text(encoding="utf-8")).body
                              if isinstance(n, ast.FunctionDef) and n.name == "forecast_minimum_refusal"], type_ignores=[]), str(_LIB), "exec"), _scope)
refusal = _scope["forecast_minimum_refusal"]
