# m0866 result (REQ-0866)
Row: Governor 02 directive "At most 6 concurrent walks across all profiles" (ledger line 1177, Medium issue). It is an operating rule for coordinators (how many live walks run at once), not product behaviour. No app, backend, frontend or installer code implements or checks it: grep for concurrent walk limits finds only ledger rows; git log origin/dev --grep REQ-0866 finds no commits. The related cut to 6 walks is REQ-0873 (ledger line 1184), which restates it with a deadline and spreading across profiles.
REQ-0866 NOT-WALKABLE 80ffe7d91 coordinator-process rule; no code site exists to fix, so no fail-first test applies; superseded in practice by REQ-0873. No App, job, alert, dashboard or Genie space created.
DONE 80ffe7d91
