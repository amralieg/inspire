import re

IP_ACL = re.compile(r"(?i)(?:source )?ip (?:address )?(\d{1,3}(?:\.\d{1,3}){3})?[^.\n]*?(?:blocked|not allowed|rejected|denied)|ip access list|ip acl")
ADDRESS = re.compile(r"\b(\d{1,3}(?:\.\d{1,3}){3})\b")


def classify(error_text):
    if not IP_ACL.search(error_text):
        return None
    found = ADDRESS.search(error_text)
    return {"kind": "ip-acl", "egress_ip": found.group(1) if found else None}


def asks_step(verdict, workspace):
    ip = verdict["egress_ip"] or "<run: curl -s https://checkip.amazonaws.com on the worker>"
    return f"Step 1: add {ip} to the IP access list of {workspace} (a security choice, not done by the agent)."
