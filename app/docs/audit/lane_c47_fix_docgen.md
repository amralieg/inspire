# lane/c47_fix_docgen (C47-BUG-04)

Run: `cd app/frontend && node --test test/c25AgentPptx.test.mjs test/w83SlideWordsSweep.test.mjs test/c26DocBeauty.test.mjs test/c26DocPanel2.test.mjs test/c25DocPanel.test.mjs test/c46SlideCover.test.mjs test/c25AgentPdf.test.mjs test/r594_autoValue.test.mjs` (CI: `node --test` in app/frontend).

| test | class | evidence | cause |
|---|---|---|---|
| c25AgentPptx (a) summary text, c25AgentPptx.test.mjs:87 | REGRESSION | passes at 77a74ebe3 and 06bf4ad96^, fails from 06bf4ad96 (D6 summary within 60 words: story shrinks last, storyParts.js briefExecSummary floor). Fix in agentPptx.js summary() | the quality-bar notice (21 words) was budgeted before the paragraphs, so the story was cut to 2 words |
| c25AgentPptx (f) summary anchor, :174 | REGRESSION | same as (a), same fix | same |
| c25AgentPptx REQ-594 L7, :225 | REGRESSION | passes at 0ff7aa7d7, fails from f2078b1e9 (w83: consultant line `drop: true`, moved to notes). Fix in valueSlide() | effort-saved line dropped first; now kept, list rows give way, rank digits give way before a row goes |
| c26DocBeauty (c), (g) | passes on this base after w89b/w83b (not reproduced) | 101 pass, 0 fail across the 8 files above | |
| c26 (l) | fixed by w89b | | |
| REQ-806 timing x3, REQ-820 PDF/Word (c44OnePage), c28Crisp | not docgen-pptx; fail identically on b1f0c4d01 | out of lane | load / other lane |
