<div align="center">

<img src="docs/mark.svg" width="68" height="68" alt="">

# ButYouSaid

[Browse the original 11 local commits](https://github.com/AnanthKumar1810/ButYouSaid/commits/development-history/) · [Verify the import](history/README.md)

**Can you follow both sets of instructions?**

Compare two or three documents, see the exact words behind a conflict, and test a change before you make it.

[**Open the demo**](https://butyousaid-compare-1810.sananthkumar3.chatgpt.site) · [Try it in a minute](#try-it-in-a-minute) · [Run locally](docs/setup.md) · [Deploy on Vercel](docs/setup.md#deploy-on-vercel) · [Verify the results](docs/verification.md) · [Release report](RELEASE-10.md)

No account, API key or installation required for the browser demo.

</div>

## Try it in a minute

An event page requires **at least five members**. The registration form accepts **at most three**. Can a team of four register?

1. Open the [demo](https://butyousaid-compare-1810.sananthkumar3.chatgpt.site), select **Team size** and click **Compare instructions**. You should see two shared decisions. Each decision appears in both documents, even when the rules disagree.
2. Enter **4** under **Test a decision**. Both documents fail. Use **Locate in A** to check the highlighted sentence.
3. Select **Compromise · 4 members**. Both limits move to four in the preview. The dashed marks show the original limits. Choose **Undo** to discard the preview.
4. Preview the compromise again and select **Apply to source and recheck**. The editable copies now agree on four. The live demo link is still required by A and prohibited by B.
5. Open **Clarification draft** to see what you could ask the organizer. **Export analysis · JSON** saves the checked evidence and results.

| Team size | A requires ≥ 5 | B requires ≤ 3 | Both pass? |
| ---: | :---: | :---: | :---: |
| 3 | Fail | Pass | No |
| 4 | Fail | Fail | No |
| 5 | Pass | Fail | No |

A compromise changes the rules. Only the organizer can approve it. The app edits your working text and leaves the original files alone.

## Try a different question

| Select | What to test | Expected result |
| --- | --- | --- |
| **Larpathon** | Is noon late enough for repository creation? | Noon passes the 11:45 AM rule and fails the strict noon rule. **12:01 PM IST** is the first shared whole minute. The earlier submission cutoff is **4:30 PM IST**. |
| **Service agreement** | What if the vendor replies after three hours? | Three hours satisfies the eight-hour promise alone. The shared limits are **two hours** for the first reply and **15 days** for payment. |
| **Team size** | Change the maximum from 3 to 6 and compare again. | **Five or six** members satisfy both. Changing a number leaves the separate link requirement unresolved. |

The event preset uses editable paraphrases from [Devpost rules](https://larpathon1.devpost.com/rules), the [event overview](https://larpathon1.devpost.com/) and [Zynvo](https://www.zynvosocial.com/events/9314bf17-b773-4375-bbe5-a4608d11bf6d). Confirm actual deadlines with the organizers.

## Check your own documents

Paste one rule per sentence. Keep the actor, starting event, exceptions and units in the text. Choose **Add document** for a third source. Try comparing the following two clauses.

**Document A**

> Each team must have at least 5 members.

**Document B**

> Teams may have at most 3 participants.

Read the quotes before using the result. A shared range covers only the cited rules. **No shared value** means those limits conflict. **No confirmed match** means the app could not establish a common decision. Check excluded clauses and missing sources before assuming agreement.

## Choose how to run it

| Mode | What you need | Where the text goes |
| --- | --- | --- |
| [Hosted demo](https://butyousaid-compare-1810.sananthkumar3.chatgpt.site) | Modern browser, default on-device mode | The browser compares the text locally. |
| [Standalone HTML](ButYouSaid.html) | Download the project, extract it and double-click **ButYouSaid.html** | The file runs offline. Paste text or import TXT and Markdown. |
| [Local MiniLM](docs/setup.md#run-local-multilingual-matching-and-ocr) | Python 3.12, Node.js, separate model assets and optional Tesseract | A local server handles multilingual matching, PDFs and English image OCR. |
| [Optional Gemini](docs/setup.md#verify-a-real-gemini-response) | A Worker with a server-side key and explicit opt-in | The Worker sends all supplied text to Google. Use public samples only. |

The browser workflow works without either model. JSON exports contain source quotes. Review them before sharing.

## How a comparison works

```mermaid
flowchart TD
    A["Two or three documents"] --> B["Find candidate clauses and keep source positions"]
    B --> C["Identify the action, scope, unit and limit"]
    C --> D{"Same decision and compatible limits to compare?"}
    D -->|Unclear| E["Show separate evidence or request review"]
    D -->|Yes| F["Intersect allowed numbers or actions"]
    F --> G{"Any shared choice?"}
    G -->|Yes| H["Show a shared value and test alternatives"]
    G -->|No| I["Explain the conflict and preview available edits"]
```

The [comparison engine](src/engine.js) uses language patterns and a small text classifier. Optional models suggest interpretations. Code checks numerical bounds and computes which values pass. A correct calculation can still answer the wrong question if the parser misses a condition.

Clock decisions use whole minutes. “After noon” excludes noon, but an instant like 12:00:30 can satisfy the rule even though the slider skips it. Optional and permitted actions both allow either choice in this simplified model.

## Verify Release 10

From the extracted folder containing [package.json](package.json), use Node.js 22 or 24. The core tests need no npm install.

```sh
npm test
node tests/release10-100.mjs
```

Expect **86 passing automated tests**, 19 source examples and five case studies. The second command should end with **60 extracted** and **40 reviewed**. Check the counts even if the command exits successfully.

| Stage | Correct extractions | Correct referrals for review | Total matched |
| --- | ---: | ---: | ---: |
| First evaluation on new excerpts | 37 | 38 | **75/100** |
| Same excerpts after fixes | 60 | 40 | **100/100** |

The second row measures regression coverage. Forty examples specifically required the app to ask for review. Neither row measures complete document accuracy. Live Gemini inference remains unverified.

[Reproduce both runs](docs/verification.md) · [Inspect all 100 sources and outcomes](results/v10-cases.csv) · [Read the release report](RELEASE-10.md)

## Explore the code

| If you want to change… | Start here |
| --- | --- |
| Which clauses match or how limits are solved | [Engine](src/engine.js) and [grammar tests](tests/grammar.mjs) |
| Evidence cards, slider or repair workflow | [Interface](src/ui.js), [layout](src/index.html) and [styles](src/style.css) |
| Worker requests and Gemini verification | [Server](src/server.js) and [live test](tests/live.mjs) |
| Local inference, import or evidence checks | [Encoder](semantic.py), [bridge](scripts/bridge.mjs), [importer](import_local.py) and [FastAPI](main.py) |

Edit the source files and run `npm run build` to regenerate the standalone page and Worker. See the [setup guide](docs/setup.md) for platform instructions and [verification guide](docs/verification.md) for troubleshooting.

[Verify the 11 original local commits](history/README.md) · [Download Git bundle](history/ButYouSaid.bundle)
