# C47-BUG-02 implement* reds (base b1f0c4d0)

| test | class | evidence | cause |
|---|---|---|---|
| implementWizard :: run count and cost hint follow the cron (backend/test/implementWizard.test.js:750) | REGRESSION, fixed | 2ce89a27f (w36-nodecimals) made costHint use wholeText; quarterly cron printed "about 0 full serverless runs a month" instead of 0.3. Fix in frontend/src/lib/implementWizard.js costHint: counts under 1 keep one decimal. Fail before: `+ 'one preview run now, then about 0 full serverless runs a month ...'`; pass after: 93 pass 0 fail | no-decimals sweep rounded a real count to 0 |
| implementKpiFilter :: KPI line, shown baseline (backend/test/implementKpiFilter.test.js:81) | CONTRADICTION | no-decimals decision, 2ce89a27f; frontend/test/c44NoDecimals.test.mjs:29 asserts formatBaseline(3.456) = '3' (baseline 2.98 now 3); the same commit is why v130UseCase.test.js:62, :260 also red. No REQ cited in the commit; decided by c44NoDecimals | tests assert old two-decimal baseline |
| implementKpiTarget :: card view (:233) 46.5 hours -> 47 hours | CONTRADICTION | same 2ce89a27f / c44NoDecimals | old decimals |
| implementKpiTarget :: formatter (:268) 1,234.5 EUR -> 1,235 EUR | CONTRADICTION | same; c44NoDecimals.test.mjs:21 stakeAmount | old decimals |
| implementKpiTarget :: backend matches exactly as the agent notebook (:126) | ENVIRONMENT | host python3 is 3.6 (walrus SyntaxError); passes with the venv python 3.12 | not product |
| implementRoutes :: submit writes spec then launches (:72, line 87) | CONTRADICTION REQ-628b | d8719c206 backend/lib/jobNames.js JOB_PREFIX 'go/inspire' (legacy 'Inspire AI' still matched); docs/audit/W88_ci.md already ruled this | test expects old prefix |

Note: c44NoDecimals.test.mjs "promptCacheText $0 saved" fails on base independent of this lane (not touched).
