# Release 9

The unchanged release 8 evaluation now passes 100/100, including the 20 prior failures. General parser changes cover roles, conditions, locations, dates, quota identity, loan types, notice purposes and upload channels. See tests/grammar.mjs for variations. Written notice is shown in context. Comparing notice periods alone cannot establish that delivery methods match.

## Independent first run

I selected short excerpts from public search results after freezing the parser. I screened hostnames and normalized wording against earlier benchmark material and selected one per hostname across 34 search categories. Search snippets may lack surrounding conditions. Similar phrasing and prior model exposure remain possible. The labels were fixed before execution. The single-clause evaluator checks exact quotes, offsets and numerical endpoints with categories or obligation polarity. It does not score full semantic context, complete documents or cross-document agreement. These runs used the deterministic engine without Gemini.

The first run passed 80/100. It extracted 47/66 expected rules and deferred 33/34 expected reviews. Case 24 used a weight in pounds as an age limit. I added a mixed-measurement guard and regression tests for multiple units. The rerun passed 81/100 with all expected reviews. The 19 misses include compound team restrictions, academic and film limits, equipment requirements, prohibitions, attendance and package weight. See results/v9-cases.csv for both runs.

Run npm test then node tests/release9-100.mjs to reproduce the shipping score. For the frozen run, in a separate copy replace src/engine.js with results/v9-before-safety.js and run node scripts/compile.mjs before evaluating. The offline Python and semantic browser logs precede the safety change. Production smoke checks confirmed mixed-measure review and per-IP range intersection. Site commit dd5f33e92689e3d39ecf4dc5257c675e40dcb123.
