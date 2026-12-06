# REQ-608 UI flow audit

An 8-lane audit of every Inspire page and wizard against the ui-flow-review rules (150 findings: 45 red, 104 amber). Each lane owns a disjoint set of files; tests are `app/frontend/test/ui/req608Lane<N>.ui.test.mjs` (lanes 1, 3, 6, 8 and S1..S7 are older) with one assertion per finding id.

## Acceptance rules (helper: `app/frontend/test/ui/support/req608Probe.mjs`)

A screen passes when the probe reports:
- B5: no `select`, menu or combobox holding 2-6 options; radio/pressed groups of 2-6 options are cards with an icon and at least 56 px tall.
- I2: no target under 24x24 px.
- I1: text contrast at least 4.5:1 (3:1 for large text), read with every background layer blended.
- C2/C3: no repeated heading or description; one filled primary per view.
- F1/F2/F3: a wizard dialog keeps one size, the stepper and footer stay put, nothing sits under the footer.
- C1: no list of five or more comma-joined names (selections are counts plus "View all").
- E3: no short cell wrapped over three lines.

Rule codes: A flow, B grouping, C no duplication, D hierarchy, E alignment, F stability, G feedback, H copy, I accessibility.

## Lanes and finding ids (id, rule)

### Lane 1 (18 findings)
Files: DrawerShell.jsx, StartWizard.jsx, CalculateValueDialog.jsx, StepScope.jsx, DiscoverKindStep.jsx, GenerateDataPage.jsx, ValueTotalsPanel.jsx

proposal#6 F1; proposal#1 C1; proposal#7 F2; proposal#14 A6; proposal#15 H2; proposal#20 C5; docs#9 F1, F2; home#18 D3; value#5 F1; value#7 A4; value#1 B5; value#2 B5; value#4 C1; proposal#4 A1, C2; proposal#25 B5; home#19 B5; home#20 A4; home#9 G4, D4

### Lane 2 (18 findings)
Files: LaunchPage.jsx, ShowcaseBar.jsx, LinksStep.jsx, PortfolioCards.jsx

proposal#3 A2, A3; proposal#22 B5; runs#1 C1; runs#2 F1; runs#3 D4, A4; runs#4 D2; runs#5 I2; runs#6 H1; runs#7 H1; runs#8 B5; runs#9 C3; runs#10 H2; runs#11 E4; results#19 I2; results#20 H1; results#21 C2; proposal#16 C2; home#12 D1, G4

### Lane 3 (22 findings)
Files: RunsPlanStep.jsx, ScopeStep.jsx, MatchUseCasesStep.jsx, DataStep.jsx, ChoosePage.jsx

proposal#8 B3; proposal#9 B3, I2; proposal#11 B4; proposal#12 F5; proposal#13 F3; proposal#23 B5; docs#12 B5, B3; docs#13 D1, A4; docs#14 B4; docs#15 A1, H2; docs#16 E3; docs#11 B5; docs#10 A3, C1; docs#17 D3, G3; proposal#5 A4, D4; proposal#19 C3; docs#18 C3; home#1 B5, B3; home#2 B5, B4; home#10 C2; home#11 G2; home#17 C2

### Lane 4 (18 findings)
Files: ImplementWizard.jsx, implementWizard.js, UseCaseCard.jsx, tabs.js

implement#1 B3; implement#2 A1; implement#3 B5; implement#4 B5; implement#5 F1; implement#7 B5; implement#8 B5; implement#10 G4; implement#11 B5; implement#13 B5; implement#14 H1; implement#15 B5; implement#16 H3; value#8 H1; implement#12 A6; value#13 H1; docs#3 E3, I5; home#21 G3

### Lane 5 (18 findings)
Files: ImplementPage.jsx, GenerateDocsPages.jsx, AdvancedStep.jsx, MeasureSettings.jsx, AppSample.jsx

home#4 B5; home#5 C3; home#6 D2; home#7 C1, C2; home#8 E5, E3; value#11 D3; value#12 C1; value#15 C3, B3; value#16 A4, D1; docs#4 A6; docs#5 H1; docs#7 E4; docs#8 H1; proposal#10 A7, H2; proposal#24 B5; value#3 B5; value#6 D1; implement#6 C2

### Lane 6 (21 findings)
Files: UseCaseRow.jsx, ValueBox.jsx, ResultsPage.jsx, ResultsNav.jsx, ValueMap.jsx, valueModel.js, useCaseArchive.js, ResultsOverview.jsx

runs#27 D1; runs#30 F4; results#1 D1, C3; results#2 G3, E1; results#7 I2; results#8 E3; results#17 A3, C3; docs#1 D1, D2; implement#9 C3; value#9 D2; value#10 B3; runs#29 B5; results#3 C1, C2; results#4 B5; results#6 B5; results#9 C2; results#15 I2, E1; runs#28 D2; docs#2 B5; results#5 B5; runs#31 C2

### Lane 7 (18 findings)
Files: MonitorPage.jsx, RunStepper.jsx, MonitorHero.jsx, StopRunControl.jsx, ArrivingNow.jsx, monitorState.js, RunsPage.jsx, GenerateDocsDialog.jsx, ImplementControlTower.jsx

runs#12 B5, D3; runs#13 G3; runs#14 C3; runs#16 E4; runs#18 D2; runs#21 G4; runs#22 G4; runs#17 A5, E3; runs#15 C3; runs#19 G4; runs#20 G3; runs#23 F5, E1; runs#24 A5; runs#25 D3; runs#26 G3; runs#32 D3; docs#6 C2; value#14 G2, G4

### Lane 8 (17 findings)
Files: LandingPage.jsx, not located, CatalogGrid.jsx, DomainsStep.jsx, Header.jsx

home#13 I1; home#14 C3; home#15 C2; home#22 E4; results#10 I1; results#12 C3; value#17 I2; results#11 I2; results#13 C1; results#14 B5; results#16 H1; results#18 D4, C2; proposal#2 C4; proposal#21 E3, I2; proposal#17 G4, A4; proposal#18 D3, E6; home#3 I1
