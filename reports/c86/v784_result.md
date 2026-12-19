# v784 result (REQ-784)
Install attempt 1 (dev 56d14ea0e, run 1100223519696030, my-aws, App inspire-c98-c104w27): FAILED, "Create failed ... reached the maximum limit of 100 apps" although the App exists. Root cause: at the App limit the create call is refused with the limit message, never "already exists", so an existing App was never reused. Fix 0c5151de5 (_app_is_there_at_limit in step_create_app_and_find_sp, the only _create_app site), test test_an_existing_app_is_updated_in_place_when_the_workspace_is_at_its_app_limit fails before, passes after; test_setup 141 OK. Lines src +10/-1, tests +37/-0.
Brief note: the "gap" text (Copy clipboard, scrollable statement box in the permission dialog) belongs to REQ-300/408 (PermissionRequired.jsx), not the REQ-784 bulk-Calculate row; both will be walked if fixtures allow.
Install attempt 2 (build 0c5151de5, tag v1.6.2-rc.9-dry) submitted.
WAITING install2 my-aws install job finishes, then walk784_790 on a finished run
