#!/usr/bin/env python3
import json


def cache_request(prefix, tail):
    blocks = [{"type": "text", "text": json.dumps(prefix, sort_keys=True), "cache_control": {"type": "ephemeral"}}]
    return blocks + [{"type": "text", "text": t} for t in tail]


def identity_for(action):
    return "app_sp" if action == "run_job" else "user"
