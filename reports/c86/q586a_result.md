# q586a result (REQ-586a)

REQ-586a FIXED-ON-DEV scratch/c98_q586a 1f47cb151 origin/dev already satisfies every part of the row; no code change needed. Landed parts: thin notebooks + inspire_lib (4c02f88a1, 9280e4af5), one value spec schema (e8d6b5572, 691eaddc9), JS runner calculateValue (183a42139) and preview/drivers on it (ab1f37acf, e6d995c97, closing grep test 6cabcdf06), Python runner inspire_value_calculate (da56671e7, moved to result_history asset 8e71393e0), two-notebook launch routing (83c580fd4, c50LaunchRouting), tag-preservation guard (fb3d5e596, c50TagsPreserved), installer/App publish of the split agent (651764da0, bfc02665b).
Evidence on 1f47cb151: node --test c50LaunchRouting, c50TagsPreserved, c49bOneValueEngine = 18 pass 0 fail; noCompanyNames = 11 pass 0 fail; pytest a06_thin_notebooks, a04_value_spec, a05_value_schema = 98 pass; cmp of agent notebook copies ok.
REQ-586a NOT-WALKABLE 1f47cb151 the row is a refactor (notebook split, one value engine, tag preservation) with no UI acceptance check of its own; the passing fail-first tests above are the proof. No App, job or asset was created, so nothing to delete (D-33).
Not done: no live my-adp walk (not walkable); ledger row text still says "Not Done" on dev, the coordinator may flip it.

DONE 1f47cb151
