| test | class | evidence | cause |
|---|---|---|---|
| app/agent/tests/unit/a05_value_schema_test.py (all) | ENVIRONMENT | `import jsonschema` (line 9) is not in PY_DEPS (.github/workflows/ci.yml:25) nor app/agent/requirements.txt, so CI collection fails with ModuleNotFoundError; local venv has jsonschema 4.26.0 and 60 passed | CI dep list lacked jsonschema; pinned jsonschema==4.26.0 in PY_DEPS (Draft202012Validator needs >=4) |
