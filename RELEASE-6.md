# ButYouSaid release 6

[Public site](https://butyousaid-compare-1810.sananthkumar3.chatgpt.site)

## Historical failures

All 50 cases from tests/holdout50.json pass on replay. Four earlier failures now yield extractions. Case 6 keeps a restrictive clause on a prohibited list. Case 15 retains both alternatives governed by one age limit. Cases 32 and 34 retain the purpose, actors and event information on notice periods. Four cases (9, 38, 40, 47) correctly require human review because conditions or multiple duties would otherwise be lost. See tests/grammar.mjs for variants with different actors, numbers, objects and purposes.

## Fresh evaluation

The release engine was frozen before collection. The fixtures in tests/unseen100.json are public search excerpts from 100 distinct hostnames across 33 search categories. Labels, short excerpts and sources are included. Some headings, markup and adjacent clauses were removed. URLs identify the source of the excerpts. Current full pages and policy authority were not independently verified. Selection targeted rule-bearing text. Lowercased, punctuation-normalized excerpts and hostnames were checked against prior fixtures, result CSVs and project JavaScript. Similar wording across institutions, earlier web exposure and training-set overlap cannot be excluded.

This is an extraction test on individual excerpts. The harness requires a quoted match at the correct offset, unit, bounds, category or modality and any marked scope fragment. For an expected deferral it requires one review with the quote and no accepted group. It does not test every scope distinction or complete document reasoning.

| Expected | Count | Correct after review |
|---|---:|---:|
| Extract | 60 | 43 |
| Defer | 40 | 37 |

The automated result was 79/100. Case 81 returned the exact mandatory attendance decision with [1,1]. The grader compares the literal modality to required and rejected mandatory. Counting this as correct gives 80/100. The original script, labels and raw log are unchanged. Sixteen supported rules went to review. Four results were incomplete or incorrect.

* 12 measured team size instead of presence at an event.
* 24 lost a return deadline and misread the book allowance.
* 39 lost the licence prerequisite for driving.
* 78 lost the GET method scope for a request limit.

Review these formulations against the original document. This small selected set is unsuitable for estimating general accuracy.

## Reproduction

Run npm test and then node tests/holdout50.mjs and node tests/unseen100.mjs. See results/v6-freeze.sha256 and results/v6-labels.sha256 for build and test hashes. The replay of tests/unseen50.json passed 50/50. The offline MiniLM replay passed 150/150 with the separate model assets described in README.md. Browser tests ran locally at widths 1366 and 360. These figures do not measure Gemini. No live Gemini key was available.
