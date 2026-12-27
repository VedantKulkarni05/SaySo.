import { schemeMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { eligibilityHref, hasEligibilityGuide } from "@/features/eligibility/engine";
import { getSchemeById } from "@/features/schemes";
import { Benefits } from "@/features/schemes/components/benefits";
import { readFilters, schemesHref } from "@/features/schemes/navigation";

type Props = PageProps<"/schemes/[id]">;

export async function generateMetadata({ params }: Props) {
  const scheme = getSchemeById((await params).id);
  if (!scheme) notFound();
  return schemeMetadata(scheme);
}

function Requirements({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="space-y-3 border-t border-border pt-6">
      <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
      <ul className="list-disc space-y-2 pl-5 marker:text-accent">
        {items.map((item, i) => <li key={i} className="whitespace-pre-line">{item}</li>)}
      </ul>
    </section>
  );
}

function sourceDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", { dateStyle: "long", timeZone: "UTC" });
}

export default async function SchemeDetails({ params, searchParams }: Props) {
  const scheme = getSchemeById((await params).id);
  if (!scheme) notFound();
  const { source, department, summary, benefits, documents, eligibility, application, renewal, deadline } = scheme;
  const back = schemesHref(readFilters(await searchParams));
  return (
    <article>
      <Link href={back} className="inline-flex min-h-11 items-center gap-2 font-bold text-accent hover:underline">
        <Icon name="arrowRight" className="rotate-180" /> Back to schemes
      </Link>
      <header className="my-6 max-w-5xl space-y-4">
        <p className="font-semibold text-accent">{department}</p>
        <h1 className="text-3xl leading-tight font-bold tracking-tight md:text-5xl">{source.title}</h1>
        <p className="max-w-4xl text-muted md:text-body-lg">{summary}</p>
        <div className="flex flex-wrap items-center gap-3">
          <ButtonLink variant="secondary" href={{ pathname: "/ask", query: { scheme: scheme.id } }}>
            Ask about this scheme <Icon name="arrowRight" />
          </ButtonLink>
          {hasEligibilityGuide(scheme.id) && <>
            <ButtonLink href={eligibilityHref(scheme.id)}>
              Check eligibility <Icon name="arrowRight" />
            </ButtonLink>
            <p className="text-label text-muted">Check selected requirements privately. The department makes the final decision.</p>
          </>}
        </div>
      </header>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,31%)] lg:gap-12">
        <div className="min-w-0 space-y-6 leading-relaxed">
          <Benefits benefits={benefits} />
          <Requirements title="Who can apply?" items={eligibility} />
          {renewal && <Requirements title="Renewal" items={[renewal]} />}
          <Requirements title="Documents required" items={documents} />
        </div>
        <aside className="min-w-0 space-y-4 rounded-card border border-border bg-surface p-6">
          <h2 className="text-card-title font-bold tracking-tight">How to apply</h2>
          <p className="whitespace-pre-line text-muted">{application}</p>
          {deadline && <p>Listed deadline: <time dateTime={deadline}>{sourceDate(deadline)}</time></p>}
          <ButtonLink className="w-full" href={source.url} target="_blank" rel="noopener noreferrer">
            Open MahaDBT <Icon name="externalLink" /><span className="sr-only"> (opens in a new tab)</span>
          </ButtonLink>
          <div className="space-y-2 border-t border-border pt-4 text-nav">
            <p className="font-bold">Source: MahaDBT 2.0</p>
            <p className="text-muted">Retrieved <time dateTime={source.retrievedOn}>{sourceDate(source.retrievedOn)}</time></p>
            <p className="text-label text-muted">Check the latest requirements and dates on the official portal before applying.</p>
          </div>
        </aside>
      </div>
    </article>
  );
}
