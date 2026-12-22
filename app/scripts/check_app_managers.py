#!/usr/bin/env python3
"""REQ-556: list principals that hold CAN_MANAGE on an App without being its owner or an inherited admin grant.

  check_app_managers.py --acl <apps permissions json> [--owner NAME]

Exit 0 when none, 1 when any (one line per principal).
"""
import argparse
import json
import sys

MANAGING = {"CAN_MANAGE", "IS_OWNER"}


def unauthorized_managers(acl, owner=""):
    found = []
    for entry in (acl or {}).get("access_control_list", []):
        who = entry.get("user_name") or entry.get("service_principal_name") or entry.get("group_name") or ""
        for perm in entry.get("all_permissions", []):
            if perm.get("permission_level") not in MANAGING or perm.get("inherited"):
                continue
            if who == "admins" or (owner and who == owner) or perm.get("permission_level") == "IS_OWNER":
                continue
            found.append(who)
            break
    return found


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--acl", required=True)
    ap.add_argument("--owner", default="")
    args = ap.parse_args(argv)
    with open(args.acl) as f:
        bad = unauthorized_managers(json.load(f), args.owner)
    for who in bad:
        print("UNAUTHORIZED CAN_MANAGE: " + who)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
