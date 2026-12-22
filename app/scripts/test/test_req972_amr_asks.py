import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from amr_asks_guard import violations

APP = "0a1b2c3d-4e5f-6789-abcd-0123456789ab"
CHECK = "databricks service-principals get 42   # principal exists\n"


def test_a_grant_with_no_exact_catalog_or_app_id_is_flagged():
    found = violations(CHECK + "grant the owner access to the catalog")
    assert len(found) == 2


def test_a_grant_naming_catalog_and_app_id_after_a_principal_check_passes():
    assert not violations(CHECK + f"grant USE on catalog `sales_cat` to {APP}")


def test_a_grant_without_a_principal_check_is_flagged():
    assert violations(f"grant USE on catalog `sales_cat` to {APP}")
