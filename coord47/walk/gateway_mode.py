#!/usr/bin/env python3
"""REQ-425: print whether Enforce Unity Gateway is on for a workspace profile. Read-only.
usage: gateway_mode.py [profile=my-uae]   exit 0 = enforced, 10 = legacy (not enforced), 2 = unreadable."""
import json, subprocess, sys
p = sys.argv[1] if len(sys.argv) > 1 else "my-uae"
try:
    d = json.loads(subprocess.check_output(["databricks", "workspace-settings-v2", "get-public-workspace-setting",
                                            "enforce_ai_gateway_v3_only", "-p", p, "-o", "json"], text=True, timeout=60))
    on = bool((d.get("effective_boolean_val") or {}).get("value"))
except Exception as e:
    print(f"GATEWAY unreadable profile={p}: {str(e)[:120]}"); sys.exit(2)
print(f"GATEWAY profile={p} enforced={str(on).lower()}"); sys.exit(0 if on else 10)
