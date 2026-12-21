"""REQ-634 (sealed duplicate REQ-1103): the generated App only calls server routes it defines, so every screen loads with data.
Must-keep: the shipped front end and server agree. Must-fail: a planted call with no route is reported missing."""
import re

from gapp_routes_test import front_end_routes, server_text


def _missing(calls, server):
    return sorted(f"{m} {p}" for m, p in calls if not re.search(rf"""\(\s*"{m}"\s*,\s*"{re.escape(p)}"\s*\)|"{re.escape(p)}"\s*:""", server))


def test_req634_req1103_every_generated_app_call_has_a_server_route():
    calls = front_end_routes()
    assert len(calls) > 50
    assert _missing(calls, server_text()) == []


def test_req634_req1103_a_call_with_no_route_is_caught():
    assert _missing({("GET", "no_such_route_planted")}, server_text()) == ["GET no_such_route_planted"]
