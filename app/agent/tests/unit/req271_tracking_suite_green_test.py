"""REQ-271 (High): the Python suite has no failures from the tracking, App re-point, progress and fan-out step tests.

Signature: `_StructType not iterable` in tracking replace_session (FakeSpark read schema.fields), the v163 App re-point + title,
v190 progress 0.0% and v195 fan-out step rows. This file names the row and re-runs those guards under their own ids;
the full-suite zero-failure proof is the serverless py run on the head.
"""
import v163_no_legacy_tracking_test as _v163
import v190_progress_and_recovery_test as _v190
import v195_live_round2_test as _v195


def _adopt(module, tag):
    for name, value in vars(module).items():
        if name.startswith("_"):
            continue
        if name.startswith("test_") and callable(value):
            globals()[f"test_req271_{tag}_{name[5:]}"] = value
        elif name not in globals():
            globals()[name] = value  # fixtures and helpers the adopted tests ask for by name


for _module, _tag in ((_v163, "v163"), (_v190, "v190"), (_v195, "v195")):
    _adopt(_module, _tag)
