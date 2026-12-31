"""REQ-1479 (High): a walk deletes the scratch App it created even when it fails; an App it did not create, or an MVP App, is never deleted."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "scripts", "live_walk", "test"))
from test_owned_cleanup import CreatedAppGuard as TestCreatedAppGuard  # noqa: E402,F401
