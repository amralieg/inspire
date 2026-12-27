MAX_WALKS = 6
WORKSPACES = 3


def violations(plan, max_walks=MAX_WALKS):
    walks = plan.get("walks", [])
    found = []
    if len(walks) > max_walks:
        found.append(f"{len(walks)} walks, cap is {max_walks}")
    spread = len({w.get("workspace") for w in walks})
    if walks and spread < min(WORKSPACES, len(walks)):
        found.append(f"walks spread over {spread} workspaces, need {min(WORKSPACES, len(walks))}")
    posted = plan.get("posted") or {}
    return found + [f"{k} was not posted" for k in ("burn", "ci_new_failures") if posted.get(k) is None]
