# SaySo design system

Source: [approved SaySo Figma design](https://www.figma.com/design/UENaGWy9ihOw5dshODouZ5/SaySo). The Tailwind v4 theme lives in `src/styles/tokens.css`; font loading is centralized in `src/styles/fonts.ts`.

## Colors

| Role | Figma token | Tailwind utilities | Value |
| --- | --- | --- | --- |
| Page background | paper | `bg-background` | `#FFF9F1` |
| Cards and controls | surface | `bg-surface` | `#FFFEFC` |
| Subdued panels | soft | `bg-subtle` | `#F6E9DA` |
| Main text and primary actions | ink | `text-foreground`, `bg-primary` | `#291B14` |
| On primary action | white | `text-primary-foreground` | `#FFFFFF` |
| Secondary text | muted | `text-muted` | `#65554B` |
| Brand accent and links | rust | `text-accent` | `#A43F19` |
| Dividers and borders | line | `border-border` | `#E8D9CB` |
| Desktop hero text | heroInk | `text-hero-foreground` | `#291306` |
| Dark surfaces | dark | `bg-dark-surface` | `#2C2018` |
| Positive guidance | green | `text-success` | `#235E49` |
| Positive guidance background | greenSoft | `bg-success-surface` | `#E6F2E9` |

## Typography

- **DM Sans:** primary Latin UI typeface (`font-sans`).
- **Noto Sans Devanagari:** Marathi and Hindi UI (`font-devanagari`); elements with the appropriate `lang` attribute automatically use it.
- **Fraunces Italic:** the editorial English hero accent (`font-editorial italic`).

All three are configured through `next/font/google` with font swapping. The first dev/production build needs access to Google Fonts to download the optimized font files.

| Role | Utility | Figma size / line height |
| --- | --- | --- |
| Label | `text-label` | 14 / 20px |
| Button | `text-control` | 16 / 22px (24px for Devanagari buttons) |
| Body | `text-body` | 16px / 1.42 |
| Large body | `text-body-lg` | 18px / 1.42 |
| Card heading | `text-card-title` | 22px / 1.42 |
| Compact section heading | `text-heading-compact` | 31px / 1.42 |
| Desktop section heading | `text-heading` | 44px / 1.42 |
| Compact hero | `text-display-compact` | 46 / 50px |
| Desktop hero | `text-display` | 76 / 86px |
| Compact editorial accent | `text-editorial-compact` | 38 / 47px |
| Desktop editorial accent | `text-editorial` | 79 / 92px |

These are the initial shared styles, not an exhaustive inventory of every text layer. Use the specific Figma screen as the source of truth for locale-specific hero sizing and one-off text roles.

## Shape, spacing and elevation

| Utility | Value |
| --- | --- |
| `rounded-control` | 10px |
| `rounded-accordion` | 12px |
| `rounded-card` | 16px |
| `rounded-popover` | 18px |
| `rounded-hero` | 26px |
| `rounded-pill` | 100px |
| `shadow-nav` | Floating navigation shadow |
| `shadow-popover` | Hero question card shadow |
| `max-w-content` | 1248px |
| `px-gutter-mobile`, `px-gutter-tablet` | 24px, 48px |
| `py-section` | 60px |

Use Tailwind's native 4px spacing scale for common gaps and padding. Only introduce named spacing tokens where a dimension has a clear recurring purpose.

## Initial shared components

- `Button` (native button), `ButtonLink` (Next.js link): primary and secondary Figma pill variants (4:19, 4:21, 12:93, 12:95). Use a link for navigation and a button for user actions.
- `QuestionSuggestion`: semantic, keyboard-accessible question chip (4:23).

The focus, hover, disabled, and reduced-motion behavior are implementation additions that complement the Figma base states. Shared primitives live in `src/components/ui/`. Features own their business logic and page-specific compositions.

```tsx
import { Button, ButtonLink } from "@/components/ui/button";

<Button type="submit">Continue</Button>
<ButtonLink href="/eligibility" variant="secondary">
  Check eligibility
</ButtonLink>
```

Avoid repeating raw hex values in TSX or adding components that are just wrappers around a single utility. Add new tokens and variants only when the approved designs establish a recurring pattern.

## Landing navigation

`src/components/layout/navbar.tsx` follows the desktop floating navigation (Figma 4:33, prototype 40:854) and tablet/mobile two-row design (24:396, 24:408, 6:32, 23:395; prototype 40:857). It is sticky, uses a 1216px maximum width, and switches to the compact header below Tailwind's `lg` breakpoint. The text wordmark matches the Figma navbar rather than the separate app-icon lockup.

The reusable `LanguageSwitcher` accepts the active locale and localized page URLs from the future routing layer. English is active until translations are implemented; unavailable languages are disabled.

Pass only implemented destinations to the navbar. The initial placeholder deliberately disables section shortcuts and Ask SaySo instead of linking to missing content or returning 404s. Once the landing sections and Ask page are ready:

```tsx
<Navbar
  locale="en"
  availableSections={["explore-schemes", "how-it-works", "sources", "faq"]}
  askHref="/ask"
/>
```

Those section IDs are the contract for the landing page; provide scroll clearance for the sticky header when implementing them. The desktop/header navigation uses `text-nav`, `text-wordmark`, and `max-w-navbar`; mobile uses `text-wordmark-compact`.

## Footer

`src/components/layout/footer.tsx` implements the responsive Figma footer (desktop 4:145, tablet 24:526, mobile 6:135). It includes the final CTA, grouped navigation, MahaDBT 2.0 link, independent-guide disclaimer, and decorative artwork.

Pass the same implemented destinations as the navbar. The current home page enables all four landing-section anchors, the back-to-top link and the official-portal link. The Ask CTA remains disabled until its destination exists.

```tsx
<Footer
  availableSections={["explore-schemes", "how-it-works", "sources", "faq"]}
  askHref="/ask"
  artworkSrc="/artwork/HalftoneTajmahal.png"
/>
```

The artwork uses the locally supplied `public/artwork/HalftoneTajmahal.png` original and Next.js image optimization. The image area reserves 190px on phones, 300px on tablets and 390px on desktop, with the Figma warm gradient and responsive cropping. Omitting `artworkSrc` intentionally keeps the same empty slot without rendering a broken image. The source artwork is large; retain the original, and evaluate an optimized source export before committing if repository size becomes a concern.

The footer uses shared `rounded-panel`, `text-body-emphasis` and `text-brand-purpose` tokens alongside `text-footer-heading` and `text-footer-accent` (with compact variants). The gradient lives in the `footer-artwork-fade` utility, referencing the existing subtle color token.

## Shared UI for landing, Ask and eligibility

| Component | Purpose | Figma reference |
| --- | --- | --- |
| `CategoryCard` | Responsive detailed card/compact row; navigates via `href` or opens a preview via `onSelect` | 20:367, 50:854 |
| `FaqItem` | Keyboard-accessible native accordion; accepts question and answer content | 20:451 |
| `Dialog` | Native modal with close button, Escape and focus handling | 20:371 |
| `ChoiceButton` | Full-width eligibility category option, link or action | 82:1088 |
| `RadioGroup` | Native radio tiles; controlled or uncontrolled | 82:1157 |
| `StepProgress` | Step indicator with a zero-based current step | 82:1073 |
| `QuestionComposer` | Controlled question field, submit handler and optional voice handler | 62:1233 |
| `Notice` | Neutral, verification and positive guidance blocks | 68:918, 82:1227 |
| `SourceCard` | Official-source citation card with external portal link | 62:1295, 82:1241 |

The compact category rows are intended to be grouped in a bordered, rounded wrapper with dividers between rows; desktop cards provide their own border. The composer exposes handlers rather than making Gemini/Sarvam requests. Eligibility choices collect values rather than evaluating eligibility. Source cards take a source URL from verified data; do not hardcode example scheme content or infer that someone qualifies.

Components remain presentational except where a browser API is required (the dialog). Compose callback-based controls inside client features. FAQ disclosures work without JavaScript. Pass labels and content from locale messages once localization is implemented.

## Landing page — hero and coverage (Phase 1)

The landing-specific composition lives in `src/features/landing/`. Static approved copy lives in `content.ts`; this copy is not a source of individual scheme data. The route continues to compose sections in `src/app/page.tsx`.

- `HeroSection`: matches the desktop (4:32), tablet (24:415) and mobile (6:40) layouts. The desktop navbar floats over the same grid cell as the content while remaining sticky; compact layouts retain the normal header flow. The original `public/artwork/HalftoneMumbai.png` is a full hero backdrop on desktop and a 16:9 rounded image below the actions on compact screens. The desktop backdrop uses the token-based `hero-readability-fade` utility. The desktop suggested-question card is part of the hero, not a working chat.
- `CoverageStrip`: matches the desktop (4:62), tablet (24:431) and mobile (6:58) layouts. It presents the Phase 1 geographic/source scope and target languages; it does not indicate that Marathi and Hindi routing are already implemented.
- Hero accents use the existing display/editorial typography and shared CTA buttons. `text-hero-description` and `text-question` define the remaining recurring text roles.

Once the respective routes exist, pass their destinations to the hero:

```tsx
<HeroSection
  askHref="/ask"
  eligibilityHref="/eligibility"
  suggestionHref={prefilledQuestionHref}
/>
```

The Ask feature will define the prefilled-question URL contract. Until those routes exist, both CTA buttons remain disabled. The desktop suggested-question link now scrolls to the landing product preview; there are no links to unimplemented routes.

## Landing page — scheme discovery and product preview (Phase 2)

- `CategoriesSection` (desktop 10:79, tablet 24:435, mobile 10:137) composes the six approved category cards in a three-column desktop grid, two-column tablet grid and bordered mobile list. The native dialog loads on first selection and then stays mounted for browser focus restoration and receives the selected category's title, example question and official URL (preview nodes 20:371, 20:385, 20:399, 20:413, 20:427, 20:441). Each official portal link opens a new tab. The eligibility action is disabled until its real destination exists; a future route can supply `eligibilityHrefs` by category ID.
- `ProductPreview` (desktop 4:97, tablet 24:453, mobile 6:88) uses the approved farmer conversation by default. The three example buttons select local illustrative conversations, with an accessible selected state and live region. This is an intentional local interaction in place of the prototype's example-button navigation: no personal questions, Gemini, Sarvam, API calls or eligibility results are involved. The compact composer is visibly disabled. The Marathi example demonstrates the target language, not active locale routing.
- `Button` and `ButtonLink` support the compact size and soft variant for the modal. `QuestionComposer` supports a preview presentation and a disabled-only state; `SourceCard` supports a compact presentation. Their existing defaults are unchanged.
- `content.ts` owns the category labels, approved portal links and example copy. Actual scheme records and eligibility logic remain in the future data/domain features.
- The hero suggested-question link scrolls to `#product-preview`; all four landing-section links are now active.

## Landing page — guide, official source and FAQ (Phases 3–4)

- `HowItWorksSection` (4:130, 24:484, 6:121): ordered three-step guide with desktop cards and stacked tablet/mobile rows.
- `SourcesSection` (10:103, 24:498, 10:162): official-source story and MahaDBT 2.0 proof panel, including the portal link and planned citation details.
- `FaqSection` (10:116, 24:516, 10:171): six native `FaqItem` disclosures using the original Figma questions and answers, with small copy adjustments to distinguish planned functionality from currently available features.
- `Icon`: a shared, typed Hugeicons wrapper for consistent decorative action icons. Icons inherit text color, use a consistent stroke weight and are hidden from assistive technology; interactive controls retain descriptive labels.
- `CategoryPreviewDialog`: deferred with `next/dynamic` in the client-side category section and conditionally rendered on the first category selection. A transition preserves the existing UI during the import. The static guide, sources and FAQ remain server-rendered. The hero artwork is preloaded; footer artwork uses native image lazy loading. Both use Next.js image optimization.

All landing section anchors are enabled in the route and respect the sticky header. Ask, eligibility, actual scheme retrieval and locale routing are still separate work.

## Motion and scrolling

The landing page uses the installed Lenis package through `src/components/motion/smooth-scroll.tsx`. The client enhancement loads after hydration, leaves native touch and keyboard scrolling intact, and destroys the instance when reduced-motion preferences change or the page unmounts. Same-document links retain their fragments and focus the destination; route navigation still uses Next.js Link where appropriate. CSS provides native smooth scrolling before Lenis initializes.

`src/styles/motion.css` centralizes motion duration, easing, distance and blur tokens. Use small, one-time rise animations for below-fold content and the short soft-enter effect for headings, the suggested-question panel and changing conversation examples. The modal uses a brief entrance and backdrop blur, while its nested content scrolls natively. FAQ disclosures remain native and only animate the revealed answer. Do not apply blur to hero artwork, the whole viewport, or content continuously during scrolling. All animation and smooth scrolling respect reduced-motion preferences.

`LandingMotion` observes existing semantic elements marked with `data-reveal`, and measures the sticky header to calculate anchor clearance. Server-rendered content remains visible without JavaScript. Anchor destinations use `data-scroll-target` and `tabIndex={-1}`; the keyboard skip link targets the main landmark.
