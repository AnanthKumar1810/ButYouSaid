# Run ButYouSaid locally

[Home](../README.md) · [Test guide](verification.md)

Run commands from the folder containing `package.json`. Choose the standalone page for the simplest test. The Python edition needs two separate model files.

## Run the browser and Worker editions

Node 22 or 24 is sufficient. Run `npm test` to rebuild and run the JavaScript suites. Open ButYouSaid.html in a modern browser. It sends no HTTP requests. For a Worker with the same page, use `npx wrangler dev` in this folder. The deployment entry is worker/index.js. Edit src and rebuild with `npm run build`.

By default the page runs a keyword and centroid classifier, evidence parser and interval solver in the browser. PDF and image import require the Python edition. The Worker API accepts two or three strings in a docs array, up to 6,000 characters each and 64 KiB total. Browser mode allows 60,000 characters per text and 96 candidate clauses.

The optional Worker integration needs a server secret named GEMINI_API_KEY. On a separate Wrangler deployment use `npx wrangler secret put GEMINI_API_KEY`. Set GEMINI_MODEL to override gemini-3.1-flash-lite. The page offers a checkbox only when the server reports a key. Selecting it sends all source texts to Google via the Worker. Use public excerpts only. Configure usage quotas and abuse controls before enabling it publicly. Release 10 was published without a key. Only mock requests were tested.

The model can propose a topic beyond the built-in list for simple explicit integer limits. Source offsets, comparison operators, numeric values and units come from independent parsing. Identical subject text and matching model scope are required for new topics. Suggestions remain labeled for human review. Unsupported formats may be missed. This is a constrained grammar, not general contract analysis. The model cannot grant a permission or modify the supplied document.

## Run local multilingual matching and OCR

For the small source archive, copy the pinned assets with `python scripts/import_assets.py /path/to/ButYouSaid-Semantic.zip` using the original uploaded archive. The full offline archive already contains both assets. If you only have the small source package, the model is unavailable until you supply the original archive. Keep Node on PATH.

On Windows with Python 3.12 run

    py -3.12 -m venv .venv
    .\.venv\Scripts\python.exe -m pip install -r requirements.txt
    .\.venv\Scripts\python.exe main.py

On Linux run

    python3.12 -m venv .venv
    .venv/bin/python -m pip install -r requirements.txt
    .venv/bin/python main.py

Open http://127.0.0.1:8765 and select local MiniLM. English scans require Tesseract with English data. Linux needs libseccomp.so.2. The Linux launcher blocks outbound connections before model loading. Other platforms lack this guard. A quantized multilingual sentence encoder suggests topics, the JS bridge handles normalization, and Python verifies source offsets and calculations. No key is needed.

## Limits

- Use matching actors, events, units and dates. The solver cannot determine legal priority. Read excluded clauses, especially PDF lines split across pages.
- Strict clock endpoints are shown explicitly. Comparisons and sliders sample whole minutes. A window between consecutive minutes can contain valid instants even if the slider has none.
- The action toggle supports simple forms like “A demo is required” and “A demo is prohibited”. Optional and permitted allow either choice in this simplified model.
- Apply edits is available for unambiguous single-number quotations. The inspector changes the simulation only. Exports preserve the original analysis until sources are changed and rechecked.
- The Spanish implicit-subject range is a disclosed team-size assumption. It may describe another kind of group. Confirm it in its original context.

## Verify a real Gemini response

Run `npm run test:live -- https://your-worker.example` against the deployed Worker. Alternatively run `npm run test:live` with GEMINI_API_KEY in the local process environment. This makes a real provider request with synthetic sample text. The check requires an AI-only storage-duration match, two exact quotes and verified conflicting bounds. It fails when no key is configured, when the provider fails, or when local parsing alone would explain the result.

## Deploy on Vercel

Import the GitHub project with the repository root as the project directory. Keep the [configuration](../vercel.json) in effect. The build runs `npm run build && node scripts/vercel.mjs` and publishes only the generated page in `dist`. The two functions in [api](../api) reuse the same comparison code as the Worker. The build checks both routes locally without contacting a model.

Check `/api/health` on the deployed domain and try the Team size preset. Expect `ok` to be true and `cloud` to be false unless a server key is configured. Optional cloud mode requires a private Vercel environment variable named `GEMINI_API_KEY` and a new deployment. Keep it unset for an on-device demo. PDF and OCR remain local Python features.
