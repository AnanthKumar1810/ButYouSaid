# Release checks

The original build passed 148 of 150 checks. Its final 12-case holdout included two linked failures. The updated parser was developed using those failures. The complete rerun is a regression suite, with overlapping inputs and constructed pairs. It gives no independent accuracy estimate. The Spanish composition rule assumes a team and displays that assumption.

## Reproduction

Run npm test for 46 JS tests and 19 prior examples. These include a discrete 2,500-pair oracle, strict clock boundaries, modal rules, multi-source repairs and mocked provider responses. The mock exercises success, operator reversal, incorrect values, invented quotes, exceptions, actor mismatch and upstream failure. No live Google inference was measured.

With the local assets installed on Linux run

    python isolated_tests.py
    python evaluate.py results/replay.csv unseen confirm finalblind locked dev holdout finalcheck
    python tests/browser.py
    python tests/local_browser.py

The two browser scripts require Python Playwright and a Chromium installation. Set BYS_CHROMIUM to the executable path. The standalone and loopback tests use fresh contexts at 1366 and 360 pixels. The local server tests include generated scanned and text PDFs. Full-document coverage, Windows, physical devices and live Gemini remain unverified in this release.

A separate production browser smoke test exercised the three examples, compromise preview, application of both edits and a custom termination-notice pair. This was a normal cloud browser session. The deployment audience was set to public. The two-width runs were local.

The older result snapshots and original model files remain available in the original ZIP. This source distribution excludes the two large assets via .gitignore.

## Replay outcome

150 of 150 passed using local MiniLM and the updated parser. All excerpts and expected outputs match the original CSV, including repeated rows. All 11 Python tests passed. See results/replay.csv and the test logs.
