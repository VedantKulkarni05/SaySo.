/** Approved landing-page copy, separate from verified individual scheme data. */
export const heroContent = {
  coverage: "Now serving Maharashtra",
  heading: "Government schemes,",
  emphasis: "in your own words.",
  description:
    "Discover MahaDBT schemes for students, farmers, pensioners and other citizens in Marathi, Hindi or English.",
  askLabel: "Ask SaySo",
  eligibilityLabel: "Check eligibility",
  suggestion: {
    label: "Try asking SaySo",
    question: "Which government schemes can I apply for?",
    actionLabel: "Start with this question",
  },
} as const;

export const coverageContent = {
  summary: "Phase 1 · Maharashtra · Initial source: MahaDBT 2.0",
  /** Target languages; the locale routing layer currently enables English only. */
  languages: [
    { locale: "en", label: "English" },
    { locale: "mr", label: "मराठी" },
    { locale: "hi", label: "हिंदी" },
  ],
} as const;

/** Figma category labels and official portal destinations, not verified scheme records. */
export const categories = [
  {
    id: "college-student",
    title: "College students",
    description: "Higher education support",
    question: "What support is available for my college education?",
    officialHref: "https://mahadbt2.maharashtra.gov.in/college-student",
  },
  {
    id: "school-student",
    title: "School students",
    description: "School education support",
    question: "Which schemes could help with school education?",
    officialHref: "https://mahadbt2.maharashtra.gov.in/school-student",
  },
  {
    id: "farmer",
    title: "Farmers",
    description: "Agriculture and farm support",
    question: "What agriculture support can I explore?",
    officialHref: "https://mahadbt2.maharashtra.gov.in/farmer",
  },
  {
    id: "pensioner",
    title: "Pensioners & special assistance",
    description: "Pensions and financial assistance",
    question: "Which pension or special assistance schemes are available?",
    officialHref: "https://mahadbt2.maharashtra.gov.in/pensioner",
  },
  {
    id: "divyang",
    title: "Persons with disabilities",
    description: "Disability-related welfare",
    question: "What schemes support persons with disabilities?",
    officialHref: "https://mahadbt2.maharashtra.gov.in/divyang",
  },
  {
    id: "others",
    title: "Women, workers & other welfare",
    description: "Empowerment and welfare schemes",
    question: "What welfare support is available for women and workers?",
    officialHref: "https://mahadbt2.maharashtra.gov.in/others",
  },
] as const;

export type LandingCategory = (typeof categories)[number];
export type LandingCategoryId = LandingCategory["id"];

export const categoriesContent = {
  heading: "Find schemes for your needs",
  compactHeading: "Explore schemes",
  description: "Choose a category to see how SaySo can guide you.",
  compactDescription: "Choose a category to explore schemes.",
  actionLabel: "Explore category",
  preview: {
    questionLabel: "Example question",
    description:
      "Explore the official schemes in this category, or use the eligibility guide to understand what to check before applying.",
    officialLabel: "Browse official schemes",
    eligibilityLabel: "Check eligibility",
  },
} as const;

export const productPreviewContent = {
  heading: "From a question to a clear next step.",
  description:
    "You don't need to know the scheme name. Start by telling SaySo what you need help with.",
  compactDescription:
    "Tell SaySo what you need help with. You don't need to know the scheme name.",
  examplesLabel: "Try an example",
  conversationLabel: "Example conversation",
  followupPlaceholder: "Ask a follow-up…",
  source: {
    title: "MahaDBT 2.0",
    href: "https://mahadbt2.maharashtra.gov.in/",
  },
} as const;

/**
 * Local, illustrative conversations only. The farmer example comes from Figma;
 * other examples explain how to find official information, not eligibility results.
 */
export const previewExamples = {
  general: {
    label: "Which schemes can I apply for?",
    locale: "en",
    question: "Which schemes can I apply for?",
    heading: "Start with the right category.",
    answer:
      "Explore the categories on MahaDBT 2.0. Eligibility varies by scheme, so review the official requirements and documents before applying.",
  },
  farmer: {
    label: "What benefits can farmers get?",
    locale: "en",
    question: "I'm a farmer in Maharashtra. How can I find schemes for farm equipment?",
    heading: "Let's explore your options.",
    answer:
      "Explore the Farmer category on MahaDBT 2.0. I can help you understand eligibility, benefits and required documents before you visit the official portal.",
  },
  farmerMarathi: {
    label: "शेतकऱ्यांसाठी कोणत्या योजना आहेत?",
    locale: "mr",
    question: "शेतकऱ्यांसाठी कोणत्या योजना आहेत?",
    heading: "चला, तुमचे पर्याय पाहूया.",
    answer:
      "MahaDBT 2.0 वरील शेतकरी विभागातील योजना पाहा. अर्ज करण्यापूर्वी प्रत्येक योजनेची पात्रता, लाभ आणि आवश्यक कागदपत्रे अधिकृत पोर्टलवर तपासा.",
  },
} as const;

export type PreviewExampleId = keyof typeof previewExamples;

export const guideContent = {
  heading: "Here's how SaySo helps.",
  steps: [
    {
      title: "Tell us what you need",
      description: "Use everyday words in the language you feel comfortable with.",
    },
    {
      title: "Understand your options",
      description: "Get information about relevant schemes, eligibility and documents.",
    },
    {
      title: "Use the official portal",
      description: "Follow the government source to check requirements and apply.",
    },
  ],
} as const;

export const sourcesContent = {
  heading: "Know where the information comes from.",
  description:
    "For Phase 1, we’re starting with MahaDBT 2.0, Maharashtra’s official scheme portal. We’ll consider additional verified government sources as SaySo expands.",
  reminder: "Always confirm the latest rules and deadlines on the official portal before applying.",
  source: {
    authority: "Government of Maharashtra",
    title: productPreviewContent.source.title,
    href: productPreviewContent.source.href,
    domain: "mahadbt2.maharashtra.gov.in",
    description: "Scheme rules · Eligibility · Benefits · Application guidance",
    evidenceHeading: "What you’ll find in SaySo answers",
    evidence: [
      "Original scheme page",
      "Eligibility and documents",
      "Date last verified, when available",
    ],
    actionLabel: "Visit official portal",
  },
} as const;

export const faqContent = {
  heading: "Frequently asked questions",
  description: "Still have a question? Ask SaySo.",
  items: [
    {
      question: "What is SaySo?",
      answer:
        "SaySo is an independent guide to Maharashtra government schemes. It is designed to help you understand official information in simple language.",
    },
    {
      question: "Who can use SaySo?",
      answer:
        "Students, farmers, pensioners, persons with disabilities, women, workers and other citizens can explore the relevant MahaDBT categories.",
    },
    {
      question: "Which languages can I use?",
      answer:
        "English is currently available. Marathi and Hindi support is planned, so you’ll be able to ask questions in your preferred language.",
    },
    {
      question: "Can I apply for a scheme through SaySo?",
      answer:
        "No. SaySo is designed to help you understand eligibility and requirements. Apply or check application status on the official MahaDBT 2.0 portal.",
    },
    {
      question: "Is the information always up to date?",
      answer:
        "Scheme rules and deadlines can change. Check the latest details, notices and official documents on MahaDBT 2.0 before acting.",
    },
    {
      question: "Can SaySo confirm that I qualify?",
      answer:
        "No. SaySo provides guidance based on available official information. The department makes the final eligibility and application decision.",
    },
  ],
} as const;
