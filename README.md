<img src="public/brand/mark.png" width="72" alt="SaySo logo">

# SaySo.

**Government schemes, made simpler.**

SaySo helps people in Maharashtra find government schemes, understand the requirements and prepare to apply. No sign-in or document upload is required.

**Data source** · All 126 reviewed scheme records were extracted from [MahaDBT 2.0](https://mahadbt2.maharashtra.gov.in/) on **24 December 2026**. Check the official portal for current rules and deadlines.

## Features

- **Explore schemes** — Search by name or keyword, filter by category and department, and review benefits, documents and application steps.
- **Check eligibility** — Walk through selected requirements for five college scholarships in English, Marathi or Hindi. Your answers stay in your browser. The department makes the final decision.
- **Ask SaySo** — Ask questions in English, Marathi or Hindi and see the original scheme information alongside the answer. For five scholarships, you can check one requirement at a time inside chat. Private checks run in your browser with voice disabled.

## How Ask SaySo works

SaySo matches your question to reviewed records. It handles common follow-ups locally and asks for clarification when several schemes match.

- **Google Gemini** can receive your general question after basic screening, your language, a public scheme catalogue and any active scheme or pending choices. Avoid sharing personal details. SaySo checks the returned references before requesting an explanation. Eligibility and missing information use the official record directly.
- **Sarvam AI** powers optional voice input and playback. Recording stops after a pause where supported, or after 20 seconds. Choose **Transcribe** to send a recording to Sarvam, then review the text before sending your question. **Read aloud** sends the response text to Sarvam on request. If playback fails, you can try an installed device voice in the same language.

Answers include source passages and retrieval dates. If Gemini is unavailable, SaySo uses local keyword search. For best results, include the scheme name and what you need.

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

### Search indexing

Set `SITE_URL` to the public HTTPS origin before building production. Leave it blank locally and on previews. Without a public origin, pages request no indexing and the sitemap contains no URLs. Rebuild after changing the domain. Check `/robots.txt` and `/sitemap.xml` on the deployed site.

## Tech stack

| Area | Tools |
| --- | --- |
| Web app and API | Next.js App Router, React, TypeScript |
| UI | Tailwind CSS, Hugeicons, Lenis |
| Data preparation and validation | Python, JSON, Zod |
| AI and voice | Google Gemini, Sarvam AI |
| Testing | Node.js test runner, Python unittest |

## Development

Run `npm run lint` and `npm run typecheck` for static checks. The [architecture guide](docs/architecture.md#development-checks) lists the offline test suites. See the [pipeline guide](pipeline/README.md) for data extraction and review.

Check [provider status](http://localhost:3000/api/health) without spending API credits. The endpoint reports recent activity on the current server instance. A configured service shows `unknown` until it receives traffic.

### Production smoke test

```bash
SITE_URL=https://sayso.example npm run test:production
```

The script builds the app and tests a temporary local server with Gemini and Sarvam disabled. It needs access to Google Fonts. Rebuild with the real public origin before deploying.
