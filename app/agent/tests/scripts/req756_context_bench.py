# Databricks notebook source
import json
import re
import statistics
import time

LABEL_OF = {"t": "transactional", "m": "master", "r": "reference", "x": "technical"}
LABEL_RULE = ("Label each table with one letter: t = transactional (one row per business event), m = master (a business entity), "
              "r = reference (a small stable lookup), x = technical (IT or platform infrastructure, logs, metering, staging). "
              "Answer one line per table as name=letter, nothing else.")
GEN_RULE = ("From these tables propose as many distinct, decision-driving business use cases as the data supports. Each is one decision "
            "a named owner takes differently because of the data. Output one JSON object per line and nothing else, "
            'with keys "name", "decision" and "tables" (the list of table names it needs).')


def table_line(t):
    return f"{t['name']} | columns ({len(t['columns'])}): " + ", ".join(f"{n} {ty}" for n, ty in t["columns"])


def label_prompt(tables):
    return LABEL_RULE + "\n\n" + "\n".join(table_line(t) for t in tables)


def generation_prompt(tables):
    return GEN_RULE + "\n\n" + "\n".join(table_line(t) for t in tables)


def parse_labels(text):
    out = {}
    for line in text.splitlines():
        m = re.match(r"\s*([\w.]+)\s*=\s*([tmrx?])\s*$", line)
        if m and m.group(2) in LABEL_OF:
            out[m.group(1)] = m.group(2)
    return out


def business_tables(labels):
    return [n for n, v in labels.items() if v in "tmr"]


def parse_use_cases(text):
    out = []
    for line in text.splitlines():
        line = line.strip()
        if line.startswith("{") and line.endswith("}"):
            try:
                u = json.loads(line)
            except ValueError:
                continue
            if isinstance(u, dict) and isinstance(u.get("tables"), list):
                out.append(u)
    return out


def gold_tables(g):
    out = set(g.get("required_tables") or [])
    for grp in g.get("any_of") or []:
        out |= set(grp)
    for col in g.get("signal_columns") or []:
        out.add(col.split(".")[0])
    return out


def covers(g, u):
    need = set(g.get("required_tables") or [])
    groups = [set(x) for x in g.get("any_of") or []]
    have = set(u.get("tables") or [])
    return need <= have and all(have & grp for grp in groups) and len(have) <= 2 * len(gold_tables(g))


def recall(gold, use_cases):
    owner = {}

    def place(i, seen):
        for j, u in enumerate(use_cases):
            if j in seen or not covers(gold[i], u):
                continue
            seen.add(j)
            if j not in owner or place(owner[j], seen):
                owner[j] = i
                return True
        return False
    for i in range(len(gold)):
        place(i, set())
    hits = [gold[i]["id"] for i in sorted(owner.values())]
    return len(hits), len(gold), hits


def summarize(runs):
    keys = ("first_use_case_s", "total_s", "tokens_in", "tokens_out", "use_cases", "recall")
    return {k: round(statistics.mean(r[k] for r in runs), 3) for k in keys}


def request_body(prompt, max_tokens):
    return {"messages": [{"role": "user", "content": prompt}], "max_tokens": max_tokens,
            "stream": True, "stream_options": {"include_usage": True}}


def delta_text(piece):
    if isinstance(piece, list):
        return "".join(b.get("text", "") for b in piece if isinstance(b, dict) and b.get("type", "text") == "text")
    return piece or ""


def stream_chat(w, endpoint, prompt, max_tokens, on_text=None):
    import requests
    headers = {**w.config.authenticate(), "Content-Type": "application/json"}
    body = request_body(prompt, max_tokens)
    text, usage = "", {}
    with requests.post(f"{w.config.host}/serving-endpoints/{endpoint}/invocations", headers=headers, json=body, stream=True, timeout=900) as r:
        r.raise_for_status()
        for raw in r.iter_lines():
            if not raw or not raw.startswith(b"data:") or raw.endswith(b"[DONE]"):
                continue
            ev = json.loads(raw[5:])
            if ev.get("usage"):
                usage = ev["usage"]
            for ch in ev.get("choices") or []:
                piece = delta_text((ch.get("delta") or {}).get("content"))
                if piece:
                    text += piece
                    if on_text:
                        on_text(text)
    return text, usage.get("prompt_tokens", 0), usage.get("completion_tokens", 0)


def generate(w, endpoint, tables, t0, max_tokens):
    first = [None]

    def watch(text):
        if first[0] is None and parse_use_cases(text):
            first[0] = time.monotonic() - t0
    text, tin, tout = stream_chat(w, endpoint, generation_prompt(tables), max_tokens, watch)
    return parse_use_cases(text), first[0], tin, tout


def run_arm(w, arm, tables, gold, label_ep, gen_ep, max_tokens=8000):
    t0 = time.monotonic()
    tin = tout = 0
    kept = tables
    if arm == "classifier":
        text, a, b = stream_chat(w, label_ep, label_prompt(tables), 4000)
        tin, tout = tin + a, tout + b
        keep = set(business_tables(parse_labels(text)))
        kept = [t for t in tables if t["name"] in keep]
    ucs, first, a, b = generate(w, gen_ep, kept, t0, max_tokens)
    got, total, hits = recall(gold, ucs)
    return {"arm": arm, "tables_in_context": len(kept), "first_use_case_s": first if first is not None else float("nan"),
            "total_s": time.monotonic() - t0, "tokens_in": tin + a, "tokens_out": tout + b,
            "use_cases": len(ucs), "recall": got / total, "hits": hits, "use_case_tables": [u["tables"] for u in ucs]}


def table_name(schema, table, primary):
    return table if primary else f"{schema}.{table}"


def load_tables(spark, schema, primary=True):
    catalog, sch = schema.split(".")
    rows = spark.sql(f"select table_name, column_name, data_type from {catalog}.information_schema.columns "
                     f"where table_schema = '{sch}' order by table_name, ordinal_position").collect()
    by = {}
    for r in rows:
        by.setdefault(table_name(schema, r["table_name"], primary), []).append((r["column_name"], r["data_type"]))
    return [{"name": n, "columns": c} for n, c in by.items()]


def main(schema, gold_json, label_ep, gen_ep, reps, decoys="", max_tokens=8000):
    from databricks.sdk import WorkspaceClient
    w = WorkspaceClient()
    tables = load_tables(spark, schema)
    for d in filter(None, decoys.split(",")):
        tables += load_tables(spark, d, primary=False)
    gold = [e for e in json.loads(gold_json)["entries"] if e.get("required_tables")]
    runs = {"classifier": [], "one_context": []}
    for _ in range(reps):
        for arm in runs:
            runs[arm].append(run_arm(w, arm, tables, gold, label_ep, gen_ep, max_tokens))
    return {"schema": schema, "tables": len(tables), "gold_entries": len(gold), "label_endpoint": label_ep, "gen_endpoint": gen_ep,
            "reps": reps, "decoys": decoys, "max_tokens": max_tokens, "summary": {a: summarize(r) for a, r in runs.items()}, "runs": runs}


if __name__ == "__main__" and "dbutils" in globals():
    dbutils.widgets.text("decoys", "")
    dbutils.widgets.text("max_tokens", "8000")
    out = main(dbutils.widgets.get("schema"), dbutils.widgets.get("gold_json"), dbutils.widgets.get("label_endpoint"),
               dbutils.widgets.get("gen_endpoint"), int(dbutils.widgets.get("reps")), dbutils.widgets.get("decoys"),
               int(dbutils.widgets.get("max_tokens")))
    dbutils.notebook.exit(json.dumps(out))
