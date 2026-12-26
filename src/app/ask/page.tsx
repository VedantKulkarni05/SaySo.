import { AskChat } from "@/features/ask/chat";
import { heroContent } from "@/features/landing/content";
import { getSchemeById } from "@/features/schemes";

export const metadata = { title: "Ask SaySo." };

export default async function AskPage({ searchParams }: PageProps<"/ask">) {
  const { scheme, starter } = await searchParams;
  const selected = typeof scheme === "string" ? getSchemeById(scheme) : undefined;
  const initial = selected && { id: selected.id, title: selected.source.title, department: selected.department };
  const prompt = starter === "discovery" && !scheme ? heroContent.suggestion.question : "";
  return <AskChat key={selected?.id ?? prompt} initial={initial} prompt={prompt}
    voiceEnabled={Boolean(process.env.SARVAM_API_KEY?.trim())} invalid={scheme !== undefined && !selected} />;
}
