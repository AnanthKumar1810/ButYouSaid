# Release 10

The 19 prior misses now pass under the original evaluator. The parser separates quantity from scoring, numbering and submission instructions. It preserves actors and restrictions in equipment duties and prohibitions. A numeric match covers only the cited bound. Additional duties still need human review.

## New test

After freezing the parser I selected 100 public search excerpts from distinct hostnames across 31 query categories. I screened hostnames and normalized wording against prior project fixtures, prior search pools and results. I labelled them before the first run. Similar wording and prior exposure outside the project remain possible. Search excerpts can omit qualifications in the source.

The unchanged scoring logic checks the cited text, numerical interval and category or polarity, and selected scopes. An expected review requires a single review with matching evidence and zero solved groups. The first run scored 75/100 with 37 extractions and 38 correct reviews. Six outputs lost context or interpreted a variable limit as fixed. Of the other 19 failures, one was a missing terminal semicolon in the evidence and 18 were missed extractions.

The shipping rerun scored 100/100 after further grammar, scope and evidence changes, including time windows, resource bases, age anchors, coordinated bans and roster roles. This is a regression score. It does not establish how the shipping code performs on new documents. The benchmark uses the deterministic engine, single excerpts and selected fields. It cannot verify every actor, exception or multi-document comparison. Gemini was not tested.

Run npm test and node tests/release10-100.mjs. To reproduce the first run, in a separate copy replace src/engine.js with results/v10-before-retest.js and run node scripts/compile.mjs before executing the benchmark. See results/v10-cases.csv for sources and outcomes.

Production commit 98bdce8d51e70eb714e1c2e668890155e832437d. Live checks separated per-image and per-document limits, detected conflicting debate team sizes, and found a nine-minute maximum for two films including credits.
