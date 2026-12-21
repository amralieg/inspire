"""REQ-185 (audience gets SELECT on App-owned views; waiting page names no service principal): row-named proof. The behaviour is on dev and covered by rc2b_audience_views_test; this file runs those same tests so the row
has a named suite for the serverless proof run."""
from rc2b_audience_views_test import *  # noqa: F401,F403
from rc2b_owner_wording_test import *  # noqa: F401,F403,E402
