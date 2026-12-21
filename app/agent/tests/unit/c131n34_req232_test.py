"""REQ-232: Settings Save on a published per-user App returned 403 because the App identity held no MODIFY on its own settings table.
Re-run under the row's own name: the per-user publish grants SELECT and MODIFY on the Settings companion table only (the result table
stays decisions-only), and uninstall revokes every grant."""
from v164_settings_decisions_test import (  # noqa: F401
    test_a_per_user_app_service_principal_gets_read_and_modify_on_its_settings_table_only,
    test_the_app_service_principal_gets_and_on_uninstall_loses_the_settings_table_grant,
)
