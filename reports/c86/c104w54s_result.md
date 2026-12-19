c104w54s: REQ-603, REQ-605, REQ-609, REQ-614 are all on dev (code, tests); this branch adds live walks only (journey row REQ-603_classify_links, walk605.mjs, walk609.mjs). Lines: src +0 -0, tests/walks +80 -0.
REQ-614 PASS dry-run release of dev a02fed1a7 (v1.6.2-rc.7-dry): asset files in the work folder share one inode with the sha cache (link count 2, inode 60345198), no -dry-b folder left; no UI surface.
WAITING install my-gcp: install of the dry-run build on scratch App inspire-c98-c104w54s, then journey start + review walks
