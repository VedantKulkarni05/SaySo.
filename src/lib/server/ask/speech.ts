import type { Locale } from "@/components/ui/language-switcher";
import { messages } from "@/features/ask/messages";
import { issueSpeech } from "../voice";
import type { AskResult } from "./handler";

export function answerSpeech(result: AskResult, locale: Locale) {
  if (result.kind === "answer") {
    if (result.missing.length) return issueSpeech(messages(locale).missing, locale);
    if (result.explanation) return issueSpeech(result.explanation.text, locale);
    // Don't flatten tables or truncate rules. Short originals retain their source language.
    const original = Object.values(result.evidence).flat().join("\n");
    return original.includes("|") ? undefined : issueSpeech(original, "en");
  }
  const copy = messages(locale);
  if (result.kind === "unavailable") {
    return issueSpeech(result.reason === "field" ? copy.missing : copy[result.reason], locale);
  }
  const intro = result.kind === "discover"
    ? copy.matches(result.schemes.length, result.total)
    : copy[result.reason];
  const choices = result.schemes.map(scheme =>
    result.kind === "clarify" && result.reason === "department" ? scheme.department : scheme.source.title);
  return issueSpeech([intro, ...choices].join(" "), locale) ?? issueSpeech(intro, locale);
}
