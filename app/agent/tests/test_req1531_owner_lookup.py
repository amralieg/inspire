"""REQ-1531 (High): an owner the check cannot read refuses by name (never assumed own); a real foreign owner refuses; the build's own owner passes."""
from test_d_c90_03_foreign_page_tables import (  # noqa: F401
    test_foreign_owned_page_table_is_named_and_own_tables_pass,
    test_req_1531_the_owner_lookup_never_assumes_an_owner_and_an_unreadable_one_still_refuses,
)
