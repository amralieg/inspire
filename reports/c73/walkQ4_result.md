# c73 walkQ4 result (REQ-608 R03 at 1280x800 light, serverless my-gcp, scratch App fw7, not reinstalled, no code change)
Fresh Discover run 137931654783392 (TERMINATED SUCCESS), session 1797251653024606708, launched by walk run 595731733949910 (4 tables, plan merge). A 1-table launch (run 300255664118598) stuck at the Links step (Next disabled 10 min per step); cancelled, no product signal recorded.
Review walk run 259764080188766 (laptop 1280x800 light), results folder q4review_20261214T125704Z in the walks workspace folder.
R01_list PASS list opens at 1280x800; 0 console errors, 0 4xx/5xx; run 259764080188766
R02_detail PASS detail opens; 0 console errors, 0 4xx/5xx; run 259764080188766
R03_value BLOCKED no use case in the fresh session offers Calculate value (rowsOfferingCalculate=0): the Discover run already saves a value on every row. Substitute only: Edit value then Keep this number clicked on "Route Support Tickets by Risk" (no Calculate, no write); 0 console errors, 0 4xx/5xx; shot R03_value_laptop_light.png; reload persistence not checked.
Not covered: Calculate value then Keep this number on a row with no saved value (needs a row whose value is cleared, or a Discover path that leaves rows unvalued). Not worked on: product changes, reinstall, dark theme, other viewports.
BLOCKED R03 Calculate value: Discover run values every use case, so no row offers Calculate value
