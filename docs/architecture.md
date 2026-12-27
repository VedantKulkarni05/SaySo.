# SaySo architecture

SaySo runs as a single Next.js App Router application. Explore, Check Eligibility and Ask SaySo share 126 reviewed records extracted from [MahaDBT 2.0](https://mahadbt2.maharashtra.gov.in/) on **24 December 2026**. Browsing and eligibility checks work without a database, user accounts or external AI services.

## Data preparation

The [Python pipeline](../pipeline/README.md) extracts records from saved public pages. Raw pages, drafts and review reports stay in `pipeline/work/` locally. After [release review](../pipeline/README.md#release-review), each published scheme has its own [JSON file](../data/schemes/) with a stable ID, department, source URL and retrieval date. The [source audit](../pipeline/README.md#source-coverage) describes how the category pages differ.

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

At `/eligibility`, visitors select a scholarship or open `/eligibility?scheme=<id>` from a scheme page. The [rules engine](../src/features/eligibility/engine.ts) evaluates answers in browser memory. Links carry the scheme ID and optional language. Refreshing clears the answers.

The guide covers selected requirements for Open Merit, Rajarshri Chhatrapati Shahu Maharaj Merit Scholarship, Eklavya, Mathematics / Physics and Government Vidyaniketan. Eklavya, Mathematics / Physics and Government Vidyaniketan require official confirmation of marks or study level even when all automated checks pass. Other schemes show their published criteria and official source.

- Questions depend on earlier answers. Changing an Open Merit application from renewal to a first application clears the renewal follow-up.
- Skipped or uncertain answers stay unresolved. Rules that require manual review remain visible alongside the automated results.
- Each result explains the relevant requirements and links to the source. The department makes the final eligibility decision.

## Ask SaySo

The landing page displays illustrative conversations locally. Its links pass predefined example IDs to Ask, which prefills the corresponding question and language. The visitor must submit the question to start a real conversation.

The [chat](../src/features/ask/chat.tsx) at `/ask` keeps conversations in memory. Each `POST /api/ask` sends the current question, language and optional scheme references and requested fields. The server validates the request and rejects common personal identifiers. Visitors should avoid sharing sensitive information.

1. When configured, Gemini can receive the screened question, language, compact public catalogue and optional references for the selected scheme and pending choices. Screening cannot guarantee anonymity. Chat history and questionnaire answers stay in the browser. [Retrieval](../src/lib/server/ask/retrieval.ts) checks the structured decision and resolves references against released records. A direct choice can skip interpretation. A broad request can return up to three suggestions. Ambiguous names prompt a choice. A follow-up such as “What documents?” can use the selected ID.
2. [The API](../src/lib/server/ask/handler.ts) returns original evidence directly for eligibility questions and flags missing fields. It skips generation when requested information is incomplete.
3. For other matched answers, [Gemini](../src/lib/server/ask/gemini.ts) receives the selected public record details and target language. This second request omits the question. The server checks the record ID, field and supporting quote. If generation fails or validation rejects the explanation, the original evidence remains available.

### Public explanation cache

The API uses a bounded [in-memory cache](../src/lib/server/ask/explanation-cache.ts) for successful Gemini explanations of public scheme evidence. Each entry contains the explanation, its field and the exact supporting quote. Keys hash the published dataset version, model and explanation format version, scheme identity, evidence fields and language. Entries expire after 30 minutes. The cache holds at most 256 entries and evicts the least recently used entry when full.

Every general question still goes through request validation, screening and query understanding. Fallback-only, partial, missing, cancelled and eligibility answers are excluded. Provider failures never populate the cache. Speech tokens are created per response. No user question, history, questionnaire state or audio is stored. The cache is per running instance and disappears on restart. HTTP responses remain private and non-cacheable. An exact quote and the response validation rules reduce risk, but cannot prove that a generated paraphrase is accurate.

### Source evidence

Ask retains the supporting quote returned by Gemini after checking it against the retrieved field. Original answer sections, study suggestions and reviewed eligibility requirements link to the official category page and identify the source field and retrieval date. The [capture review](../data/evidence-review.json) records the hashes of the five pilot records and their saved pages, with the fields matched during offline extraction. A build exposes the capture-check status only if the review matches the released snapshot hash. Other schemes retain their published evidence and display that the saved page has not been rechecked. The links open the official category page because the source does not offer a stable per-claim URL. No raw HTML is bundled or published.

English is the default. Marathi and Hindi are available for the interface and explanations. Original source text stays in its published language. An off-topic decision produces a fixed redirect. Missing keys, timeouts or invalid decisions fall back to local keyword matching. Both methods can miss indirect phrasing. A matching quote alone cannot establish the accuracy of a paraphrase.

The [conversation logic](../src/features/ask/conversation.ts) resolves numbered replies against the displayed list. During postgraduate discovery, it can ask for a missing graduation stream. Recognized stream replies and confirmations are handled locally. A stream alone never determines eligibility.

[Private checks](../src/features/ask/private-check.tsx) replace the public chat input and voice controls while active. They use the same [rules](../src/features/eligibility/engine.ts) and [review](../src/features/eligibility/review.tsx) as the standalone checker. The browser keeps answers, skipped question IDs and the current edit in memory. Unrecognized replies stay local. Changing renewal status discards answers and skips for hidden questions.

Pausing discards the private draft and restores the online composer. A same-scheme question preserves the check. Changing schemes, ending the check or resetting chat clears the answers. No private answers are added to chat history or links. The private and standalone guides share local English, Marathi and Hindi question, reason, notice and control translations. Switching language does not change rule evaluation or answers. Original source passages and scheme names remain in English. Model explanations remain in their original response language when switching the current interface language.

### Provider availability

`GET /api/health` returns coarse statuses for Gemini and for Sarvam transcription and playback separately. It never contacts providers. Each Node process keeps up to three outcomes per service, including timeouts. Only the last 15 minutes count. Missing keys give `disabled`, no recent observations give `unknown`, all successes give `available`, three consecutive failures give `unavailable` and other cases give `degraded`. A rejected model response counts as a failure. User cancellations, local limits and cache hits do not affect status. Separate serverless instances may see different histories. No questions, audio or error details are retained by the monitor.

### Optional voice and provider limits

Only Ask SaySo offers [voice controls](../src/features/voice/). When Web Audio is available, the browser samples microphone levels every 50 ms. Roughly six seconds without detected speech discards the silent clip. After sustained sound, about 1.5 seconds of quiet stops recording for review. This is an energy threshold, so background noise can delay stopping. Manual stop and the 20-second cap remain available even if analysis is unsupported. The clip stays in browser memory until the visitor chooses **Transcribe** or discards it. The visitor can edit the transcript before sending the question. **Read aloud** requests audio for a signed response and caches playback in memory. If playback fails, the visitor can request a local browser voice matching the response language. The fallback uses only the public response text and does not retry Sarvam. Missing voices leave the text available. A new question, language change, reset, private check or unmount cancels playback.

| Endpoint | Provider | Calls per minute per running instance |
| --- | --- | --- |
| `POST /api/ask` | Gemini interpretation and explanation combined | 20 |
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
| `npm run test:health` | Passive provider status, cancellation, recovery and expiry |

See the [design system](design-system.md) for shared UI components and Tailwind tokens.

### API and deployment checks

All three POST routes reject foreign browser origins and return private, non-cacheable responses. [Shared HTTP checks](../src/lib/server/http.mjs) count streamed bytes before parsing. Ask and playback requests allow 4 KiB. Transcription accepts up to 20 seconds of mono 16 kHz PCM audio. Oversized provider responses trigger local fallback or a voice error.

Browser headers are optional for direct clients. Before public use, check the host’s request limits and provider quotas across instances. Keep provider credentials out of client bundles and avoid logging request bodies, questions, transcripts or audio. Leave a provider key unset to disable that integration.

On the HTTPS preview, verify that the proxy preserves the public Host header and that Ask, transcription and playback accept same-origin requests. Check the [response headers](../next.config.ts) on the served pages. The microphone policy allows same-origin use and the framing policy prevents embedding. Link directly to SaySo from a portfolio.

### Routing evaluation

Run `npm run eval:ask` for offline fallback checks. The evaluation covers 36 earlier cases and 72 extra synthetic regression cases, including variants with an active scheme. It reports 24 separate holdout cases as a small check on generalization. A safe rejection can be either off-topic or unknown. The evaluation checks scheme and field selection, not the quality of generated prose.

For a live run after building the data, use `node --env-file=.env.local --experimental-strip-types scripts/evaluate-ask.mjs --live` with your actual local environment filename. Add `--limit=3` for a smoke test. The full run sends up to 132 synthetic classification requests. Isolated failures count as misses. The run stops early on request or quota errors, DNS failure or three consecutive failures. Use fresh examples to estimate accuracy on unseen questions.
