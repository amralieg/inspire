#!/usr/bin/env python3


def explain_target(action):
    return "in_place" if action == "explain" else "genie_panel"


def request_access_plan(api_allows):
    return {"shown": True, "mode": "send" if api_allows else "open_form_new_tab", "copy_sql": "advanced"}


def run_identity(install_mode, installer, starter):
    return {"run_as": installer if install_mode == "schema" else starter, "any_app_user_may_start": install_mode == "schema"}


def patch_steps(version):
    return [f"reinstall {version} with INSPIRE_SCHEMA empty", "grant the App service principal Can Query on a Claude chat endpoint"]


def parked(req, freeze_active, parked_with=("REQ-209",)):
    return bool(freeze_active) and req in parked_with


def ai_function(probe_ok):
    return "beta" if probe_ok else "ai_query"


def share_cap(table):
    return None


def missed_tables(business_set, elected):
    return sorted(set(business_set) - set(elected))
