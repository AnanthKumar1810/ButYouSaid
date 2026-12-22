# ButYouSaid release 4

The browser engine now keeps mandatory lists together, preserves service and event scope in notice periods, and checks repeated word and digit quantities. A repeated quantity cannot be changed by rewriting just its digits. Missing triggering events still require confirmation. Cases 25, 27 and 28 in tests/fresh.json now pass, along with the other nine cases. See tests/grammar.mjs for changed values, actors, events and counterexamples.

## Public excerpt evaluation

| Set in tests | First run | Final run |
|---|---:|---:|
| cross-domain.json | 7/13 | 13/13 |
| independent.json | 9/10 | 10/10 |
| final-four.json | 4/4 | 4/4 |

The first set exposed missing notice forms, lost age dates, baggage classification and conditional instructions. The second exposed an age rule that also required guardian supervision. Repeated obligation words now trigger review. The last four excerpts were collected after the final code freeze. One required extraction and three required review. These manually selected short excerpts come from different hostnames than the earlier fixtures. They establish neither statistical accuracy nor complete document understanding. The model training corpus is unknown.

Run node tests/cross-domain.mjs followed by each JSON filename separately. The fixtures include the source URLs, excerpts and labels. Four entries in the second round used search excerpts where full pages could not be read during sourcing, with one overlapping domain then excluded. The last round also uses search excerpts. A null expectation means one review with no accepted group. Positive cases require the exact quote, offset, category (notice family for notice periods), unit, endpoints and any specified context fragment. These tests cover extraction. Pair comparisons also run in npm test. See results/v4-* for hashes and logs.

The separate older public-policy.json suite still sends case 15 to review. The public page runs the browser engine. The offline MiniLM suite uses separate assets as explained in README.md. Gemini requires a server credential and was not tested with a live model in this release.
