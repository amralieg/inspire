merge7 ISS-C86-01 REQ-070: merged fix/c86_fix500launch (25f2ef65e) and cherry-picked walk script 0f4abcd8b (report files dropped; walk070r04.mjs absent on merge6, taken whole from that commit).
Regenerate: no UI change (no frontend build); embed write: all pins current, no diff; bundle: no diff; notebooks cmp equal, 5896755 bytes each (<6,000,000); cells parse with ast.parse (3 cells, 0 bad).
Tests (from app/): sec02_at2_session_routes 35/35 pass, valueAnswersRoutes 10/10 pass, launchLedger 24/24 pass; noCompanyNames 9/9 pass.
Created assets (D-33): none.
DONE 1676f6f48
