# SaySo architecture

SaySo runs as a single Next.js App Router application. Explore, Check Eligibility and Ask SaySo share 126 reviewed records extracted from [MahaDBT 2.0](https://mahadbt2.maharashtra.gov.in/) on **24 December 2026**. Browsing and eligibility checks work without a database, user accounts or external AI services.

## Data preparation

The [Python pipeline](../pipeline/README.md) extracts records from saved public pages. Raw pages, drafts and review reports stay in `pipeline/work/` locally. After [release review](../pipeline/README.md#release-review), each published scheme has its own [JSON file](../data/schemes/) with a stable ID, department, source URL and retrieval date. The [source audit](mahadbt-source-audit.md) describes how the category pages differ.

`npm run data:build` runs automatically before development and production builds. It creates two files in the ignored `data/generated/` directory.

| Output | Validation |
| --- | --- |
| `schemes.json` | [The dataset builder](../scripts/build-schemes.mjs) validates records with Zod, checks IDs against filenames and combines records in filename order. |
| `eligibility.json` | [The eligibility builder](../scripts/check-eligibility.mjs) checks source text, source hashes and the [reviewed rule hashes](../data/eligibility-review.json) before including a questionnaire. |

When a source record or its eligibility rules change, review the affected checks before updating the hashes. A passing build confirms consistency with the reviewed snapshot. The official portal may have changed since retrieval.

## Explore schemes

The home page links to `/schemes` with a category filter. The directory stores search and pagination in `q`, `category`, `department` and `page`. For example, `/schemes?category=college-student&page=2` opens the second page of college schemes. Detail links use `/schemes/[id]` and preserve these filters for the return trip. IDs distinguish schemes with identical titles across departments.

[Directory search](../src/features/schemes/index.ts) requires every search term to match the title, department, category, summary or benefits. Exact titles rank first. Results show six schemes per page. Categories without reviewed records, such as Farmers, point visitors to the official portal.

## Check eligibility

At `/eligibility`, visitors select a scholarship or open `/eligibility?scheme=<id>` from a scheme page. The [rules engine](../src/features/eligibility/engine.ts) evaluates answers in browser memory. Only the scheme ID goes in the URL. Refreshing clears the answers.

The guide covers selected requirements for Open Merit, Rajarshri Chhatrapati Shahu Maharaj Merit Scholarship and Eklavya. Other schemes show their published criteria and official source.

- Questions depend on earlier answers. Changing an Open Merit application from renewal to a first application clears the renewal follow-up.
- Skipped or uncertain answers stay unresolved. Rules that require manual review remain visible alongside the automated results.
- Each result explains the relevant requirements and links to the source. The department makes the final eligibility decision.

## Ask SaySo

The [chat](../src/features/ask/chat.tsx) at `/ask` keeps conversations in memory. Each `POST /api/ask` sends the current question, language and optional selected scheme ID. The server validates the request and rejects common personal identifiers. Visitors should avoid sharing sensitive information.

1. [Retrieval](../src/lib/server/ask/retrieval.ts) uses keywords and aliases to identify a scheme and the requested fields. A broad request can return up to three suggestions. Ambiguous names prompt a choice. A follow-up such as “What documents?” can use the selected ID.
2. [The API](../src/lib/server/ask/handler.ts) returns original evidence directly for eligibility questions and flags missing fields. It skips generation when requested information is incomplete.
3. For other matched answers, [Gemini](../src/lib/server/ask/gemini.ts) receives the selected public record details and target language. The raw question stays out of the provider request. The server checks the record ID, field and supporting quote. If generation fails or validation rejects the explanation, the original evidence remains available.

English is the default. Marathi and Hindi are available for the interface and explanations. Original source text stays in its published language. Keyword matching can miss indirect phrasing or select a scheme mentioned in an unrelated question. A matching quote alone cannot establish the accuracy of a paraphrase.

### Optional voice and provider limits

Only Ask SaySo offers [voice controls](../src/features/voice/). Recording stops after 20 seconds. The clip stays in browser memory until the visitor chooses **Transcribe** or discards it. The visitor can edit the transcript before sending the question. **Read aloud** requests audio for a signed response and caches playback in memory.

| Endpoint | Provider | Calls per minute per running instance |
| --- | --- | --- |
| `POST /api/ask` | Gemini explanations | 20 |
| `POST /api/stt` | Sarvam speech recognition | 6 |
| `POST /api/tts` | Sarvam speech synthesis | 6 |

Keep API keys on the server. See [local setup](../README.md#optional-api-keys) for configuration. In-memory limits reset on restart and apply independently to each instance. Review provider quotas and [Sarvam retention settings](https://docs.sarvam.ai/api/platform/data-retention) before deployment.

## Development checks

| Command | Coverage |
| --- | --- |
| `npm run test:data` | Dataset validation and publication checks |
| `npm run test:schemes` | Search, filters, pagination and scheme links |
| `npm run test:eligibility` | Rule validation, branching and outcomes. Requires Python 3. |
| `npm run test:ask` | Retrieval, clarification, evidence checks and provider fallback |
| `npm run test:voice` | Recording lifecycle, audio validation, signed playback and limits |

See the [design system](design-system.md) for shared UI components and Tailwind tokens.
