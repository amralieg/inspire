# v1.5.2-rc.4 (pre-release)

Source: `dev` at `ddb1691bf59f0cb84e8b164b0b69cc1cd9f9bd28`. Pre-release, not latest.

## What changed since v1.5.2-rc.3

**Demo batch (`ed205fd30`)**
- Value at stake comes from each use case's own measured money KPI. Currency units are money.
- Held Apps show their access fix.
- The MVP App lists what it counts.
- Held App access: the App persists its unread sources, and Publish after a grant re-runs the Implement job.
- Genie shaping: one shaping step for chat and Genie-tab answers, scope note capped at one sentence, Genie-tab answers with 3 or more rows become a table.

**Tags (`ddb1691bf`)**
- The build job gets its App, Genie, dashboard and alert tags after publish, and its query tags (REQ-079).

## Known limits
- The Feedback and header changes (REQ-110, REQ-111) are not in this pre-release. They ship in rc.5.
