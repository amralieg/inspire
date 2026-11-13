---
name: installer-pins-own-release
description: "Each Inspire release's installer must install that release's own files, never releases/latest"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 0dd0d424-90f2-4aa8-9732-f2c1cdefcdf5
  modified: 2026-11-12T09:43:13.361Z
---

Amr, 2026-11-12: "every release installer must install its own release files, not other releases".

**Why:** with the latest-link design, a pre-release installer (for example v1.5.2-rc.5) installed v1.4.0, the release marked latest. Customers would silently get the wrong build.

**How to apply:** the release build stamps the installer with its own tag; online downloads use releases/download/<tag>. The installer refuses a manifest or local files from any other version. This replaces the older CLAUDE.md §11a "always latest links" rule. Don't tell customers to rely on "latest" for an rc.
