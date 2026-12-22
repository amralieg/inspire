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


AI_KINDS = {"watch-and-act agent": "watch_act", "exception workflow agent": "exception_workflow", "outreach agent": "outreach", "root-cause agent": "root_cause", "written commentary": "commentary", "taxonomy mapping": "taxonomy", "lookalikes": "lookalikes", "cross-domain assistant": "cross_domain"}


def ai_kind(name):
    return AI_KINDS[str(name).strip().lower()]


def probe_workspace(workspace, call, cache):
    if workspace not in cache:
        try:
            cache[workspace] = bool(call())
        except Exception:
            cache[workspace] = False
    return cache[workspace]


STYLES = ["sheet", "ledger", "board", "brief", "console", "atlas", "feed", "matrix", "timeline", "canvas", "deck", "digest"]


def app_style(kind):
    return STYLES[sum(ord(c) for c in str(kind)) % len(STYLES)]


def per_user_offered(source):
    return bool(source.get("row_filters") or source.get("column_masks"))
