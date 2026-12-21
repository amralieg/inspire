"""REQ-277 (High): the full Python suite had 9 failures (Lakebase fallback text x5, count noun, one action-sentence source, written-cell
redaction binding, per-part failure reason). Row-named proof: the tests that pin each of those classes, on the real inspire_lib code path.
The full-suite zero-failure claim itself is the serverless python job on the final head.
"""
from v168_plural_text_test import *  # noqa: F401,F403  (count noun: inspire_plural)
from p70_status_plain_test import *  # noqa: F401,F403  (Try again source, plain Lakebase fallback text)
from req300_permission_reason_test import *  # noqa: F401,F403  (App CAN MANAGE denial, per-part failure reason)
from v220_build_honesty_test import *  # noqa: F401,F403  (failure reasons, redaction binding in every namespace)
from v169_one_redaction_test import *  # noqa: F401,F403  (one redaction path, written-cell redaction)
from v198_notebook_assets_out_test import *  # noqa: F401,F403  (notebook size margin that made the suite red)
