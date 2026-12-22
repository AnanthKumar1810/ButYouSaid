# Release 10 · What changed and how it was tested

[Home](README.md) · [Reproduce the tests](docs/verification.md) · [Case-by-case results](results/v10-cases.csv)

## What changed

The parser now separates a quantity from nearby scoring rules and list numbers. It keeps actors and restrictions attached to equipment requirements and prohibitions. The 19 previously missed examples pass in the [Release 9 replay](results/v10-release9-100.log).

The next evaluation exposed more problems, including lost time windows and resource limits. For example, a per-image cap and a per-document cap can use the same unit while describing different decisions. Later edits preserved these distinctions and improved age references, coordinated prohibitions and roster roles.

## Results on 100 public excerpts

| Outcome | Before fixes | After fixes |
| --- | ---: | ---: |
| Expected rule extracted | 37 | 60 |
| Correctly referred for review | 38 | 40 |
| Expected extraction missed or evidence mismatch | 19 | 0 |
| Incorrect interpretation | 6 | 0 |
| **Total matching expectations** | **75/100** | **100/100** |

The first run had 18 missed extractions and one quotation missing its final semicolon. Six other outputs lost context or treated a variable limit as fixed. The rerun used the same examples after development. Only the first score describes the earlier parser’s performance before these examples informed changes.

## What the benchmark measures

The release author selected public search excerpts from 100 distinct hostnames across 31 query categories after freezing the parser. They screened hostnames and normalized wording against earlier fixtures, search pools and results, then labeled the excerpts before execution. Similar wording may recur. A search excerpt can omit a qualification from the full policy.

The [evaluator](tests/release10-100.mjs) passes **one excerpt at a time** to the deterministic engine. A successful extraction must match the quote, position, unit, interval, topic or obligation type and any specified scope check. A correct review requires one matching review item and no solved group.

A correct review counts toward the score because the expected behavior is to withhold a decision. The test does not establish that every actor and exception was recognized, that entire documents agree or that a live model improved performance.

## Trace a result

1. Pick an ID from the [source table](results/v10-cases.csv) and inspect its [expected fields](tests/release10-100.json).
2. Find the same ID in the [initial output](results/v10-new.log) and [shipping output](results/v10-retest.log).
3. Run the [reproduction commands](docs/verification.md) or check the [shipping hashes](results/v10-shipping.sha256).

The [original release note](docs/original-release-10.md) records deployment details. The [semantic audit](AUDIT.md) and [case studies](CASE-STUDIES.md) describe earlier versions. Gemini was not tested live in this release.
