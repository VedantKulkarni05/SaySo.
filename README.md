<img src="public/brand/mark.png" width="72" alt="SaySo logo">

# SaySo.

**Government schemes, made simpler.**

SaySo helps people in Maharashtra find government schemes, understand the requirements and prepare to apply. No sign-in or document upload is required.

**Data source** · All 126 reviewed scheme records were extracted from [MahaDBT 2.0](https://mahadbt2.maharashtra.gov.in/) on **24 December 2026**. Check the official portal for current rules and deadlines.

## Features

- **Explore schemes** — Search by name or keyword, filter by category and department, and review benefits, documents and application steps.
- **Check eligibility** — Walk through selected requirements for three college scholarships. Your answers stay in your browser. The department makes the final decision.
- **Ask SaySo** — Ask questions in English, Marathi or Hindi and see the original scheme information alongside the answer. You can also dictate a question or listen to a short response.

## How Ask SaySo works

SaySo searches reviewed JSON records by scheme name, department and keywords. When several departments use the same title, it asks you to choose one.

- **Google Gemini** explains the selected public scheme details in your chosen language. SaySo uses your question to find records and sends only public scheme details and the target language to Gemini. Eligibility questions and requests with missing details use the official record directly.
- **Sarvam AI** powers optional voice input and playback. Choose **Transcribe** to send a recording to Sarvam, then review the text before sending your question. **Read aloud** sends the response text to Sarvam on request.

Keyword matching can miss unfamiliar phrasing or return unrelated results. For best results, include the scheme name and what you need.

## Run locally

Use Node.js 22 or later and npm. Run these commands from the repository root.

```bash
npm ci
npm run dev
```

Open [Ask SaySo](http://localhost:3000/ask) and try **“What documents do I need for Eklavya Scholarship?”** The app builds its dataset automatically and works without API keys.

### Optional API keys

Copy [.env.example](.env.example) to `.env.local` and fill in the keys for the features you want.

```env
GEMINI_API_KEY=
SARVAM_API_KEY=
```

Keep keys server-side, leave `.env.local` out of Git and restart the dev server after changes. Set `GEMINI_MODEL` to override the default `gemini-3.1-flash-lite`.

## Tech stack

| Area | Tools |
| --- | --- |
| Web app and API | Next.js App Router, React, TypeScript |
| UI | Tailwind CSS, Hugeicons, Lenis |
| Data preparation and validation | Python, JSON, Zod |
| AI and voice | Google Gemini, Sarvam AI |
| Testing | Node.js test runner, Python unittest |

## Development

```bash
npm run lint
npm run typecheck
npm run test:ask
npm run test:voice
```

The Ask and voice tests run without live provider calls. See the [architecture guide](docs/architecture.md) for search, eligibility checks, provider limits and testing. The [data pipeline guide](pipeline/README.md) covers extraction and review.
