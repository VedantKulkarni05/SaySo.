# SaySo architecture

## Scope and decisions

- One Next.js App Router application for frontend and backend (modular monolith; TypeScript).
- Separate Python pipeline for preparing and human-verifying official MahaDBT 2.0 scheme data.
- Option B: one version-controlled JSON file per verified scheme.
- Consolidated dataset generated for the application before development and production builds.
- No database, authentication, user-profile storage, or separate backend service.
- Gemini for answering questions, Sarvam AI for speech-to-text and text-to-speech.
- Lightweight keyword/relevance retrieval over verified JSON; deterministic TypeScript eligibility in the browser.

## Folder responsibilities

| Path | Responsibility |
| --- | --- |
| `src/app/` | Next.js routes, layouts and route handlers. |
| `src/features/landing/` | Landing page sections and static presentation copy. |
| `src/features/schemes/` | Scheme discovery and details. |
| `src/features/ask/` | Ask SaySo UI and feature logic. |
| `src/features/eligibility/` | Eligibility form and deterministic rule evaluation. |
| `src/features/voice/` | Voice interaction components and client helpers. |
| `src/components/ui/` | Shared UI primitives. |
| `src/components/layout/` | Shared page structure. |
| `src/lib/` | Cross-feature utilities; provider secrets and retrieval stay in `src/lib/server/`. |
| `src/types/` | Shared domain types when genuinely needed across features. |
| `src/styles/tokens.css` | Figma-derived Tailwind v4 design tokens. |
| `data/schemes/` | Human-verified, canonical scheme JSON files. |
| `data/generated/` | Build output; not edited manually or committed. |
| `pipeline/` | Independent Python data preparation workflow. |
| `messages/` | Future next-intl locale messages. |
| `scripts/` | Repository build and maintenance tasks. |
| `tests/` | Unit and end-to-end tests. |

## Data flow

Official sources → collect → extract → clean → validate → human verification → publish verified individual JSON files → build consolidated dataset → scheme pages, retrieval and eligibility.

Example of the intended file organization (no actual records yet):

```text
data/
  schemes/
    scheme-001.json
    scheme-002.json
  generated/
    schemes.json
```

The build script checks basic JSON object shape and concatenates records in deterministic filename order. It does not certify the accuracy or completeness of a scheme. Formal Zod/Python validation, source provenance and eligibility fields will be defined after reviewing the source information.

## Route plan

| Route | Purpose |
| --- | --- |
| `/` | Home (hero, coverage, category previews and product preview implemented). |
| `/schemes` | Scheme discovery. |
| `/schemes/[slug]` | Scheme details. |
| `/ask` | Ask SaySo. |
| `/eligibility` | Check eligibility. |
| `POST /api/ask` | Retrieve relevant verified scheme context and call Gemini. |
| `POST /api/stt` | Server-side Sarvam speech-to-text. |
| `POST /api/tts` | Server-side Sarvam text-to-speech. |

The home route is implemented incrementally, including the hero, coverage strip, category previews and example conversation. Other route directories are reserved, not functional endpoints.

## Design system

Tailwind v4 uses the approved Figma-derived theme and font configuration. See [the design system](design-system.md) for token values and component conventions. Centralize semantic colors, typography, spacing, radii and shadows in `src/styles/tokens.css` using Tailwind's CSS-first theme. Build shared primitives under `components/ui`; keep domain-specific compositions under `features`. Route pages compose features rather than holding business logic. Avoid duplicating styles or introducing abstractions before patterns emerge.

## Planned tooling (not installed yet)

- next-intl for localization and Hugeicons for icons/animation.
- Zod for scheme data and API input validation.
- Vitest and Playwright for unit and browser testing.
- Gemini and Sarvam provider integrations.
- GitHub and Vercel for source control and deployment.

Add these in the implementation phases that need them, rather than coupling the initial scaffold to unneeded integrations.
