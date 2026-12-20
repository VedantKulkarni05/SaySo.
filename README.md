![SaySo brand mark](public/brand/mark.png)

# SaySo.

**Government schemes, made simpler.**

## About

SaySo is an AI-powered platform that helps people discover, understand, and check their eligibility for government schemes. It focuses on Maharashtra in its first phase, starting with MahaDBT 2.0.

Our goal is to make complex government scheme information easier to access through clear explanations, multilingual support, and a simple user experience.

## Planned Features

- **Explore schemes** — Discover relevant government schemes and view their benefits, eligibility criteria, and required documents.
- **Ask SaySo** — Get clear, AI-assisted answers grounded in verified official scheme information.
- **Check eligibility** — Answer a few questions to identify schemes you may qualify for.
- **Multilingual and voice support** — Access information through text and speech in supported languages.

## Tech Stack

The planned stack for SaySo:

| Area | Technologies |
| --- | --- |
| Frontend & Backend | Next.js, TypeScript |
| Styling & UI | Tailwind CSS, Hugeicons, Lenis |
| Data & Processing | Structured JSON, Python |
| AI & Voice | Google Gemini, Sarvam AI |
| Internationalization | next-intl |
| Validation & Testing | Zod, Vitest, Playwright |
| Deployment | Vercel |

## AI & Voice Integration

- **Google Gemini** — Powers Ask SaySo using relevant scheme information retrieved from our verified JSON knowledge base (RAG).
- **Sarvam AI** — Provides speech-to-text and text-to-speech for voice-based conversations in supported Indian languages.

## Getting Started

Requires Node.js 22+ and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [localhost:3000](http://localhost:3000) to run SaySo locally.

## Environment Variables

Add your API keys to `.env.local` for the AI and voice features:

```env
GEMINI_API_KEY=your_gemini_api_key
SARVAM_API_KEY=your_sarvam_api_key
```

Keep these keys server-side and never commit `.env.local` to Git. The initial project scaffold runs without API keys.
