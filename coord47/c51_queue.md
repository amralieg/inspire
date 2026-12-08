|#|WS|Id|task|branch@SHA|next|pending|
|-|-|-|-|-|-|-|
|1|fix/prompts|FIX-I34-FE/BE/SH/FU, FUNIT34|integ34 reds: FE cause; BE/shell/funit real vs load|integ34@eecda3bc5|clean rerun; split real vs load|544101652191235|
|2|deploywalk|INSTALL-34|install integ34 on rc2g-uae, verify jsBundle|integ34@eecda3bc5|on GO: install_sha.py, then walk|-|
|3|deploywalk|WALK-33|read-only walk, restored integ33|deploywalk@023122672f|walk_suite.py --sha 023122672f|-|
|4|deploywalk|UPG-01|upgrade test v1.6.0 to current|upg31@06516e1|Amr grant script; restart|-|
|5|cuj-a/b/c|A01-A44, CUJ-B/C|re-walk CUJs on live build|cuj-a-w1..w6; cuj-c@c8dfdff|tag jsBundle; gate slots 3; A43 needs script|2495311|
|6|ledger/prompts|S01S/S01L, REQ-178n, B54, B51|READY35 pins awaiting CI or pick|s01s@16b96486,s01l@93b70b71,req178@d79a4c40,B54@4492097d,B51|CI green, then READY35|807663721343709 344960675135274 38947369811227 932296707296281|
|7|cuj-a|A06, A27, A28, A34|modal inert; Monitor fixes|modalinert@e2301ada,monflash@afe2e445,monstop@7fd0676a,arriving@6ec91c7a|re-walk after integ35|-|
|8|prompts|REQ-AUD-01d, fu lanes|flag-gated L1-L4; funit lanes|aud01d_fe@92aa83077,_be@c6738c6b9,moneyround@1b13cac4e,lintbrand@86ad1a1cd|confirm be row; lintbrand refs|-|
|9|cuj-a|A32b|planid2: restamp ids, mine() on session+plan|cujA_planid2@d55ef023|collect 3 backend runs; integ35 row|542071483204613 496940622876449 490586523242594|
|10|cuj-c|F22|one-by-one Mark done sends seen|onebyone_seen@0f980a3cb|CI on runner>=9ae1678; READY35|-|
|11|cuj-a/c|A14, C22|frozen walk; rename manager walk|-|Amr step 4a A14_DRY_OK; Amr Q11|-|
|12|cuj-c|INS-AMR-04/F21, INS-AMR-02/03|use case page; Daily 06:00 UTC schedule|setaside@793119dbe; schedule; cardvalue@549cafe43|after live: rebuild #3, walk /genie; verify schedule|-|
|13|fix|PROBE-AMR-1..3|UI flow probe proof, unreviewed|i34_uiprobe@aa554aad1|send proof via --uifile|-|
|14|cuj-b|BUG-24 (+prov0)|run-value cap|gaps_runtotal_i34@ee9cc9077|fail-before/pass-after; prov0 fold/drop|-|
|15|cuj-b|BUG-22, BUG-21|F2 cost-of-hour; old-run currency|f2hour@0357e883d,curwidget_i33@fcf5cbb2e|grep integ34; verify live|-|
|16|cuj-a|A26, A39-569|match score after Accept; rename CAN_MANAGE|matchscore@7b0dd1a4|match.mjs when live|-|
|17|deploywalk|WALK-B4-F2|duplicate App probe|walk_runcheck_i31@6ac456e3|confirm green after r3|-|
|18|cuj-c|F20|switcher siblings unreadable|siblings@95f255efe|finish WIP; fail-first test|-|
|19|cuj-b|F18/AUD-12|one consultant-cost helper|gaps_effort_i34@4fbef68f8|audit surfaces; fail-first test|-|
|20|fix|UNREAD-5, D-C50-07|rc7 quick check; REQ-821 not started|-|run check; start|-|
|21|deploywalk|REQ-803 r1-r5|perf: classify; re-run scale walk|req803_r1@652450ce,r2@d2132a07,r3@fd353830|r1 rework; r2,r3 READY|666137165248075|
|22|cuj-b|REQ-488/768/489/G18|tint, flat 1M, value labels, runs docs|tint@9db98566a,flat1m@44021b633,valuelabel@036f0de40,runsdocs@a344b7a80|cherry-pick as _i34; prove|-|
|23|prompts|D-C50-12|PDF under 4,000,000 B|pdfsize@f19c6a057|measure; share XObjects if over|-|
|24|cuj-b|D-WSP-01|Arabic RTL REQ-526 re-pin|fu_docnotation@023122672|wait bug15leak 2f15dfc0b|-|
|25|cuj-b|Other GAPS|driverwhy, story_all5, docx_story|driverwhy@fd6856cd|confirm integ34 queue|-|
|26|deploywalk|NOTIFY-01, T-E2E-04..06|no subscribers; MVP uninstall|deploywalk-mvp31@af8a888|notify_audit --fix; coordinator owner|-|
|27|fix|UI510, LEFTOVER|c51 summary; zzDiag WIP; local conflict|fix_ui510@46cb6a221; verify/c49_i32_fx114|summary; drop WIP; resolve|-|
|28|ledger/prompts|REQ-state, C47-PR-01..03|re-derive REQ states|c47-ledger; c47-prompts@2c6da8f|re-key to integ34|-|

PENDING RUNS: 544101652191235=fix/prompts 2495311=cuj-a 542071483204613=cuj-a 496940622876449=cuj-a 490586523242594=cuj-a 666137165248075=deploywalk 807663721343709=ledger 344960675135274=ledger 38947369811227=ledger 932296707296281=ledger
LIVE APP: integ33 023122672f per deploywalk; jsBundle and time not stated; cuj-a/c say eecda3bc5 from 20:13Z.
