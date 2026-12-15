# walk800f (REQ-800, 3000 ms bar), profile my-adp (runs live there, not my-gcp), App inspire-c87-walk800d
R01_list BLOCKED walk run 508995517953607 (desktop) and 654408234260649 (laptop) still RUNNING; nothing to read yet.
R02_detail BLOCKED same cause; Discover run 1063193219403598 still RUNNING (started ~34 min before this check).
R03_value BLOCKED same cause.
OPEN CLEANUP (D-33): App inspire-c87-walk800d, /Workspace/Users/amr.ali@databricks.com/inspire_install_c87walk800d, walks_c87_800d, /Shared/inspire-c87-walk800d, session 17973709442396522 content. Kept live for the waiting runs. Nothing created by walk800f.
WAITING 508995517953607 when both walk runs and Discover 1063193219403598 end (profile my-adp): export revwdesktop_20261215T220342Z and revwlaptop_20261215T220352Z, record R01-R03 ms vs 3000, then cleanup
