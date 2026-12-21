"""REQ-271: the full Python suite failed 8 tests (_StructType not iterable in tracking replace_session x5, v163 App re-point and title, v190
progress 0.0%, v195 fan-out step rows). Root cause: FakeSpark read a schema as iterable; the product reads schema.fields. These run those
code paths under the row name, and guard that the fake schema is read through .fields."""
import pytest
from v163_no_legacy_tracking_test import *  # noqa: F401,F403  (the tracking replace_session path, 5 of the 8)
from v190_progress_and_recovery_test import *  # noqa: F401,F403
from v195_live_round2_test import *  # noqa: F401,F403


def test_the_fake_struct_type_is_read_through_fields_not_iterated():
    """Must-keep: .fields and fieldNames() work; must-fail: iterating a StructType raises, as the product code must never do."""
    from _nbload import _honest_types
    types = _honest_types()
    schema = types["StructType"]([types["StructField"]("a"), types["StructField"]("b")])
    assert [f.name for f in schema.fields] == ["a", "b"] and schema.fieldNames() == ["a", "b"]
    with pytest.raises(TypeError):
        list(schema)
