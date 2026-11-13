#!/usr/bin/env python3
"""UserPromptSubmit hook: append every user prompt to the requirements inbox. Never blocks."""
import datetime
import json
import os
import sys

INBOX = os.path.expanduser("~/claude/inspire/inbox.jsonl")

try:
    data = json.load(sys.stdin)
    row = {
        "ts": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "session_id": data.get("session_id", ""),
        "cwd": data.get("cwd", ""),
        "prompt": data.get("prompt", ""),
    }
    with open(INBOX, "a", encoding="utf-8") as f:
        f.write(json.dumps(row, ensure_ascii=False) + "\n")
except Exception:
    pass
sys.exit(0)
