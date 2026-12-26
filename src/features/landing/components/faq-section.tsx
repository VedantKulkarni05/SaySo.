import Link from "next/link";
import { FaqItem } from "@/components/ui/faq-item";
import { faqContent } from "../content";

export function FaqSection() {
  return (
    <section
      id="faq"
      data-scroll-target
      tabIndex={-1}
      aria-labelledby="faq-heading"
      className="mx-auto flex w-[calc(100%-3rem)] max-w-content flex-col items-center gap-3 py-8 md:w-[calc(100%-6rem)] lg:gap-7 lg:py-18"
    >
      <h2 data-reveal="blur" id="faq-heading" className="w-full text-heading-compact font-bold lg:text-center lg:text-heading">
        {faqContent.heading}
      </h2>
      <Link href="/ask" className="w-full text-body text-muted hover:underline lg:text-center lg:text-body-lg">{faqContent.description}</Link>
      <div className="flex w-full max-w-210 flex-col gap-2.5">
        {faqContent.items.map(({ question, answer }) => (
          <FaqItem key={question} question={question}>{answer}</FaqItem>
        ))}
      </div>
    </section>
  );
}
