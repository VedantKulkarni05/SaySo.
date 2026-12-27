/** Approved landing-page copy, separate from verified individual scheme data. */
export const heroContent = {
  coverage: "Now serving Maharashtra",
  heading: "Government schemes,",
  emphasis: "in your own words.",
  description:
    "Explore Maharashtra schemes, ask follow-up questions in English, Marathi or Hindi, and check selected scholarship requirements.",
  askLabel: "Ask SaySo",
  eligibilityLabel: "Check eligibility",
  suggestion: {
    label: "Try asking SaySo",
    question: "Which government schemes can I apply for?",
    actionLabel: "Start with this question",
  },
} as const;

export const coverageContent = {
  summary: "Maharashtra · MahaDBT 2.0 · Retrieved 24 December 2026",
  languages: [
    { locale: "en", label: "English" },
    { locale: "mr", label: "मराठी" },
    { locale: "hi", label: "हिंदी" },
  ],
} as const;

const collegeSource = "https://mahadbt2.maharashtra.gov.in/college-student";

/** Figma category labels and official portal destinations, not verified scheme records. */
export const categories = [
  {
    id: "college-student",
    title: "College students",
    description: "Higher education support",
    officialHref: collegeSource,
  },
  {
    id: "school-student",
    title: "School students",
    description: "School education support",
    officialHref: "https://mahadbt2.maharashtra.gov.in/school-student",
  },
  {
    id: "farmer",
    title: "Farmers",
    description: "Agriculture and farm support",
    officialHref: "https://mahadbt2.maharashtra.gov.in/farmer",
  },
  {
    id: "pensioner",
    title: "Pensioners & special assistance",
    description: "Pensions and financial assistance",
    officialHref: "https://mahadbt2.maharashtra.gov.in/pensioner",
  },
  {
    id: "divyang",
    title: "Persons with disabilities",
    description: "Disability-related welfare",
    officialHref: "https://mahadbt2.maharashtra.gov.in/divyang",
  },
  {
    id: "others",
    title: "Women, workers & other welfare",
    description: "Empowerment and welfare schemes",
    officialHref: "https://mahadbt2.maharashtra.gov.in/others",
  },
] as const;

export const categoriesContent = {
  heading: "Find schemes for your needs",
  compactHeading: "Explore schemes",
  description: "Choose a category to browse schemes, benefits and eligibility requirements.",
  compactDescription: "Choose a category to explore schemes.",
  actionLabel: "Explore category",
} as const;

export const productPreviewContent = {
  heading: "From a question to a clear next step.",
  description:
    "Start with your situation. SaySo helps you find relevant schemes, understand the requirements and check selected scholarships one question at a time.",
  compactDescription:
    "Find relevant schemes in your own words. Check selected scholarships one question at a time.",
  examplesLabel: "Try an example",
  conversationLabel: "Example conversation",
  source: {
    title: "MahaDBT 2.0",
    href: "https://mahadbt2.maharashtra.gov.in/",
  },
} as const;

export const previewExamples = {
  postgraduate: {
    href: collegeSource,
    label: "Find a postgraduate scholarship",
    locale: "en",
    topic: "postgraduate",
    question: "I'm a postgraduate student. Are there any scholarships for me?",
    heading: "Which stream did you graduate from?",
    answer: "Several reviewed schemes mention postgraduate studies.",
    continuation: {
      reply: "Commerce.",
      offer: "Eklavya Scholarship may be relevant. Would you like to check its requirements?",
      consent: "Yes.",
      question: "Is your parents’ combined annual income at most ₹75,000?",
      note: "Answers stay in your browser. Confirm the remaining requirements on MahaDBT.",
    },
  },
  eklavya: {
    href: collegeSource,
    label: "Find required documents",
    locale: "en",
    topic: "documents",
    question: "What documents do I need for Eklavya Scholarship?",
    heading: "Keep three documents ready.",
    answer:
      "You’ll need an annual income certificate issued by the Tahsildar, last year’s mark sheet and your domicile certificate.",
  },
  eklavyaMarathi: {
    href: collegeSource,
    label: "एकलव्य शिष्यवृत्तीसाठी कागदपत्रे?",
    locale: "mr",
    topic: "documents",
    question: "एकलव्य शिष्यवृत्तीसाठी कोणती कागदपत्रे लागतात?",
    heading: "ही तीन कागदपत्रे तयार ठेवा.",
    answer:
      "तहसीलदारांनी दिलेले वार्षिक उत्पन्नाचे प्रमाणपत्र, मागील वर्षाची गुणपत्रिका आणि अधिवास प्रमाणपत्र आवश्यक आहे.",
  },
} as const;

export type PreviewExampleId = keyof typeof previewExamples;

/** Only public, predefined example IDs may prefill the Ask composer. */
export function resolveLandingStarter(id: unknown) {
  if (id === "discovery") return {
    question: heroContent.suggestion.question, locale: "en", topic: "discovery",
  } as const;
  if (typeof id !== "string" || !Object.hasOwn(previewExamples, id)) return undefined;
  const { question, locale, topic } = previewExamples[id as PreviewExampleId];
  return { question, locale, topic };
}

export const guideContent = {
  heading: "Here's how SaySo helps.",
  steps: [
    {
      title: "Tell us what you need",
      description: "Use everyday words in the language you feel comfortable with.",
    },
    {
      title: "Find and check your options",
      description: "Review scheme details and check requirements for five reviewed scholarships, one question at a time. Eligibility answers stay in your browser.",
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
    "SaySo covers 126 reviewed schemes from MahaDBT 2.0, Maharashtra’s official scheme portal. We retrieved the information on 24 December 2026.",
  reminder: "Always confirm the latest rules and deadlines on the official portal before applying.",
  source: {
    authority: "Government of Maharashtra",
    title: productPreviewContent.source.title,
    href: productPreviewContent.source.href,
    domain: "mahadbt2.maharashtra.gov.in",
    description: "Scheme rules · Eligibility · Benefits · Application guidance",
    evidenceHeading: "What you’ll find in SaySo answers",
    evidence: [
      "Official MahaDBT category page",
      "Eligibility and documents",
      "Date retrieved",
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
        "Anyone can browse the schemes. For farmers, SaySo links to the official MahaDBT portal because our collection doesn’t cover individual farming schemes.",
    },
    {
      question: "Which languages can I use?",
      answer:
        "You can ask questions in English, Marathi or Hindi in Ask SaySo. Official source documents remain in their original language.",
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
        "No. SaySo can guide you through selected requirements for five reviewed scholarships. Your eligibility answers stay in your browser. The department makes the final eligibility and application decision.",
    },
  ],
} as const;
