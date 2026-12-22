#!/usr/bin/env python3


def explain_target(action):
    return "in_place" if action == "explain" else "genie_panel"


def request_access_plan(api_allows):
    return {"shown": True, "mode": "send" if api_allows else "open_form_new_tab", "copy_sql": "advanced"}
