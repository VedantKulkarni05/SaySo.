import { pageMetadata } from "@/lib/seo";
import { AskChat } from "@/features/ask/chat";
import { resolveLandingStarter } from "@/features/landing/content";
import { getSchemeById } from "@/features/schemes";

export async function generateMetadata({ searchParams }: PageProps<"/ask">) {
  const params = await searchParams;
  return pageMetadata("/ask", "Ask SaySo | Maharashtra Scheme Questions",
    "Ask about MahaDBT schemes in English, Marathi or Hindi using text or voice. Check the official sources alongside each answer.",
    Object.keys(params).length === 0);
}

export default async function AskPage({ searchParams }: PageProps<"/ask">) {
  const { scheme, starter } = await searchParams;
  const selected = typeof scheme === "string" ? getSchemeById(scheme) : undefined;
  const initial = selected && { id: selected.id, title: selected.source.title, department: selected.department };
  const example = scheme === undefined ? resolveLandingStarter(starter) : undefined;
  const prompt = example?.question ?? "";
  return <AskChat key={selected?.id ?? prompt} initial={initial} prompt={prompt}
    initialLocale={example?.locale} starterTopic={example?.topic}
    voiceEnabled={Boolean(process.env.SARVAM_API_KEY?.trim())} invalid={scheme !== undefined && !selected} />;
}
