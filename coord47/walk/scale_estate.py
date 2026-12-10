#!/usr/bin/env python3.12
"""Runs on serverless (spark.sql in threads): submit with submit_estate.py. REQ-803 scratch estate: 100 schemas x 50 empty Delta tables in inspire_kinds_rc7 (c47_walk_scale_sNNN). Idempotent.
usage: scale_estate.py [--workers 24] [--grants-only] [--drop]   (drop = DROP SCHEMA ... CASCADE for the 100 scratch schemas only)"""
import sys, time, concurrent.futures as cf, threading
CAT, WH = 'inspire_kinds_rc7', '0ece1cdc84e98661'
SPS = ['7332c15d-aa7c-4a22-b18f-86b3d7e1f16f', '2b2934d4-dc9f-4b87-9444-27cc4b82cc01']
DOMAINS = {
 'sales': ['orders', 'customers', 'quotes', 'invoices', 'returns', 'leads', 'opportunities', 'territories', 'pricelists', 'commissions'],
 'hr': ['employees', 'payroll', 'leave', 'recruiting', 'training', 'benefits', 'positions', 'reviews', 'timesheets', 'onboarding'],
 'finance': ['ledger', 'payables', 'receivables', 'budgets', 'assets', 'taxes', 'forecasts', 'journals', 'cashflow', 'accruals'],
 'supply': ['shipments', 'suppliers', 'inventory', 'purchase_orders', 'warehouses', 'carriers', 'receipts', 'transfers', 'lots', 'routes'],
 'marketing': ['campaigns', 'channels', 'audiences', 'emails', 'promotions', 'content', 'events', 'surveys', 'attribution', 'budgets'],
 'support': ['tickets', 'agents', 'queues', 'chats', 'feedback', 'sla', 'articles', 'escalations', 'callbacks', 'surveys'],
 'product': ['catalog', 'features', 'releases', 'bugs', 'roadmap', 'usage', 'experiments', 'pricing', 'bundles', 'reviews'],
 'logistics': ['fleet', 'drivers', 'deliveries', 'trips', 'depots', 'maintenance', 'fuel', 'tracking', 'dispatch', 'claims'],
 'manufacturing': ['workorders', 'machines', 'bom', 'defects', 'shifts', 'materials', 'schedules', 'downtime', 'tooling', 'yields'],
 'procurement': ['contracts', 'rfqs', 'vendors', 'approvals', 'catalogs', 'spend', 'bids', 'requisitions', 'audits', 'ratings'],
 'risk': ['incidents', 'controls', 'exposures', 'audits', 'policies', 'limits', 'scenarios', 'losses', 'kri', 'assessments'],
 'legal': ['cases', 'contracts', 'filings', 'counsel', 'disputes', 'clauses', 'ip', 'hold_notices', 'permits', 'settlements'],
 'it': ['assets', 'incidents', 'changes', 'licenses', 'accounts', 'servers', 'patches', 'requests', 'backups', 'alerts'],
 'facilities': ['buildings', 'rooms', 'leases', 'work_requests', 'utilities', 'visitors', 'parking', 'inspections', 'moves', 'safety'],
 'insurance': ['policies', 'claims', 'premiums', 'underwriting', 'adjusters', 'coverages', 'quotes', 'renewals', 'reserves', 'brokers'],
 'retail': ['stores', 'baskets', 'loyalty', 'pos', 'shelves', 'markdowns', 'footfall', 'tills', 'gift_cards', 'planograms'],
 'energy': ['meters', 'readings', 'outages', 'tariffs', 'grid_assets', 'crews', 'forecasts', 'billing', 'emissions', 'contracts'],
 'health': ['patients', 'visits', 'admissions', 'prescriptions', 'labs', 'wards', 'staff', 'billing', 'referrals', 'devices'],
 'education': ['students', 'courses', 'enrollments', 'grades', 'instructors', 'classrooms', 'exams', 'scholarships', 'attendance', 'alumni'],
 'sustainability': ['emissions', 'targets', 'waste', 'water', 'suppliers', 'certifications', 'energy_use', 'offsets', 'audits', 'initiatives'],
}
KINDS = ['', '_daily', '_history', '_staging', '_summary']
COLS = [('id', 'BIGINT', 'Surrogate key of the record'), ('{e}_code', 'STRING', 'Business code of the {e} record'),
 ('status', 'STRING', 'Current lifecycle status'), ('owner_name', 'STRING', 'Person accountable for the record'),
 ('amount', 'DECIMAL(18,2)', 'Monetary amount in the reporting currency'), ('quantity', 'INT', 'Number of units'),
 ('region', 'STRING', 'Business region the record belongs to'), ('created_at', 'TIMESTAMP', 'When the record was created'),
 ('updated_at', 'TIMESTAMP', 'When the record was last changed'), ('is_active', 'BOOLEAN', 'Whether the record is still in use')]
NAMES = list(DOMAINS)
def schema_domain(i): return NAMES[i % 20]
def schema_name(i): return f'c47_walk_scale_s{i:03d}'
def tables(i):
    ents = DOMAINS[schema_domain(i)]
    return [(f'{e}{k}', e) for e in ents for k in KINDS]
def create_sql(i, t, e):
    n = 5 + (i + len(t)) % 6
    cols = ', '.join(f"`{c.format(e=e.rstrip('s'))}` {ty} COMMENT '{cm.format(e=e)}'" for c, ty, cm in COLS[:n])
    return (f"CREATE TABLE IF NOT EXISTS {CAT}.{schema_name(i)}.{t} ({cols}) USING DELTA "
            f"COMMENT '{schema_domain(i)} domain: {e.replace('_', ' ')} ({t})'")
def sql(stmt, tries=3):
    from pyspark.sql import SparkSession
    sp = SparkSession.builder.getOrCreate()
    for a in range(tries):
        try:
            sp.sql(stmt); return None
        except Exception as ex:
            if a == tries - 1: return str(ex)
        time.sleep(3 * (a + 1))
def main():
    workers = int(sys.argv[sys.argv.index('--workers') + 1]) if '--workers' in sys.argv else 24
    jobs = []
    if '--drop' in sys.argv:
        jobs = [f'DROP SCHEMA IF EXISTS {CAT}.{schema_name(i)} CASCADE' for i in range(100)]
    else:
        sch = [f"CREATE SCHEMA IF NOT EXISTS {CAT}.{schema_name(i)} COMMENT 'REQ-803 scale walk, domain {schema_domain(i)}'" for i in range(100)]
        errs = run(sch, workers)
        jobs = [] if '--grants-only' in sys.argv else [create_sql(i, t, e) for i in range(100) for t, e in tables(i)]
        errs += run(jobs, workers) if jobs else []
        gr = [f'GRANT USE SCHEMA, SELECT, READ METADATA ON SCHEMA {CAT}.{schema_name(i)} TO `{sp}`' for i in range(100) for sp in SPS]
        errs += run(gr, workers)
        print('FAILED', len(errs), errs[:5]); return
    print('FAILED', len(run(jobs, workers)))
def run(stmts, workers):
    done = [0]; errs = []; lock = threading.Lock(); t0 = time.time()
    def one(s):
        e = sql(s)
        with lock:
            done[0] += 1
            if e: errs.append((s[:90], e[:150]))
            if done[0] % 250 == 0: print(f'{done[0]}/{len(stmts)} {time.time()-t0:.0f}s', flush=True)
    with cf.ThreadPoolExecutor(workers) as ex: list(ex.map(one, stmts))
    print(f'batch of {len(stmts)} done in {time.time()-t0:.0f}s, errors {len(errs)}', flush=True)
    return errs
if __name__ == '__main__': main()
