// Single source of truth for the rc.7 live walk. One row per REQ (67 rows).
// app: 'inspire' = the installed Inspire App (tabs 01 Home..06 Run)
//      'mvp'     = a built MVP App (needs --mvp URL)
//      'cli'     = evidence taken from Databricks CLI / git / gh, not the browser
// steps: ['tab',label] ['click',label] ['see',text] ['notSee',text] ['shot',name]
//        ['size',w,h] ['custom',name,arg] ['wait',ms] ['manual',text] ['cli',command]
//        ['write',step] (runs only with --write; read-only runs mark it BLOCKED-READONLY)
// Labels are the rc.6 probe text where verified (marked in walk_plan.md); the rest are
// drawn from the dev source and the ledger and must be confirmed on the first rc.7 walk.

export const GROUPS = {
  G1: { name: 'Forecast MVP (MVP-A)', runner: 'R2', waitsFor: 'MVP-A published', source: 'samples.nyctaxi.trips, 21,932 rows, pickups 2016-01-01 to 2016-02-29. Use case: hourly pickups by zip, forecast contract, Genie Agent on, daily schedule.' },
  G2: { name: 'Entity-matching MVP (MVP-B)', runner: 'R2', waitsFor: 'MVP-B published', source: 'inspire_kinds.airline_e2e_rc4.pax_profile, 5,000 rows, 4,991 distinct name+DOB (9 duplicate identities). Use case: duplicate passenger profiles.' },
  G3: { name: 'Two-currency and scoped MVP (MVP-C)', runner: 'R3a', waitsFor: 'MVP-C published', source: 'amrali_semunity.inspire_t1_retail_bank.transactions (currency USD/AED/INR/..., amount_aed) for money; inspire_kinds.walk_rc7.walk_multibrand_sales (created, 3,333 rows) scoped to brand = Golden Crumbs (76 rows).' },
  G4: { name: 'Wizard and Discover run (MVP-D)', runner: 'R1', waitsFor: 'none for the wizard; MVP-D published for its Review rows', source: 'Discover run "walk-rc7" over samples.bakehouse (sales_transactions, sales_franchises, sales_customers), samples.nyctaxi.trips, and the G2/G3 sources; strategy pasted with Pillar, Goal, Objective, Priority. MVP-D = one bakehouse use case, sibling of MVP-A for the dropdown.' },
  G5: { name: 'MVP shell and tour (on MVP-A and MVP-D)', runner: 'R3b', waitsFor: 'MVP-A and MVP-D published', source: 'Built MVP-A and MVP-D (siblings).' },
  G6: { name: 'Genie (on MVP-A)', runner: 'R3b', waitsFor: 'MVP-A published', source: 'Built MVP-A with Ask Genie on.' },
  G7: { name: 'Access (test schema with grants withheld)', runner: 'R3a', waitsFor: 'none; uses inspire_kinds.walk_rc7_access.walk_denied (created, no grants)', source: 'inspire_kinds.walk_rc7_access.walk_denied (48 rows, no grants). Grant and revoke steps are live-lane writes.' },
  G8: { name: 'Vibes and target (on MVP-B)', runner: 'R3b', waitsFor: 'MVP-B published', source: 'Built MVP-B. Write steps: vibe edits, rebuild, target save.' },
  G9: { name: 'CLI and CI evidence', runner: 'R1', waitsFor: 'none (no browser)', source: 'No browser. Commands run from a shell with the my-uae profile, gh, and git.' },
  G10: { name: 'Mode sweep (MVP-A, MVP-B, MVP-C)', runner: 'R3b', waitsFor: 'MVP-A, MVP-B, MVP-C published', source: 'Built MVPs. Each mode of the App walked once.' },
  G12: { name: 'Per-user access on Fast pages (Lakebase) MVP (MVP-E, two identities)', runner: 'R3a', waitsFor: 'MVP-E published, submitted with the other builds; rc.7 must carry lane P per-user Lakebase work', source: 'MVP-E reads inspire_kinds.walk_rc7_access.walk_user_sales (copy with a row filter). Identity A = my-uae profile, identity B = --profile2 (NOT-RUN until Amr provides a second user). Mapping rows and login step in test_data.md.' },
  G11: { name: 'Strategy and documents (Discover run walk-rc7)', runner: 'R1', waitsFor: 'Discover run walk-rc7 finished', source: 'G4 run with a 4-level strategy (default levels Pillar, Goal, Objective, Priority).' },
};

// What the walking agent checks in each row's screenshots and page text. Actions that change
// state are write steps and are run by the live lane first.
export const LOOK = {
  'REQ-004': 'Measure step: a rule input is visible. MVP-D Review header shows a money total and the rule name.',
  'REQ-005': 'Work screenshot after the merge: every row shows its action names in page text.',
  'REQ-008': 'Work screenshot: "Clear my queue" and "Mark all as done" visible; after use, queue count text changes.',
  'REQ-012': 'Top-filter grouping chip text equals the grouping picked in the wizard for MVP-A (pickups by zone).',
  'REQ-014': 'Tour screenshots: each stop names a box or side panel on the page; no stop uses internal terms.',
  'REQ-017': 'Header screenshot: exactly one title, one question line, one meta line.',
  'REQ-018': 'Tour text: each stop has "what to do", "where to start" and "how to track" wording in the build\'s business terms.',
  'REQ-019': 'Card screenshot: "Open MVP", "Open App" and "Open Dashboard" present. After each click, the new page shows no error text.',
  'REQ-021': 'Data step screenshot: walk_multibrand_sales with a row filter brand = Golden Crumbs; the column list shows fewer than the 11 source columns.',
  'REQ-022': 'CLI export: a WHERE line with Golden Crumbs and a SELECT list of only the chosen columns. MVP-C result count text equals 76.',
  'REQ-023': 'After rename: the Build title shows the new name; no old name in the App title.',
  'REQ-026': 'Start card screenshot: a count, a progress spinner element, and a "Go to Build" button.',
  'REQ-028': 'Genie answer screenshots: each answer is one sentence plus a table element.',
  'REQ-029': 'After "fix this": option buttons visible; after confirm, the row status text reads done.',
  'REQ-030': 'Page header or view name changes after a next-step chip click.',
  'REQ-037': 'Wizard screenshot: refusal text shows before Build is enabled; no job link appears.',
  'REQ-038': 'Wizard or Start screenshot: one sentence says copy the table (CREATE TABLE AS SELECT); no "Grant" button text.',
  'REQ-039': 'CLI: /api/defaults returns envSkipsSetupWizard true; the App URL returns 200 and its page text has no 502.',
  'REQ-040': 'Waiting page: "waiting for access", an owner line, a reason line and a "Check again" button.',
  'REQ-041': 'Refusal card: one plain sentence; GRANT and PERMISSION_DENIED appear only inside Details; no email address in text.',
  'REQ-042': 'After Check again: refusal text gone; no Build button beside a refusal.',
  'REQ-043': 'Genie panel: three answers in page text, none an error.',
  'REQ-044': 'Genie-off text: one plain sentence; no UUID or Python path (noUuidOrPyPath check passes).',
  'REQ-045': 'Table view: a "Loyalty tier" column header is present.',
  'REQ-046': 'Build result: "published" text and a list item naming the unmet ask.',
  'REQ-047': 'Nav screenshot: "Performance" is not in the nav; its URL shows no page.',
  'REQ-048': 'Runs screenshot: the scheduled run shows succeeded and a duration within the budget printed on the page.',
  'REQ-049': 'Nav shows Impact, Feedback and Reported issues; after submit, the Build page lists the new report.',
  'REQ-050': 'Work screenshot: a search input; after typing one passenger name, the row count text drops.',
  'REQ-052': 'Work after merge and unmerge: both rows still show their action names.',
  'REQ-057': 'Closed row: only a "Reopen" action in that row.',
  'REQ-058': 'Each tab screenshot: overdue rows first, dates ascending.',
  'REQ-061': 'Settings screenshot: the gap line text changed; no error or 502 text.',
  'REQ-062': 'Work after rebuild: row count above 0 and action names present.',
  'REQ-064': 'Top bar and Work column filter show the same selected choice in both screenshots.',
  'REQ-065': 'Dropdown screenshot lists MVP-A, MVP-B, MVP-C and MVP-D.',
  'REQ-067': 'Money screenshot: AED and USD in separate tiles; Genie AED total text equals the KPI AED total text.',
  'REQ-069': 'Shell grep: "Fix this" and "Settings Views" match on origin/dev; Settings page shows Views; a Work row shows a Fix-this action.',
  'REQ-070': 'CI output: latest dev run conclusion is success with 0 failures.',
  'REQ-072': 'One screenshot per mode: mode title visible, no error text. Table shows 20+ column headers. RTL page has dir="rtl".',
  'REQ-075': 'Review screenshot: a filter per level (Pillar, Goal, Objective, Priority); after one pick, the list count text drops.',
  'REQ-076': 'Excel header row contains Pillar, Goal, Objective and Priority; each row has a value in those columns.',
  'REQ-077': 'Run log: both timings recorded (with and without documents); each Create button produces a download link.',
  'REQ-060b': 'MVP-E Work and Genie screenshots: identity A shows 76 Golden Crumbs rows and no Sugar Shack row; identity B shows 58 Sugar Shack rows and no Golden Crumbs row; Genie totals equal each identity\'s count. Wizard Storage line shows Fast pages (Lakebase) for per-user access.',
  'REQ-078': 'Start, Review and MVP screenshots show a value figure and a "Build next" path with an estimated value.',
  'REQ-085': 'Demo and MVP My work: open both demos; no 404. My work needs a built demo MVP (none listed on nyctaxi or tpcds).',
  'REQ-079': 'After the MVP-A submit: the job tags include the asset tags (App, dashboard, Genie space, alert) with the use case and version; the logfood report returns counts and DBUs for this workspace, per account.',
};
const R = (req, group, app, title, steps, slug, extra = {}) => ({
  req: `REQ-${req}`, group, app, title, steps, slug, ...extra,
});
const W = (step) => ['write', step];

export const ROWS = [
  // ---- G4 wizard and Discover run ----
  R('001', 'G4', 'inspire', 'Wizard: one decision per step', [
    ['tab', 'Review'], ['wait', 4000], ['click', 'Start use case MVP'], ['wait', 4000], ['custom', 'openWizard'], ['see', 'What to deliver'], ['custom', 'wizardSteps'], ['shot', 'wizard_all_steps'], ['size', 1280, 800], ['shot', 'wizard_1280'],
  ], 'wizard_one_decision'),
  R('002', 'G4', 'inspire', 'Wizard: step order (What to deliver first; Data and results; App pages with Where it lives)', [
    ['tab', 'Review'], ['wait', 4000], ['click', 'Start use case MVP'], ['wait', 4000], ['custom', 'openWizard'], ['see', 'What to deliver'], ['custom', 'wizardOrder', 'deliver-first'], ['shot', 'wizard_order'],
  ], 'wizard_order'),
  R('003', 'G4', 'inspire', 'Review & build: vibes visible without page scroll, options list scrolls', [
    ['tab', 'Review'], ['wait', 4000], ['click', 'Start use case MVP'], ['wait', 4000], ['custom', 'openWizard'], ['see', 'What to deliver'], ['custom', 'nextUntil', 'Anything else Genie should build in'], ['size', 1280, 800], ['custom', 'vibesAboveFold'], ['shot', 'review_build_fold'],
  ], 'review_build_vibes'),
  R('004', 'G4', 'inspire', 'Measure step: set a rule for money at stake; MVP-D shows its totals', [
    ['tab', 'Review'], ['wait', 4000], ['click', 'Start use case MVP'], ['wait', 4000], ['custom', 'openWizard'], ['see', 'What to deliver'], ['custom', 'nextUntil', 'Money at stake'], ['see', 'Money at stake'], ['shot', 'measure_step'],
    W(['manual', 'Enter one rule (e.g. unit price x quantity). Build MVP-D. Open its Review header and compare the totals with the rule.']),
  ], 'measure_rule', { write: true }),
  R('009', 'G4', 'inspire', 'Wizard: What to deliver and Where it lives are separate steps', [
    ['tab', 'Review'], ['wait', 4000], ['click', 'Start use case MVP'], ['wait', 4000], ['custom', 'openWizard'], ['see', 'What to deliver'], ['see', 'What to deliver'], ['see', 'Where it lives'], ['shot', 'deliver_vs_where'],
  ], 'deliver_where_split'),
  R('010', 'G4', 'inspire', 'Storage labels: Fast pages (Lakebase) and Delta, with the why', [
    ['tab', 'Review'], ['wait', 4000], ['click', 'Start use case MVP'], ['wait', 4000], ['custom', 'openWizard'], ['see', 'What to deliver'], ['custom', 'nextUntil', 'Fast pages'], ['see', 'Fast pages (Lakebase)'], ['see', 'Delta'], ['see', 'recommended'], ['shot', 'storage_labels'],
  ], 'storage_labels'),
  R('060', 'G4', 'inspire', 'Per-user access pre-selects Fast pages (Lakebase)', [
    ['tab', 'Review'], ['wait', 4000], ['click', 'Start use case MVP'], ['wait', 4000], ['custom', 'openWizard'], ['see', 'What to deliver'], ['custom', 'nextUntil', 'Fast pages'], ['custom', 'clickContaining', 'Sensitive data'], ['custom', 'checkedRadio', 'Fast pages'], ['shot', 'per_user_default'],
  ], 'per_user_lakebase_default'),
  R('019', 'G4', 'inspire', 'Use case card: Open MVP and a link to each built asset', [
    ['tab', 'Review'], ['see', 'Open MVP'], ['see', 'Open App'], ['shot', 'card_links'],
    ['manual', 'Precondition: an MVP built with Dashboard checked in the wizard. If no card shows Open Dashboard, mark NOT-RUN with that reason; do not fail the row. Click each link once; each must open its page (external browser for Amr, Cursor browser for tests only).'],
  ], 'card_links'),
  R('020', 'G4', 'inspire', 'Archive and unarchive a use case; Active and Archived on the left', [
    ['tab', 'Review'], ['see', 'Active'], ['see', 'Archived'],
    ['click', 'Archive use case'], ['click', 'Archived'], ['click', 'Unarchive use case'], ['click', 'Active'], ['shot', 'archive_cycle'],
  ], 'archive_cycle'),
  R('021', 'G3', 'inspire', 'Data selection: per-table column filter and row filter (2 steps)', [
    ['tab', 'Review'], ['wait', 4000], ['click', 'Start use case MVP'], ['wait', 4000], ['custom', 'openWizard'], ['see', 'What to deliver'], ['click', 'Data'], ['see', 'Columns'], ['see', 'Rows'], ['shot', 'data_filters'],
    ['manual', 'Scope walk_multibrand_sales to brand = Golden Crumbs (76 rows) and keep the column list short. Confirm the scope shows in the Data step.'],
  ], 'data_scope_wizard'),
  R('022', 'G3', 'cli', 'MVP build uses only the selected columns and rows', [
    ['cli', 'databricks workspace export <MVP-C notebook path> --profile my-uae > /tmp/kw/mvp_c_notebook.py; grep -n "WHERE\\|brand\\|Golden Crumbs" /tmp/kw/mvp_c_notebook.py'],
    ['manual', 'Expect a WHERE on brand = Golden Crumbs and only the chosen columns in the SELECT. The MVP-C result count must equal 76 transactions in the source (sum of Golden Crumbs in the CTAS).'],
  ], 'mvp_sql_scope'),
  R('023', 'G4', 'inspire', 'Rename a use case; Inspire follows the name', [
    ['tab', 'Review'], ['clickPrefix', 'Rename'], ['shot', 'rename_editor'],
    ['manual', 'Precondition: rc.5 or later (the pencil "Rename <use case>" is on every card). Type a new name and save. Then check the App title, PDF, deck and Genie code show the new name.'],
    W(['manual', 'Save the new name, then reopen the Build wizard for the same use case and run check dialogTitleIs with the NEW name in WALK_063_EXPECTED_NAME.']),
    ['shot', 'rename_use_case'],
  ], 'rename_use_case'),
  R('063', 'G4', 'inspire', 'App title equals the use case name on the Build page', [
    ['tab', 'Review'], ['wait', 4000], ['click', 'Start use case MVP'], ['wait', 4000], ['custom', 'openWizard'], ['see', 'What to deliver'],
    ['custom', 'dialogTitleIs', process.env.WALK_063_EXPECTED_NAME || ''], ['shot', 'build_title'],
  ], 'build_title_matches'),
  R('024', 'G3', 'mvp', 'Value at stake and saved on each use case card (highlighted)', [
    ['tab', 'Review'], ['see', 'at stake'], ['see', 'saved'], ['shot', 'card_value'],
  ], 'card_value_stake_saved'),
  R('025', 'G3', 'mvp', 'Run total at stake and saved across its MVPs', [
    ['tab', 'Review'], ['see', 'at stake'], ['shot', 'run_totals'],
  ], 'run_totals'),
  R('026', 'G4', 'inspire', 'Start page run card: MVPs running, spinner while building, Go to Build', [
    ['tab', 'Start'], ['see', 'Go to Build'], ['shot', 'run_card'], ['manual', 'While a build runs: count shows and a spinner is visible on the card.'],
  ], 'start_run_card'),
  R('027', 'G4', 'inspire', 'Start page overall total across runs (latest run per business)', [
    ['tab', 'Start'], ['see', 'Across all runs'], ['see', 'at stake'], ['shot', 'start_overall_banner'],
  ], 'start_overall_total'),

  // ---- Shell and tour (G5) on MVP-A and MVP-D ----
  R('005', 'G2', 'mvp', 'Merging groups keeps row actions (n06_u02 class)', [
    ['click', 'Work'], ['see', 'Merge'], ['manual', 'Merge two groups on Work; row actions must still show on every row (Block/Keep/Merge per the App).'], ['shot', 'merge_row_actions'],
  ], 'merge_keeps_row_actions', { write: true }),
  R('008', 'G2', 'mvp', 'Work: row-level and bulk actions (Clear my queue, Mark all as done)', [
    ['click', 'Work'], ['see', 'Clear my queue'], ['see', 'Mark all as done'], ['shot', 'work_bulk_actions'],
  ], 'work_bulk_actions', { write: true }),
  R('011', 'G5', 'mvp', 'Use cases dropdown next to user name lists and switches', [
    ['click', 'MVP-A'], ['custom', 'dropdownNamed', 'use case'], ['click', 'MVP-D'], ['shot', 'usecase_switch'],
  ], 'usecase_dropdown'),
  R('012', 'G5', 'mvp', 'Top filters show the Work grouping and the wizard grouping', [
    ['click', 'Work'], ['see', 'Group'], ['shot', 'grouping_chip'], ['manual', 'The chip matches the grouping picked in the wizard (MVP-A: pickups by zone).'],
  ], 'grouping_chip'),
  R('013', 'G5', 'mvp', 'Settings > Measurement shows how to measure, target and calculation', [
    ['click', 'Settings'], ['see', 'Measurement'], ['see', 'Target'], ['see', 'calculated'], ['shot', 'settings_measurement'],
  ], 'settings_measurement'),
  R('014', 'G5', 'mvp', 'Tour explains every box and choice in business words', [
    ['click', 'Tour'], ['see', 'Next'], ['shot', 'tour_start'], ['manual', 'Walk every stop; each box and side-panel choice is covered, in the business terms of the build.'],
  ], 'tour_coverage'),
  R('015', 'G5', 'mvp', 'Help icon on every section; click shows that section tour', [
    ['size', 1280, 800], ['custom', 'helpIconsPerSection'], ['shot', 'section_help_icons'],
  ], 'section_help_icon'),
  R('016', 'G5', 'mvp', 'Tour icon next to the user name, always present', [
    ['size', 1280, 800], ['custom', 'tourIconNearUser'], ['shot', 'tour_icon'],
  ], 'tour_icon_header'),
  R('017', 'G5', 'mvp', 'MVP page simplified: one title, one question, one meta line', [
    ['size', 1280, 800], ['shot', 'mvp_header'], ['manual', 'Count the header lines: one title, one question, one meta line.'],
  ], 'mvp_header_simple'),
  R('018', 'G5', 'mvp', 'Tour in the business terms of the build', [
    ['click', 'Tour'], ['shot', 'tour_terms'], ['manual', 'Read every stop; no internal names; each stop says what to do, where to start and how to track.'],
  ], 'tour_business_terms'),
  R('049', 'G5', 'mvp', 'Impact, Feedback and Reported issues in the App nav; Report an issue opens a feedback surface', [
    ['see', 'Impact'], ['see', 'Feedback'], ['see', 'Reported issues'], ['click', 'Report an issue'], ['shot', 'nav_impact_feedback'],
    W(['manual', 'Submit a test report; it must appear on the Build page.']),
  ], 'nav_impact_feedback', { write: true }),
  R('050', 'G2', 'mvp', 'Work list has a search box that filters rows', [
    ['click', 'Work'], ['custom', 'searchBox'], ['shot', 'work_search'],
    W(['manual', 'Type one passenger name; only matching rows remain.']),
  ], 'work_search'),
  R('054', 'G5', 'mvp', 'Disabled Save buttons say what is missing', [
    ['click', 'Scenarios'], ['see', 'Save the scenario'], ['custom', 'disabledHasReason'], ['shot', 'save_disabled_reason'],
  ], 'save_disabled_reason'),
  R('055', 'G5', 'mvp', 'Header does not wrap at 1280 px', [
    ['size', 1280, 800], ['custom', 'headerOneLine'], ['shot', 'header_1280'],
  ], 'header_1280_one_line'),
  R('059', 'G5', 'mvp', 'No internal jargon in customer copy', [
    ['custom', 'noJargon'], ['click', 'Settings'], ['custom', 'noJargon'], ['shot', 'jargon_scan'],
  ], 'no_internal_jargon'),
  R('064', 'G5', 'mvp', 'Same-label filters share one state (top bar and Work column)', [
    ['click', 'Work'], ['manual', 'Set a filter in the top bar; the Work column filter must show the same choice, and the reverse.'], ['shot', 'filter_shared_state'],
  ], 'filter_shared_state'),
  R('065', 'G5', 'mvp', 'Use cases dropdown lists every delivered use case of the business', [
    ['click', 'MVP-A'], ['custom', 'dropdownNamed', 'use case'], ['shot', 'dropdown_siblings'],
    ['manual', 'Expect MVP-A, MVP-B, MVP-C and MVP-D (all four siblings of one business) with no build of its own.'],
  ], 'dropdown_siblings'),
  R('066', 'G9', 'mvp', 'Main JS bundle under 1,300,000 bytes with at least 50 KB margin', [
    ['custom', 'bundleSize'], ['shot', 'bundle_size'],
  ], 'bundle_margin'),
  R('068', 'G5', 'mvp', 'Measurement text uses business words, no raw column ids', [
    ['click', 'Settings'], ['custom', 'noSnakeCaseIds'], ['shot', 'measurement_words'],
  ], 'measurement_business_words'),
  R('069', 'G9', 'mvp', 'Cursor work on dev and live: Work tabs, filter choices, Settings Views, Fix-this links, Genie page checks, page naming', [
    ['cli', 'git -C <MAC_HOME>/Documents/projects/inspire grep -n "Fix this\\|Settings Views\\|page None" origin/dev -- app/'],
    ['click', 'Settings'], ['see', 'Views'], ['shot', 'settings_views'], ['manual', 'Fix-this link on a Work row opens its action; the dashboard page name is not None.'],
  ], 'cursor_port_features'),

  // ---- Entity matching (G2) on MVP-B ----
  R('051', 'G2', 'mvp', 'Entity-matching pages use Merge and Keep separate, never Block, Investigate or Not a ring', [
    ['click', 'Work'], ['notSee', 'Block'], ['notSee', 'Investigate'], ['notSee', 'Not a ring'], ['see', 'Merge'], ['see', 'Keep separate'], ['shot', 'matching_words'],
  ], 'matching_words'),
  R('052', 'G2', 'mvp', 'Entity matching: merge, unmerge and group actions', [
    ['click', 'Work'], ['see', 'Merge'], ['see', 'Unmerge'], ['see', 'Group'],
    W(['manual', 'Merge two passenger profiles; unmerge them; row actions stay on both rows.']), ['shot', 'merge_unmerge'],
  ], 'merge_unmerge', { write: true }),
  R('056', 'G2', 'mvp', 'A row with no label never shows its raw record id in sentences', [
    ['click', 'Work'], ['custom', 'noRawIdInSentences'], ['shot', 'top_record_sentence'],
  ], 'no_raw_id_in_sentence'),
  R('057', 'G2', 'mvp', 'Closed records in Everything: only Reopen', [
    ['click', 'Work'], ['manual', 'Find one closed row under Everything; only Reopen is offered.'], ['shot', 'closed_row'],
  ], 'closed_row_reopen_only'),
  R('058', 'G2', 'mvp', 'Overdue items stay sorted due-first on every tab', [
    ['click', 'Work'], ['see', 'Overdue'], ['manual', 'Open each tab with overdue items; order is due-first.'], ['shot', 'overdue_order'],
  ], 'overdue_due_first'),
  R('062', 'G2', 'mvp', 'A rebuild never drops the decision list', [
    ['click', 'Work'], ['manual', 'Record the row count and actions before a rebuild.'],
    W(['manual', 'Rebuild MVP-B; Work has rows and actions afterwards.']), ['shot', 'after_rebuild'],
  ], 'rebuild_keeps_decisions', { write: true }),

  // ---- Genie (G6) on MVP-A ----
  R('028', 'G6', 'mvp', 'Genie: very short, specific answers; tables as tables', [
    ['click', 'Ask Genie'], ['manual', 'Ask three sample questions; each answer is one sentence and a table where data is listed.'], ['shot', 'genie_short_answers'],
  ], 'genie_short_answers'),
  R('029', 'G6', 'mvp', 'Genie acts on rows; "fix this" shows option buttons', [
    ['click', 'Ask Genie'], ['manual', 'Ask Genie to fix a row; option buttons appear; choose Mark done; a confirm appears and the row updates.'], ['shot', 'genie_fix_this'],
  ], 'genie_fix_this_buttons', { write: true }),
  R('030', 'G6', 'mvp', 'Genie controls the page: next-step chips change the page', [
    ['click', 'Ask Genie'], ['manual', 'Click a next-step chip; the page view changes.'], ['shot', 'genie_chips'],
  ], 'genie_next_step_chips'),
  R('043', 'G1', 'mvp', 'Genie Agent builds; Ask Genie is on; three questions answered', [
    ['click', 'Ask Genie'], ['see', 'Genie'], ['manual', 'Ask three questions; all three answered.'], ['shot', 'genie_agent_on'],
  ], 'genie_agent_builds'),
  R('044', 'G6', 'mvp', 'Ask Genie off text: no UUID or Python env path', [
    ['custom', 'noUuidOrPyPath'], ['shot', 'genie_off_text'],
    ['manual', 'Force Genie off on a test build (rebuild with Ask Genie off); only a plain sentence shows.'],
  ], 'genie_off_plain_text', { write: true }),
  R('053', 'G6', 'mvp', 'Genie table headers in plain words, not upper-cased SQL aliases', [
    ['click', 'Ask Genie'], ['notSee', 'SUM INCREMENTAL VALUE'], ['custom', 'noUpperSqlAlias'], ['shot', 'genie_table_headers'],
  ], 'genie_plain_headers'),

  // ---- Access (G7) ----
  R('037', 'G7', 'inspire', 'Preflight refuses before the build when the App cannot read metadata or ABAC', [
    ['tab', 'Review'], ['wait', 4000], ['click', 'Start use case MVP'], ['wait', 4000], ['custom', 'openWizard'], ['see', 'What to deliver'], ['manual', 'Pick a table without READ METADATA for the App SP; the wizard must refuse before any job runs.'], ['shot', 'preflight_refusal'],
  ], 'preflight_refusal'),
  R('038', 'G7', 'inspire', 'samples.* tables: one plain sentence to copy them; no grant button', [
    ['tab', 'Start'], ['click', 'I have data in Unity Catalog'], ['manual', 'Pick samples.bakehouse.sales_transactions; one plain sentence says copy the table (CREATE TABLE AS SELECT); no grant button.'], ['shot', 'samples_copy_sentence'],
  ], 'samples_copy_sentence'),
  R('039', 'G7', 'cli', 'A new App service principal gets every read grant at deploy, or the deploy blocks', [
    ['cli', 'databricks apps get <new-app-name> --profile my-uae   (then: GET /api/defaults on its URL; no 502 and no access banner)'],
  ], 'deploy_grants', { write: true }),
  R('040', 'G7', 'inspire', 'Dedicated "waiting for access" page when a grant is revoked', [
    ['manual', 'Revoke one read grant on the test schema (live lane). Open the MVP App: the waiting page shows owner, reason and Check again.'], ['shot', 'waiting_for_access'],
  ], 'waiting_for_access_page', { write: true }),
  R('041', 'G7', 'mvp', 'Refusal card: one plain sentence; GRANT and PERMISSION_DENIED only under Details; "your data owner"', [
    ['manual', 'Trigger one refusal (G7 schema). Card shows one plain sentence; technical words sit under Details; owner shows as "your data owner".'], ['custom', 'noEmailInRefusal'], ['shot', 'refusal_card'],
  ], 'refusal_card_text', { write: true }),
  R('042', 'G7', 'mvp', 'Check again re-checks and clears the stale refusal', [
    ['manual', 'After granting access (live lane), click Check again; the refusal clears; no Build button sits beside a grant refusal.'], ['shot', 'check_again'],
  ], 'check_again_clears', { write: true }),

  // ---- Vibes and target (G8) on MVP-B ----
  R('045', 'G8', 'mvp', 'Vibe "add a column" adds the column', [
    ['click', 'Settings'], ['manual', 'Vibe: add a column "Loyalty tier" to the passenger table; rebuild; the column is in the table.'], ['shot', 'vibe_add_column'],
  ], 'vibe_add_column', { write: true }),
  R('046', 'G8', 'mvp', 'Vibe build publishes what was met and lists each unmet ask', [
    ['manual', 'Vibe with one ask that cannot be met; the build publishes and lists the unmet ask.'], ['shot', 'vibe_partial_publish'],
  ], 'vibe_partial_publish', { write: true }),
  R('047', 'G8', 'mvp', 'Remove-section vibe removes it from nav and page', [
    ['manual', 'Vibe: remove the Performance page; rebuild; nav item and page are gone.'], ['notSee', 'Performance'], ['shot', 'vibe_remove_section'],
  ], 'vibe_remove_section', { write: true }),
  R('061', 'G8', 'mvp', 'Saving the KPI target works (was 502)', [
    ['click', 'Settings'], ['manual', 'Set a target and save; the gap line updates; no 502.'], ['shot', 'target_saved'],
  ], 'kpi_target_saves', { write: true }),

  // ---- Modes (G10) and forecast (G1) ----
  R('048', 'G1', 'mvp', 'Scheduled refresh of a large use case finishes under budget', [
    ['click', 'Runs'], ['manual', 'Open Runs; the scheduled run of MVP-A ends within its budget (no hang).'], ['shot', 'scheduled_run'],
  ], 'scheduled_refresh_budget'),
  R('067', 'G3', 'mvp', 'Money: currencies apart in every chart and KPI; Genie total equals KPI total', [
    ['click', 'Review'], ['see', 'AED'], ['see', 'USD'], ['shot', 'money_currencies'],
    ['manual', 'Ask Genie for the AED total for the same filters; it must equal the KPI AED total.'],
  ], 'money_currencies_apart'),
  R('072', 'G10', 'mvp', 'Every App mode walked live: Explore, Ask, Scenarios, Plan, Review, Performance, Accuracy, Re-solve; edit form, Alerts, Impact, Feedback, paging, 20+ columns, RTL, owner Settings', [
    ['click', 'Explore'], ['shot', 'mode_explore'],
    ['click', 'Ask'], ['shot', 'mode_ask'],
    ['click', 'Scenarios'], ['shot', 'mode_scenarios'],
    ['click', 'Plan'], ['click', 'Re-solve the plan'], ['shot', 'mode_plan_resolve'],
    ['click', 'Review'], ['click', 'Accuracy'], ['shot', 'mode_forecast_accuracy'],
    ['click', 'Performance'], ['shot', 'mode_performance'],
    ['click', 'Alerts'], ['shot', 'mode_alerts'],
    ['click', 'Impact'], ['shot', 'mode_impact'],
    ['click', 'Feedback'], ['shot', 'mode_feedback'],
    ['manual', 'Edit form, paging, a 20+ column table, RTL (Arabic) and owner Settings; one screenshot each.'],
    ['shot', 'mode_last'],
  ], 'every_mode_walk'),

  // ---- CI and dev (G9) ----
  R('070', 'G9', 'ci', 'dev fully green: CI on dev has 0 failures', [
    ['cli', 'gh run list -R amralieg/inspire -b dev --limit 3 --json conclusion,headSha,displayTitle'],
  ], 'ci_dev_green'),

  // ---- Strategy and documents (G11) ----
  R('075', 'G11', 'inspire', 'Review has a filter for every strategy level', [
    ['tab', 'Review'], ['see', 'Pillar'], ['see', 'Goal'], ['see', 'Objective'], ['see', 'Priority'], ['shot', 'strategy_level_filters'],
    ['manual', 'Each level filter narrows the list; pick one objective and confirm the list shrinks.'],
  ], 'strategy_level_filters'),
  R('076', 'G11', 'cli', 'Exported Excel has one column per strategy level, values filled', [
    ['cli', 'Open the Excel exported from the walk-rc7 run (Review > Export) and list its header row: expect Pillar, Goal, Objective, Priority columns.'],
  ], 'excel_level_columns'),
  R('077', 'G11', 'inspire', 'Documents created on demand: Create strategy document (PDF/PPTX) and Create use case catalog', [
    ['tab', 'Review'], ['see', 'Create strategy document'], ['see', 'use case catalog'], ['shot', 'on_demand_buttons'],
    ['manual', 'Time a run without documents and the same run with them; record both timings and click each button once.'],
  ], 'on_demand_documents', { write: true }),
  R('078', 'G11', 'inspire', 'Value prominent on Start, Review and MVP pages; a build-the-next-one path with estimated value', [
    ['tab', 'Start'], ['see', 'at stake'], ['tab', 'Review'], ['see', 'at stake'], ['see', 'Build next'], ['shot', 'value_and_next_build'],
  ], 'value_and_next_build'),

  // ---- rc.7 additions (ledger REQ-079, REQ-085, REQ-086) ----
  R('079', 'G9', 'cli', 'Every App, dashboard, Genie space and alert is tagged on its job runs; logfood reports counts and DBUs per account', [
    ['cli', 'databricks jobs get <MVP-A-job-id> --profile my-uae -o json | jq .settings.tags   (then the same on its latest run: databricks jobs list-runs --job-id <MVP-A-job-id> --limit 1 --profile my-uae -o json)'],
    ['manual', 'Expect the asset tags (App, dashboard, Genie space, alert) with the use case and version on the job and its run. Then run the logfood query for this workspace: counts and DBUs per account for the Apps, dashboards, Genie spaces and alerts Inspire created.'],
  ], 'job_tags_logfood'),
  R('085', 'G4', 'inspire', 'nyctaxi and tpcds showcase demos: open without a 404; My work route checked on a demo MVP', [
    ['tab', 'Start'], ['click', 'See Demo'], ['custom', 'chooseDemo', 'NYC Taxi Operations'], ['custom', 'noNotFound'], ['shot', 'demo_nyctaxi_open'],
    ['click', 'Leave demo'], ['tab', 'Start'], ['click', 'See Demo'], ['custom', 'chooseDemo', 'TPC-DS Retail'], ['custom', 'noNotFound'], ['shot', 'demo_tpcds_open'],
    ['manual', 'The nyctaxi and tpcds showcases list no MVPs (api/showcase mvps is empty), so My work cannot be opened here. Open My work on a built demo MVP once one exists; expect no 404.'],
  ], 'demo_my_work_404'),
  R('086', 'G5', 'mvp', 'Plan page shows one to-do count, not two', [
    ['click', 'Plan'], ['custom', 'todoCountOnce'], ['shot', 'plan_todo_count'],
  ], 'plan_todo_count_once'),
];

export const ROW_060B = R('060b', 'G12', 'mvp', 'Per-user access on Fast pages (Lakebase): each person sees only their own rows on Work, KPIs, charts and Genie (MVP-E)', [
  ['click', 'Work'], ['shot', 'user_a_work'], ['click', 'Ask Genie'], ['shot', 'user_a_genie'],
  ['as', 'second'], ['click', 'Work'], ['shot', 'user_b_work'], ['click', 'Ask Genie'], ['shot', 'user_b_genie'],
  ['as', 'first'], ['shot', 'user_a_return'],
  ['manual', 'Identity A (amr.ali) Work count is 76 (Golden Crumbs); identity B Work count is 58 (Sugar Shack); Genie totals match each identity\'s count. Wizard Storage shows Fast pages (Lakebase) for per-user, and the build log shows the Lakebase copy was used (no fallback to Delta).'],
], 'per_user_rows', { mvpSlot: 'E' });
ROWS.push(ROW_060B);

export const PROCESS_SKIPPED = ['REQ-006', 'REQ-007', 'REQ-031', 'REQ-032', 'REQ-033', 'REQ-034', 'REQ-035', 'REQ-036', 'REQ-071', 'REQ-073', 'REQ-074'];
