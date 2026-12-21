"""REQ-147 (zero-result App publishes with the zero-state panel): row-named proof. The behaviour is on dev and covered by rc13_zero_state_test; this file runs those same tests so the row
has a named suite for the serverless proof run."""
from rc13_zero_state_test import *  # noqa: F401,F403
from rc13_zero_run_test import *  # noqa: F401,F403,E402
