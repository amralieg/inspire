"""REQ-1478 (High): no run starts without a business name (blank refused, typed name wins, padded name trimmed)."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "unit"))
from v168_business_name_test import (  # noqa: E402,F401
    test_a_padded_business_name_reaches_the_run_trimmed,
    test_a_blank_business_name_never_starts_a_run,
)
