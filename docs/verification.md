# Verify ButYouSaid

[Home](../README.md) · [Setup](setup.md) · [Release 10 report](../RELEASE-10.md)

## Test the browser in three minutes

Start with a fresh copy of [ButYouSaid.html](../ButYouSaid.html) on disk. Leave cloud inference off. Click **Compare instructions** after each edit.

| Check | Action | What should happen |
| --- | --- | --- |
| Strict time | Select Larpathon. Try 11:52 AM, noon and 12:01 PM IST. | Only A passes at the first two times. Both pass at 12:01 PM. |
| Separate decisions | Choose Team size. Try three, four and five. | Only B, neither, then only A passes. The link rule has its own result. |
| Reversible preview | Preview the four-member compromise, then undo. | The preview accepts four. The original conflict returns on undo. |
| Third source | Use the two team sentences from the README, then add “Every team can include at most 4 people.” | Raising B alone to five cannot fix the conflict because C still caps the team at four. |
| Different actions | Compare “Support must reply within 2 hours.” with “Support must resolve tickets within 8 hours.” | No shared response deadline. Resolving an issue is a separate action. |
| Evidence | Export the result and inspect the JSON. | Match each checked row's quote to the source. A is source 0, B is 1 and C is 2. |

## Run the automated checks

From the project root with Node.js 22 or 24, run the following.

```sh
npm test
node tests/release10-100.mjs
```

The first command rebuilds the page and Worker, runs 86 tests and then checks 19 source examples and five scenarios. The second prints one line per excerpt followed by counts. Look for 60 extracted, 40 reviewed and no incorrect or missed rows. The benchmark prints mismatches without necessarily failing the process.

### Five end-to-end examples

Compare the [inputs](../tests/cases.json) with the [assertions](../tests/case-audit.mjs). Run just these checks with `node tests/case-audit.mjs` after building.

| ID | Expected shared decisions |
| --- | --- |
| C01 | Creation starts at 12:01 PM IST on the minute grid. Submission closes at 4:30 PM IST. The link must be provided. |
| C02 | A minimum 60-day notice conflicts with a 30-day cap. Retaining logs for 90 days conflicts with deletion within 30 days. |
| C03 | Three team policies have no shared size. The highest minimum is five and the lowest maximum is three. |
| C04 | The boilerplate rules conflict. The separate support deadline has no matching second source. |
| C05 | File size is capped at 1,000 MB. The team limits conflict. Check the assumed subject of the Spanish sentence. |

These are tests of the core comparison function. They do not call a live provider by default.

## Reproduce the first score

Make a **second, disposable copy** of the extracted project. Run these commands inside that copy only. The first command overwrites its parser with the archived version.

```sh
node -e "require('node:fs').copyFileSync('results/v10-before-retest.js','src/engine.js')"
npm run build
node tests/release10-100.mjs
```

Expect 37 extracted, 38 reviewed, 19 missed and six incorrect. Compare the [first run](../results/v10-new.log) and [rerun](../results/v10-retest.log) by row number. Keep the original project folder for all other tests.

## Replay the earlier 500 examples

Use the shipping build in the original folder. Each row shows the expected extraction and review counts. These are previously seen examples.

| Command | Extracted | Reviewed |
| --- | ---: | ---: |
| `node tests/unseen50.mjs` | 32 | 18 |
| `node tests/holdout50.mjs` | 25 | 25 |
| `node tests/unseen100.mjs` | 60 | 40 |
| `node tests/release7-100.mjs` | 56 | 44 |
| `node tests/release8-100.mjs` | 57 | 43 |
| `node tests/release9-100.mjs` | 66 | 34 |

## Troubleshooting

| Symptom | Next check |
| --- | --- |
| GitHub shows HTML code | Extract the project ZIP and open the local HTML file with a browser. |
| Edits to source have no effect | Run `npm run build` and reload the generated page. |
| No common decision | Check the actor, event, units and time basis. Read any clauses sent for review. Keep all qualifications intact. |
| No apply button | The UI requires an unambiguous number in the original quote. Edit the text manually and compare again. |
| PDFs or scans unavailable | Follow the [Python instructions](setup.md#run-local-multilingual-matching-and-ocr). Scans require English Tesseract data. |
| No Gemini checkbox | Check the Worker’s `/api/health` response. A false `cloud` value means the key is absent. Never put a key into the HTML. |

For optional tests, see the [standalone browser script](../tests/browser.py), [archived browser results](../results/v10-browser.log), [Python test log](../results/v10-python.log) and [live Gemini instructions](setup.md#verify-a-real-gemini-response). The browser script requires Python Playwright and Chromium. Run it from the project root with `python tests/browser.py` after installing both. The archived logs are historical evidence.
