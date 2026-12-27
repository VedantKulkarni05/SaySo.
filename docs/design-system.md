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

## Shared components

Use `ButtonLink` for navigation and `Button` for actions. Shared controls live in `src/components/ui/`. Features own the request logic, eligibility evaluation and answer state.

## Landing navigation

`src/components/layout/navbar.tsx` follows the desktop floating navigation (Figma 4:33, prototype 40:854) and tablet/mobile two-row design (24:396, 24:408, 6:32, 23:395; prototype 40:857). It is sticky, uses a 1216px maximum width, and switches to the compact header below Tailwind's `lg` breakpoint. The text wordmark matches the Figma navbar rather than the separate app-icon lockup.

The navbar links to `/schemes`, `/ask` and the guide, sources and FAQ on the home page. The compact guide layout hides the extra row of section shortcuts. In Ask SaySo and Check Eligibility, `LanguageSwitcher` changes the interface language between English, Marathi and Hindi while preserving active guide answers. Official English passages retain English language markup.

## Footer

`src/components/layout/footer.tsx` implements the responsive Figma footer (desktop 4:145, tablet 24:526, mobile 6:135). It includes the final CTA, grouped navigation, MahaDBT 2.0 link, independent-guide disclaimer, and decorative artwork.

The footer links to Ask SaySo, Explore schemes, landing sections and the official portal. The decorative image at `public/artwork/HalftoneTajmahal.png` loads lazily.

The footer uses shared `rounded-panel`, `text-body-emphasis` and `text-brand-purpose` tokens alongside `text-footer-heading` and `text-footer-accent` (with compact variants). The gradient lives in the `footer-artwork-fade` utility, referencing the existing subtle color token.

## Shared UI for landing, Ask and eligibility

| Component | Purpose | Figma reference |
| --- | --- | --- |
| `CategoryCard` | Responsive detailed card/compact row; navigates via `href` | 20:367, 50:854 |
| `FaqItem` | Keyboard-accessible native accordion; accepts question and answer content | 20:451 |
| `Dialog` | Native modal with close button, Escape and focus handling | 20:371 |
| `RadioGroup` | Native radio tiles; controlled or uncontrolled | 82:1157 |
| `StepProgress` | Step indicator with a zero-based current step | 82:1073 |
| `QuestionComposer` | Controlled question field, submit handler and optional voice handler | 62:1233 |
| `Notice` | Neutral, verification and positive guidance blocks | 68:918, 82:1227 |
| `SourceCard` | Official-source citation card with external portal link | 62:1295, 82:1241 |

Use `QuestionSuggestion` for follow-ups and `FactEvidence` for expandable source quotes. Keep source wording and retrieval dates visible when changing languages. FAQ disclosures work without JavaScript.

## Landing page

The route in `src/app/page.tsx` composes sections from `src/features/landing/`. Shared copy, portal destinations and sample conversations live in `content.ts`.

- The hero (4:32, 24:415, 6:40) uses `HalftoneMumbai.png` as a desktop backdrop with `hero-readability-fade` and a rounded image on compact screens. The actions lead to `/ask` and `/eligibility`. The suggested question opens `/ask?starter=discovery`.
- The coverage strip (4:62, 24:431, 6:58) shows the source, retrieval date and supported chat languages.
- Category cards open filtered results in Explore schemes. The farmer category directs visitors to MahaDBT for details.
- The interactive preview switches between local examples without sending requests. The default example demonstrates the postgraduate discovery and private eligibility journey. The document examples use the Eklavya Scholarship document list. Each example links to Ask with a predefined, editable starting question and language.
- The guide, official source panel (10:103, 24:498, 10:162) and FAQ (10:116, 24:516, 10:171) explain the workflow, data coverage and limits of eligibility guidance.

## Motion and scrolling

The landing page uses the installed Lenis package through `src/components/motion/smooth-scroll.tsx`. The client enhancement loads after hydration, leaves native touch and keyboard scrolling intact, and destroys the instance when reduced-motion preferences change or the page unmounts. Same-document links retain their fragments and focus the destination; route navigation still uses Next.js Link where appropriate. CSS provides native smooth scrolling before Lenis initializes.

`src/styles/motion.css` centralizes motion duration, easing, distance and blur tokens. Use small, one-time rise animations for below-fold content and the short soft-enter effect for headings, the suggested-question panel and changing conversation examples. The modal uses a brief entrance and backdrop blur, while its nested content scrolls natively. FAQ disclosures remain native and only animate the revealed answer. Do not apply blur to hero artwork, the whole viewport, or content continuously during scrolling. All animation and smooth scrolling respect reduced-motion preferences.

`LandingMotion` observes existing semantic elements marked with `data-reveal`, and measures the sticky header to calculate anchor clearance. Server-rendered content remains visible without JavaScript. Anchor destinations use `data-scroll-target` and `tabIndex={-1}`; the keyboard skip link targets the main landmark.
