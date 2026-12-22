# ButYouSaid • Public release checks

The release extends the general parser in src/engine.js. No fixture is loaded into the app. The same engine runs in the standalone browser and Worker. The optional local Python bridge adds its own routing and scope checks.

## Three previously missed comparisons

| Rule family | What changed | Observed result |
|---|---|---|
| Notice periods | Identify the giver, comparison operator, quantity, time unit, direction and event. Compare only aligned scopes. | Minimum 60 days exceeds maximum 30 days. |
| Required or forbidden actions | Extract an actor, action, direct object and polarity. Keep modifiers in the object. | The same entrants cannot both use and avoid starter code. |
| Group counts | Normalize collective nouns, roster and headcount phrases before unit detection. | A minimum of seven people exceeds a cap of four. |

The three examples now pass among 12 original probes. tests/grammar.mjs also changes values, units, events, actor roles, prohibited actions and group terms. Changing a comparison's subject can make it unmatchable even when the numbers coincide.

## Public examples

We checked 28 selected excerpts from 28 hostnames against the old audit inputs and prior custom examples for exact text and hostname overlap. This does not establish independence or absence from training data. Several event pages share similar constructions. The test assesses short single-clause extraction and appropriate review, not entire documents. The input JSON files include the excerpt, source URL, expected range and unit. A null expected range requires review. For actions the test checks polarity, not every inferred token. For times it checks the unit, bounds and notice category.

| Set | First run | Replay after changes |
|---|---|---|
| 16 development examples | 8 passed, including 4 expected reviews | 15 passed, including 4 expected reviews |
| 12 fresh examples after final freeze | 9 passed, including 2 expected reviews | No subsequent parser changes |

On the fresh set, seven of ten explicit rules were extracted correctly. Two conditional cases were sent to review as expected. Three other excerpts were left unresolved. A list of required riding gear uses commas, a service-specific termination clause has an introductory qualifier, and a billing date clause repeats a written quantity in parentheses. All three went to review. The earlier development set also retains one missed prohibition with a list of restricted data categories. These are known limits on coverage. None of these scores measures Gemini accuracy.

## Reproduce

Run npm test for 62 Node tests, 19 earlier examples and five composite cases. Run node tests/probes.mjs for the original 12 checks. Run node tests/public-policy.mjs for the development set and node tests/public-policy.mjs fresh.json for the final set. The latter scripts report individual outcomes, including expected failures. See results/public-first.log, results/public-policy.log and results/fresh.log. SHA-256 manifests identify the two builds and datasets.

Local Python tests passed 11 of 11. The offline replay passed 150 of 150 previously examined rows. See results/release-replay.csv. Local Chromium checks covered the standalone app, simulated provider failures, repair and recheck, text imports, local MiniLM and scanned PDF extraction at widths 1366 and 360. Live Google inference was not configured. See README.md for offline assets, test prerequisites and the optional provider check.

## Production verification

The public app was opened after deployment. Each of the three original pairs was pasted into the two document fields. The cancellation comparison showed a 30-day gap and a 45-day compromise. The action comparison showed no permitted choice satisfying both clauses. The team comparison showed a three-member gap. These were live browser checks with on-device processing.
