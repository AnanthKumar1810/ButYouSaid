# ButYouSaid release 5

[Public comparison page](https://butyousaid-compare-1810.sananthkumar3.chatgpt.site)

## Prohibitions

The parser can retain a coordinated list of alternatives as one prohibited action. It keeps the actor and activity in the comparison scope. Do not infer that a partial list matches the full prohibition. A qualifier or exception outside the grammar should go to review. The parser does not determine policy authority. Tests in tests/grammar.mjs vary actors, activities, lists, requirement polarity and exceptions.

## Evaluation

All measurements below use the browser comparison engine except the separately labelled offline tests. The test fixtures contain source URLs, excerpt text and expected outcomes. They use public search excerpts, with some surrounding labels and formatting removed. Sources were selected for domain coverage and the presence of rule language. The screening compared normalized excerpts and hostnames with previous project fixtures and results. Related wordings, similar topics, common publishers and pretraining overlap remain possible. These are single-clause extraction checks, not whole-document or pair accuracy estimates.

| Set | First evaluation | Release build |
|---|---|---|
| Original public-policy cases | 15/16 before this work | 16/16 |
| tests/unseen50.json | 29/50 after initial prohibition fix | 50/50 after development |
| tests/holdout50.json | 42/50 after final freeze | 42/50 unchanged |

On the first set, the initial build extracted 13 and correctly deferred 16, missed 14 and gave seven incorrect or incomplete results. Development then covered more list forms, constrained duties, calendar restrictions, invoice dates, request identity and email size. The replay had 32 extractions and 18 correct deferrals.

The independent set has 50 distinct hostnames. It contains 25 extraction targets and 25 expected reviews. There were 21 correct extractions and 21 correct reviews. A pass requires a verbatim quote and zero offset for an extraction, the expected range and unit, the category or action polarity, and any explicitly specified scope fragment. For reviews the test requires a single quoted review and no group. The checks do not validate every semantic qualifier, reason or explanation.

### Remaining holdout errors

| ID | Observed issue |
|---|---|
| 6 | A restricted list of lab accessories with a relative clause went to review. |
| 9 | A minimum age for unaccompanied participation was reduced to a numeric limit with inadequate scope. |
| 15 | An age minimum shared by two account types went to review. |
| 32 | A notice period tied to avoiding a lesson charge went to review. |
| 34 | A notice period for make-up eligibility went to review. |
| 38 | Borrowing and hold limits were reduced to a single book limit. |
| 40 | An abstract length limit was reported without the additional content requirement. |
| 47 | The reply time omitted a prerequisite involving a voucher. |

Compare the full clause before relying on any result. tests/unseen50.mjs and tests/holdout50.mjs (lowercase tests directory) print each result, including failures. Run npm test, node tests/public-policy.mjs, node tests/unseen50.mjs and node tests/holdout50.mjs. See results/v5-* for manifests, logs and CSVs. v5-final.sha256 and v5-regression.csv correspond to the release. v5-freeze.sha256 and v5-final.csv correspond to the earlier development build. The offline MiniLM replay passed 150/150. The separate model assets are described in README.md. Gemini was not tested live.
