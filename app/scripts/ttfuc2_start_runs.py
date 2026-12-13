#!/usr/bin/env python3
"""Start N Discover runs through the walk App API (same body as upg_seed.mjs). usage: start_runs.py N"""
import sys, json, time, random, urllib.request, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault("DATABRICKS_PROFILE", "my-uae")
import install_sha as I
n = int(sys.argv[1]); tok = I.walk_token(); url = I.db("apps", "get", "inspire-walk-waws", "-o", "json")["url"]
H = {"Authorization": "Bearer " + tok, "Content-Type": "application/json"}
def call(m, p, b=None):
    r = urllib.request.Request(url + p, data=json.dumps(b).encode() if b else None, headers=H, method=m)
    return json.load(urllib.request.urlopen(r, timeout=120))
d = call("GET", "/api/defaults")
T = "samples.bakehouse.sales_transactions,samples.bakehouse.sales_franchises,samples.bakehouse.sales_customers"
for i in range(n):
    s = str(int(time.time()*1000)) + str(random.randint(0, 999999))
    params = {'15_operation': 'Discover Use Cases', '00_business_name': 'Bakery TTFUC', '01_uc_metadata': T, '02_inspire_database': d['inspireDatabase'],
      '03_discovery_type': 'AI Enhanced Discovery', '04_table_election': 'All Tables', '05_use_cases_quality': 'Good', '06_business_domains': '',
      '07_business_priorities': 'Increase Revenue', '08_generation_instructions': '', '09_generation_options': 'PDF Catalog,Excel', '10_strategic_context': '',
      '11_generation_path': '', '12_documents_languages': 'English', '13_generate_genie_code_for': '0', '14_session_id': s, '16_best_of_best_count': ''}
    r = call("POST", "/api/run", {"notebook_path": d["notebookPath"], "params": params, "warehouse_id": d["warehouseId"], "samples_choice": "descriptions"})
    print(json.dumps({"i": i, "session": s, "resp": r})[:400], flush=True)
