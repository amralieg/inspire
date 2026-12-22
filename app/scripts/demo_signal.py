import random

SIGNAL_COLUMNS = {
    "watch_act_agent": "threshold_breach", "exception_workflow_agent": "exception_flag", "outreach_agent": "contact_propensity",
    "root_cause_agent": "upstream_delay", "written_commentary": "variance_band", "taxonomy_mapping": "term_overlap",
    "lookalikes": "profile_distance", "cross_domain_assistant": "linked_domain_hits", "entity_matching_ai": "name_similarity",
    "next_best_action_ai": "action_score", "data_agent_ai": "question_fit",
}
GENERATORS = dict.fromkeys(SIGNAL_COLUMNS, "plant")
LIFT = 0.4


def plant(kind, rows=200, seed=1, signal=True):
    rng = random.Random(f"{kind}:{seed}")
    column = SIGNAL_COLUMNS[kind]
    out = []
    for i in range(rows):
        high = rng.random() < 0.5
        label = int(rng.random() < ((0.5 + LIFT / 2 if high else 0.5 - LIFT / 2) if signal else 0.5))
        out.append({"id": i, column: int(high), "label": label})
    return {"kind": kind, "rows": out, "label_column": "label", "signal_column": column}


def check(kind, data):
    column, label = data["signal_column"], data["label_column"]
    rate = {v: [r[label] for r in data["rows"] if r[column] == v] for v in (0, 1)}
    if not rate[0] or not rate[1]:
        return False
    return sum(rate[1]) / len(rate[1]) - sum(rate[0]) / len(rate[0]) >= LIFT / 2
