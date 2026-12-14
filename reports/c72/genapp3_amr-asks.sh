#!/usr/bin/env bash
# Needed from Amr: grant the walk SP manager rights on the scratch App so the uninstall walk can run. Denied to the agent (permission change).
databricks apps update-permissions inspire-gen-c70 --profile my-aws --json '{"access_control_list":[{"service_principal_name":"24987b09-1027-4afe-8aef-1f6c66d07383","permission_level":"CAN_MANAGE"}]}'
