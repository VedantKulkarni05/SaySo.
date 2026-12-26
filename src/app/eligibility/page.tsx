import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { eligibilityHref, hasEligibilityGuide, listEligibilityPilots } from "@/features/eligibility/engine";
import { Questionnaire } from "@/features/eligibility/questionnaire";
import { getSchemeById } from "@/features/schemes";
import { schemesHref } from "@/features/schemes/navigation";

export const metadata = { title: "Check eligibility | SaySo." };

function ChooseScheme({ invalid }: { invalid: boolean }) {
  const pilots = listEligibilityPilots();
  return (
    <section className="mx-auto max-w-3xl space-y-6 py-5 md:py-12">
      <h1 className="text-editorial-compact font-bold tracking-tight md:text-6xl">
        Check <em className="font-editorial font-normal text-accent">eligibility</em>
      </h1>
      {invalid && <p role="alert" className="font-semibold text-accent">We couldn’t find that scheme. Choose one below.</p>}
      <p className="text-body-lg text-muted">
        Choose one of {pilots.length} college scholarships to check its requirements. Your answers stay on this page.
      </p>
      <ul className="space-y-3">
        {pilots.map(({ schemeId, title }) => (
          <li key={schemeId}>
            <Link href={eligibilityHref(schemeId)}
              className="group flex items-center justify-between gap-4 rounded-card border border-border bg-surface p-5 font-bold hover:border-accent md:p-6 md:text-question">
              {title}
              <span className="rounded-full bg-subtle p-3 text-accent group-hover:bg-primary group-hover:text-white">
                <Icon name="arrowRight" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <ButtonLink variant="secondary" href="/schemes">Explore all schemes</ButtonLink>
    </section>
  );
}

export default async function EligibilityPage({ searchParams }: PageProps<"/eligibility">) {
  const { scheme } = await searchParams;
  const record = typeof scheme === "string" ? getSchemeById(scheme) : undefined;
  if (!record) return <ChooseScheme invalid={scheme !== undefined} />;

  const { id, source } = record;
  const supported = hasEligibilityGuide(id);
  return (
    <article className="mx-auto max-w-5xl space-y-6 pb-8">
      <Link href="/eligibility" className="inline-flex min-h-11 items-center gap-2 font-bold text-accent hover:underline">
        <Icon name="arrowRight" className="rotate-180" /> Choose another scheme
      </Link>
      <header className="max-w-3xl space-y-2">
        <p className="font-semibold text-accent">Eligibility guide</p>
        <h1 className="text-3xl leading-tight font-bold tracking-tight md:text-5xl">{source.title}</h1>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        {supported ? <Questionnaire key={id} schemeId={id} /> : (
          <section className="space-y-3 rounded-card border border-border bg-surface p-6">
            <h2 className="text-card-title font-bold">Guided check unavailable</h2>
            <p>This scheme is outside the pilot. You can still review who can apply.</p>
            <ul className="space-y-2">
              {record.eligibility.map((item, i) => <li key={i} className="whitespace-pre-line">{item}</li>)}
            </ul>
          </section>
        )}
        <aside className="space-y-4 rounded-card bg-subtle p-5 text-label">
          <h2 className="text-body font-bold">Official guidance</h2>
          <p>The department makes the final decision. Check the latest requirements before applying.</p>
          <p>Source · MahaDBT 2.0<br />Retrieved <time dateTime={source.retrievedOn}>
            {new Date(source.retrievedOn).toLocaleDateString("en-IN", { dateStyle: "long", timeZone: "UTC" })}
          </time></p>
          <ButtonLink href={source.url} target="_blank" rel="noopener noreferrer" size="compact" className="w-full">
            Visit MahaDBT 2.0 <Icon name="externalLink" /><span className="sr-only"> (opens in a new tab)</span>
          </ButtonLink>
          <ButtonLink variant="secondary" size="compact" className="w-full" href={schemesHref({}, id)}>View scheme details</ButtonLink>
        </aside>
      </div>
    </article>
  );
}
