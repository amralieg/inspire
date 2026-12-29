#!/usr/bin/env bash
set -u
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LW="$(dirname "$HERE")"
ROWS_FILE="${ROWS_FILE:-$HOME/g51/rows_c156aws.txt}"
WPDIR="${WPDIR:-$HOME/g51/wp_aws}"; WRITE=0
APP_URL=""; SHA=""; SESSION=""; TABLES=""; UC=""; DRY=0; OUT="${WALK_OUT:-./walk_aws_out}"; ONLY=""
MVPS=""; GENAPP=""; DASH=""; WAREHOUSE=""; GENIE=""; ALERT=""; DEMO="kinds-retail"; WAIT_MIN=30
while [ $# -gt 0 ]; do
  case "$1" in
    --app) APP_URL="$2"; shift 2;;
    --sha) SHA="$2"; shift 2;;
    --session) SESSION="$2"; shift 2;;
    --tables) TABLES="$2"; shift 2;;
    --uc) UC="$2"; shift 2;;
    --mvps) MVPS="$2"; shift 2;;
    --genapp) GENAPP="$2"; shift 2;;
    --dash) DASH="$2"; shift 2;;
    --warehouse) WAREHOUSE="$2"; shift 2;;
    --genie) GENIE="$2"; shift 2;;
    --alert) ALERT="$2"; shift 2;;
    --demo) DEMO="$2"; shift 2;;
    --wait-min) WAIT_MIN="$2"; shift 2;;
    --out) OUT="$2"; shift 2;;
    --row) ONLY="$2"; shift 2;;
    --rows-file) ROWS_FILE="$2"; shift 2;;
    --dry-run) DRY=1; shift;;
    --write-checklists) WRITE=1; DRY=1; shift;;
    *) echo "unknown arg $1" >&2; exit 2;;
  esac
done
[ "$DRY" = 1 ] || { [ -n "$APP_URL" ] && [ -n "$SHA" ] || { echo "usage: walk_aws.sh --app URL --sha SHA [--session ID --tables c.s.t1,c.s.t2 --uc TITLE --mvps review=URL,accuracy=URL,explore=URL,ask=URL,scenarios=URL,plan=URL --genapp URL --dash URL --warehouse ID --genie URL --alert ID --demo ID --out DIR --row REQ] | --dry-run" >&2; exit 2; }; }
[ -n "$APP_URL" ] && export WALK_APP="$APP_URL"
mkdir -p "$OUT/shots" 2>/dev/null || true
CMDS=()
cmd() { CMDS+=("$*"); }
need() { for v in "$@"; do eval "[ -n \"\${$v}\" ]" || { echo "BLOCKED missing --$(echo "$v" | tr 'A-Z_' 'a-z-')"; return 1; }; done; }
walk() { local s="$1"; shift; echo "node $LW/$s --out $OUT/$ROW $*"; }
mvp_url() { echo "$MVPS" | tr ',' '\n' | sed -n "s/^$1=//p"; }

plan() {
  ROW="$1"; CMDS=(); STEPS=()
  case "$ROW" in
  REQ-1170)
    STEPS=("Symptom: walk072 Accuracy view FAIL x2: tiles render but no title or active tab label 'Accuracy'; tiles flush left; only 2 of 6 layouts reachable" "For each layout review, accuracy, explore, ask, scenarios, plan: open that layout's published MVP App" "Click its mode tab, read page text, count data elements, check sideways scroll" "Expect: mode label on page, data or chart or input shown, no error text, no console or 4xx/5xx errors" "Evidence: shots/REQ-1170_<layout>_<viewport>.png and the row line for 1440x900 and 1280x800")
    for l in review accuracy explore ask scenarios plan; do u="$(mvp_url $l)"; cmd "WALK_APP='${u:-MISSING}' $(walk wpaws/wp_layout.mjs --layout $l)"; done;;
  REQ-1441)
    STEPS=("Symptom: walk634q R03-R06 (dashboard, Genie, alert) never opened by a script" "Open the generated App at both viewports, check data and every nav item" "Run every dashboard dataset through the statement API, open the published page (T-DASH-01)" "Open the Genie space page; read the alert and its schedule" "Expect: every check PASS. Evidence: shots, results.json rows")
    cmd "$(walk walk634.mjs --genapp "${GENAPP:-MISSING}" ${DASH:+--dash "$DASH"} ${WAREHOUSE:+--warehouse "$WAREHOUSE"} ${GENIE:+--genie "$GENIE"} ${ALERT:+--alert "$ALERT"})";;
  REQ-755-c27)
    STEPS=("Symptom: T-AGUI-01..07 pass on fixtures only; no live run shows agent and App together" "Open Monitor of a finished Discover run that has a skipped step, eligible candidates and pending artifacts" "Read: a step with status skipped, provisional cards from __inspire_candidates, pending 'produced at Implement' line" "Open Review/Results of the same run, read the pending artifact line" "Expect: all three visible from that one run. Evidence: shots/REQ-755-c27_*.png and failure lines")
    cmd "$(walk wpaws/wp_candidates.mjs --session "${SESSION:-MISSING}")";;
  REQ-594j)
    STEPS=("Symptom: quality bar on four pillars (top-value UCs, value accuracy, working MVPs, docs story) approved by a senior principal consultant persona" "Open Review of a finished run at both viewports, capture the list text and screenshot" "Open the value dialog of the first use case, capture its text and screenshot" "Run the existing value walks 594f/g/i and 594h on the same session" "Expect: scripted defect checks PASS; the persona judgement is made by the Opus reviewer from REQ-594j_text_*.txt and the shots, not by this script")
    cmd "$(walk wpaws/wp_persona.mjs --session "${SESSION:-MISSING}")"; cmd "$(walk walk594.mjs --session "${SESSION:-MISSING}")"; cmd "$(walk walk594h.mjs --session "${SESSION:-MISSING}")";;
  REQ-1153)
    STEPS=("Symptom: walkwiz5 relay: pick a use case, walk the Build wizard at both viewports, build the MVP (REQ-054 Save hover reason, REQ-062 rebuild keeps decision list)" "Open Review of a finished run, Build MVP on the use case, step the wizard to its last step at desktop then laptop" "Press Build it Now once per viewport (distinct rows), watch the row until Open MVP" "Open the MVP: Save the scenario disabled button shows a reason on hover; rebuild keeps the decision list" "Expect: wizard steps through, MVP built, no console or 4xx/5xx errors. Evidence: shots, build row text")
    for v in desktop laptop; do cmd "$(walk mvp.mjs --session "${SESSION:-MISSING}" --vp $v --wait-min $WAIT_MIN ${UC:+--uc "$UC"})"; done;;
  REQ-1166)
    STEPS=("Symptom: REQ-004 Measure/Value-at-stake step: Closed periods and Statuses inputs were blank space, no rule enterable" "Open Review, Build MVP on one use case, step Next to the Value at stake step at both viewports" "Walk its decisions with the step's own Next; type a rule in Closed periods and Statuses" "Expect: inputs visible and editable, side-by-side layout, a currency choice, defaults let the person move on" "Evidence: shots/REQ-141_*.png and the row lines")
    cmd "$(walk walk141.mjs --session "${SESSION:-MISSING}" ${UC:+--uc "$UC"})";;
  REQ-426)
    STEPS=("Symptom: D-C149-7 option A: the decided Arabic cell check stays unchanged and is proven in a live browser" "Open #/launch at both viewports" "Type Arabic text into the business name box and read the table cells" "Expect: the box sets dir and reads right to left, the text stays in the box, no cell aligns to a physical side. Evidence: console line REQ-426 Arabic text box")
    cmd "$(walk wpaws/wp_rtl426.mjs)";;
  REQ-1241)
    STEPS=("Symptom: demo replay Review took 22.0 s (fix to 15.7 s), bar 60 s" "Open the demo route #/demo/<demo>/review at both viewports" "Time from navigation to the first use case row" "Expect: row visible within 60000 ms, no error text. Evidence: timing line in the log, shots/REQ-1241_*.png")
    cmd "$(walk wpaws/wp_demoreplay.mjs --demo "$DEMO")";;
  REQ-1382)
    STEPS=("Symptom: dev walk of the REQ-1234 fix hit a click timeout on both viewports" "Home, Get Started, Start New Discovery, name, Next to the Data step, choose the tables, Next to the table tree step" "Include excluded tables, press Next on the tree step" "Expect: wizard stays open and moves to the Links step, URL is not #/home. Evidence: shots/REQ-1234_*_tree_before_next.png and final shot")
    cmd "$(walk walk1234.mjs --tables "${TABLES:-MISSING}")";;
  REQ-1411)
    STEPS=("Symptom: walk070l: 12 walk rows PASS, R04 desktop pending" "Open Review of a finished run, Build MVP on a use case whose data meets its technique minimum, step to 'All Good, Build it Now'" "Press once, send the same submit a second time at once" "Expect: first 202 then 409 naming the running start, one build, no other 4xx/5xx. Evidence: both responses printed, shots. Cancel the started build afterwards")
    for v in desktop laptop; do cmd "$(walk walk070r04.mjs --session "${SESSION:-MISSING}" --viewport $v ${UC:+--uc "$UC"})"; done;;
  *) return 1;;
  esac
}

rc=0; n=0
while IFS= read -r row || [ -n "$row" ]; do
  row="$(echo "$row" | tr -d '[:space:]')"; [ -z "$row" ] && continue
  [ -n "$ONLY" ] && [ "$row" != "$ONLY" ] && continue
  n=$((n+1))
  if ! plan "$row"; then echo "UNKNOWN $row: no checks defined"; rc=1; continue; fi
  if [ "$WRITE" = 1 ]; then
    mkdir -p "$WPDIR"; { echo "# $row walk check list (profile my-aws, both viewports 1440x900 and 1280x800, no phone)"; echo; echo "Run: bash walk_aws.sh --app <App URL> --sha <SHA> --row $row [row args]; env WALK_TOKEN set; result in <out>/$row and summary.txt"; echo; i=0; for s in "${STEPS[@]}"; do i=$((i+1)); echo "$i. $s"; done; echo; echo "Commands:"; for c in "${CMDS[@]}"; do echo "- $c"; done; } > "$WPDIR/$row.md"
  fi
  if [ "$DRY" = 1 ]; then
    echo "ROW $row  checklist: $WPDIR/$row.md"
    i=0; for s in "${STEPS[@]}"; do i=$((i+1)); echo "  $i. $s"; done
    for c in "${CMDS[@]}"; do echo "  RUN $c"; done
    continue
  fi
  mkdir -p "$OUT/$row/shots"; st=PASS
  for c in "${CMDS[@]}"; do
    case "$c" in *MISSING*) echo "BLOCKED $row: required argument missing for: $c"; st=BLOCKED; break;; esac
    echo "RUN $c"; ( cd "$LW" && eval "$c" ) || st=FAIL
  done
  echo "$row $st app=$APP_URL sha=$SHA" | tee -a "$OUT/summary.txt"
  [ "$st" = PASS ] || rc=1
done < "$ROWS_FILE"
[ "$DRY" = 1 ] && echo "DRY-RUN rows listed: $n of $(grep -c . "$ROWS_FILE")"
exit $rc
