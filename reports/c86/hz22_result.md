REQ-510 BLOCKED no App to install onto (see last line); not walked
REQ-514 BLOCKED no App to install onto; not walked
REQ-512b BLOCKED no App to install onto; not walked
REQ-512d BLOCKED no App to install onto; not walked
REQ-516 BLOCKED no App to install onto; not walked
REQ-661 BLOCKED no App to install onto; not walked
REQ-662 BLOCKED no App to install onto; not walked
REQ-668 BLOCKED no App to install onto; not walked
REQ-671 BLOCKED no App to install onto; not walked
REQ-701 BLOCKED no App to install onto; not walked
Checked at dev 77dfb9587: `databricks apps get inspire-c98-v503s` returns "Error: App with name inspire-c98-v503s does not exist or is deleted." on my-aws, my-gcp and my-uae. No App matching "503" exists in the my-aws list (83 Apps). The brief forbids creating an App (D-C109-1) and my-uae/my-adp; installing over another builder's live App would risk their walk, so no install was attempted. No jobs, Apps or dashboards were created, so nothing to clean up.
Needed from the coordinator: name an existing App on my-aws or my-gcp that I may overwrite (or confirm one of the listed inspire-c98-* Apps is free), and re-dispatch.
BLOCKED App inspire-c98-v503s does not exist on my-aws, my-gcp or my-uae and Apps may not be created
