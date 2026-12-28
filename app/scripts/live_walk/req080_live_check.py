"""REQ-080 live check on serverless SQL: the App's capped count over the 10M-row fixture answers (cap, more) fast."""
import argparse, os, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "..", "agent", "agent", "app_shell", "server"))
import ten_million_fixture as fx
import shell_sql


def check(sql, fqn, limit_seconds):
    started = time.time()
    rows = sql(shell_sql.capped_count(fqn))
    elapsed = time.time() - started
    total, more = shell_sql.counted_total({"total": rows[0][0]})
    ok = (total, more) == (shell_sql.CAPS["count_cap"], True) and elapsed <= limit_seconds
    return ok, total, more, elapsed


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--profile", required=True)
    ap.add_argument("--warehouse", required=True)
    ap.add_argument("--fqn", required=True)
    ap.add_argument("--limit-seconds", type=float, default=30)
    args = ap.parse_args(argv)
    ok, total, more, elapsed = check(fx.api_sql(args.profile, args.warehouse), args.fqn, args.limit_seconds)
    print(f"REQ-080 {'PASS' if ok else 'FAIL'} total={total} more={more} elapsed={elapsed:.1f}s fqn={args.fqn}")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
