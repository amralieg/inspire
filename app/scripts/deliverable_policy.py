#!/usr/bin/env python3
import json


def cache_request(prefix, tail):
    blocks = [{"type": "text", "text": json.dumps(prefix, sort_keys=True), "cache_control": {"type": "ephemeral"}}]
    return blocks + [{"type": "text", "text": t} for t in tail]


def identity_for(action):
    return "app_sp" if action == "run_job" else "user"


INFOGRAPHIC_SECTIONS = ["what", "why", "benefit", "value"]


def infographic_plan(include_in_pdf=None):
    return {"sections": INFOGRAPHIC_SECTIONS, "in_pdf": True if include_in_pdf is None else bool(include_in_pdf)}


def grant_plan(tables, user_can_grant):
    return {t: ("grant" if user_can_grant.get(t) else "request_access") for t in tables}


def profile_tables(selected, all_tables):
    return [t for t in all_tables if t in set(selected)]


THEME_SECTIONS = ["Problem/Opportunity", "Solution", "Benefits", "Value"]


def deck_sections():
    return THEME_SECTIONS + ["Business value disclaimer"]


def formula_visible(step):
    return True


def saved_vs_consultant(run_cost, consultant_cost):
    return {"saved": max(0.0, float(consultant_cost) - float(run_cost)), "consultant": float(consultant_cost)}


def sort_by_value(items):
    return sorted(items, key=lambda i: -float(i.get("value") or 0))


def build_label(results):
    ok = sum(1 for r in results if r == "ok")
    return f"Build {ok} MVP" if ok else "Try again"


def missing_permissions(perms):
    return [p for p in ("create_job", "run_job", "create_app", "run_app") if not perms.get(p)]


def uc_pages(ucs):
    return [{"title": f"{u['id']} {u['name']}", "uc": u["id"]} for u in ucs]


def uc_page_with_projection(uc):
    return {"title": f"{uc['id']} {uc['name']}", "uc": uc["id"], "projection": uc.get("projection")}
