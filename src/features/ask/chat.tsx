"use client";

import Link from "next/link";
import { PrivateCheck } from "./private-check";
import { hasEligibilityGuide, startGuide, type GuideSession } from "@/features/eligibility/engine";
import { afterResult, resolveReply, type Conversation, type Prompt, type Selection } from "./conversation";
import { FollowUp } from "./follow-up";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { messages } from "./messages";
import { LanguageSwitcher, type Locale } from "@/components/ui/language-switcher";
import { QuestionComposer } from "@/components/ui/question-composer";
import type { AskResult } from "@/lib/server/ask/handler";
import { useVoice } from "@/features/voice/use-voice";
import { voiceMessages } from "@/features/voice/messages";
import { ChatResponse } from "./response";

type Turn = {
  locale: Locale;
  question: string;
  result?: AskResult;
  prompt?: Prompt;
  note?: "retry" | "declined" | "other" | "privateCheck";
};
type Props = {
  voiceEnabled: boolean;
  initial?: Selection;
  prompt: string;
  invalid: boolean;
  initialLocale?: Locale;
  starterTopic?: keyof ReturnType<typeof messages>["starterQuestions"];
};

export function AskChat({ voiceEnabled, initial, prompt, invalid, initialLocale = "en", starterTopic }: Props) {
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const copy = messages(locale);
  const voice = useVoice();
  const audio = voiceMessages(locale);
  const [session, setSession] = useState<GuideSession>();
  const [paused, setPaused] = useState(false);
  const checking = !!session && !paused;
  const [conversation, setConversation] = useState<Conversation>({ selection: initial });
  const { selection } = conversation;
  const [draft, setDraft] = useState(prompt);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pending, setPending] = useState("");
  const [error, setError] = useState<"selection" | "invalid" | "sensitive" | "connection" | "">(invalid ? "selection" : "");
  const request = useRef<AbortController | null>(null);
  const transcript = useRef<HTMLElement>(null);
  const latest = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLDivElement>(null);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    // Only scroll the transcript. The header and composer must stay on screen.
    if (checking) return;
    transcript.current?.scrollTo({ top: latest.current ? latest.current.offsetTop - 20 : 0, behavior: "instant" });
  }, [turns, pending, error, checking]);

  useEffect(() => {
    // When a disabled or replaced control loses focus, keep the keyboard near the result.
    if (document.activeElement !== document.body || pending) return;
    const target = voice.listening ? composer.current?.querySelector("button")
      : error || voice.notice ? composer.current?.querySelector("input") : latest.current;
    target?.focus({ preventScroll: true });
  }, [pending, turns, error, voice.listening, voice.notice]);

  function speak() {
    setError("");
    voice.listen();
  }

  function transcribe() {
    voice.transcribe(locale, text => {
      const edited = [draft.trim(), text].filter(Boolean).join(" ");
      if (edited.length > 500) return false;
      setDraft(edited);
      requestAnimationFrame(() => composer.current?.querySelector("input")?.focus());
      return true;
    });
  }

  function clear() {
    voice.cancel();
    request.current?.abort();
    request.current = null;
    setPending("");
    setDraft("");
    setError("");
    setTurns([]);
    setSession(undefined);
    setPaused(false);
    setConversation({});
    if (initial || prompt || invalid) window.history.replaceState(null, "", "/ask");
    requestAnimationFrame(() => composer.current?.querySelector("input")?.focus());
  }

  function begin(id: string) {
    if (request.current || voice.listening || selection?.id !== id || !hasEligibilityGuide(id)) return;
    voice.cancel();
    setDraft("");
    setError("");
    if (conversation.prompt) {
      setTurns(history => history.map((turn, i) => i === history.length - 1
        ? { ...turn, prompt: undefined, note: "privateCheck" } : turn));
    }
    setConversation({ selection });
    setSession(session?.answers.schemeId === id ? session : startGuide(id));
    setPaused(false);
  }

  function leaveCheck(keep: boolean) {
    if (!keep) setSession(undefined);
    setPaused(keep);
    requestAnimationFrame(() => composer.current?.querySelector("input")?.focus());
  }

  function remember(next: Conversation) {
    if (session && next.selection?.id !== session.answers.schemeId) {
      setSession(undefined);
      setPaused(false);
    }
    setConversation(next);
  }

  async function ask(question: string, choiceId?: string) {
    if (checking) return;
    if (request.current || voice.listening) return;
    voice.cancel();
    const reply = resolveReply(conversation, question, choiceId);
    setDraft("");
    setError("");
    if (reply.kind === "guide") {
      begin(reply.id);
      return;
    }
    if (reply.kind === "local") {
      const { state, note } = reply;
      remember(state);
      setTurns(turns => [...turns, { question, locale, prompt: state.prompt, note,
        result: state.prompt?.kind === "offer" ? undefined : state.choices }]);
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setPending(question);
    try {
      const res = await fetch("/api/ask", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: reply.question, schemeId: reply.schemeId, locale,
          choice: reply.choice, pending: reply.pending }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]),
      });
      const data = await res.json();
      if (controller.signal.aborted) return;
      if (!res.ok) {
        setError(data.code === "sensitive" ? "sensitive" : "invalid");
        if (res.status !== 400) setDraft(question);
        return;
      }
      const result: AskResult = data;
      const next = afterResult(conversation, result, hasEligibilityGuide);
      remember(next);
      setTurns(previous => [...previous, { question, result, locale, prompt: next.prompt }]);
    } catch {
      if (!controller.signal.aborted) {
        setError("connection");
        setDraft(question);
      }
    } finally {
      if (request.current === controller) {
        setPending("");
        request.current = null;
      }
    }
  }

  const suggestions = selection ? copy.followUps : copy.examples;

  function changeLanguage(next: Locale) {
    voice.cancel();
    if (starterTopic && draft === copy.starterQuestions[starterTopic]) {
      setDraft(messages(next).starterQuestions[starterTopic]);
    }
    setLocale(next);
  }
  return (
    <div lang={locale} className="relative flex h-dvh flex-col overflow-y-auto wrap-anywhere [&_:focus-visible]:outline-accent">
      {!checking && !pending && !voice.listening && (
        <a href="#question-input" className="skip-link rounded-control bg-primary px-4 py-3 text-white">
          {copy.skip}
        </a>
      )}
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:gap-x-3 bg-surface px-3 py-2 md:px-8 md:py-3">
        <Link href="/" aria-label={`SaySo · ${copy.home}`} className="text-wordmark-compact font-bold lg:text-wordmark">
          SaySo<span className="text-accent">.</span>
        </Link>
        <Link href="/" className="hidden rounded-pill bg-background px-5 py-3 text-nav font-semibold md:inline-flex">
          ← {copy.home}
        </Link>
        <Link href="/schemes" className="py-3 text-nav font-semibold text-accent hover:underline">{copy.schemes}</Link>
        <Button variant="secondary" size="compact" className="ml-auto max-[380px]:gap-1 max-[380px]:px-2 max-[380px]:text-label" onClick={clear}
          disabled={!turns.length && !selection && !draft && !pending && !error && !voice.listening}>
          <Icon name="plus" size={15} /> {copy.reset}
        </Button>
        <div className="flex max-[500px]:w-full max-[500px]:justify-center">
          <LanguageSwitcher locale={locale} onChange={changeLanguage} label={copy.language} />
        </div>
      </header>
      <main ref={transcript} className="relative min-h-28 flex-1 overflow-y-auto px-4 focus-visible:-outline-offset-2" aria-label={copy.heading} tabIndex={0}>
        {session && checking ? (
          <PrivateCheck session={session} locale={locale} update={setSession}
            pause={() => leaveCheck(true)} end={() => leaveCheck(false)} />
        ) : !turns.length && !pending ? (
          <section className="mx-auto flex min-h-full max-w-3xl flex-col justify-center gap-4 py-8 text-center sm:gap-5">
            <p className="text-label font-semibold text-accent">{copy.region} · MahaDBT 2.0</p>
            <h1 lang={selection ? "en" : locale} className="text-guide-heading-compact font-bold tracking-tight md:text-guide-heading">
              {selection?.title ?? copy.heading}
            </h1>
            <p className={`text-2xl text-accent md:text-3xl ${locale === "en" ? "font-editorial italic" : ""}`}>{copy.tagline}</p>
            <p lang={selection ? "en" : locale} className="text-muted md:text-body-lg">{selection?.department ?? copy.description}</p>
            <div className="mx-auto w-full max-w-xl space-y-2 text-left">
              <p className="text-label font-medium text-muted">{copy.try}</p>
              {suggestions.map(text => <button type="button" disabled={voice.listening} key={text} onClick={() => ask(text)}
                className="flex w-full items-center justify-between gap-3 rounded-card border border-border bg-surface p-3.5 text-left font-semibold hover:border-accent sm:p-4">
                {text}<span className="rounded-full bg-subtle p-2 text-accent"><Icon name="arrowRight" /></span>
              </button>)}
            </div>
          </section>
        ) : (
          <div className="mx-auto max-w-[45rem] space-y-6 py-6">
            <h1 className="sr-only">Ask SaySo</h1>
            {turns.map(({ question, result, prompt: followUp, note, locale: turnLocale }, i) => {
              const active = i === turns.length - 1 && !pending;
              const followUpPanel = followUp && (
                <FollowUp prompt={followUp} locale={active ? locale : turnLocale}
                  reply={active && conversation.prompt && !voice.listening ? ask : undefined} />
              );
              const speech = result?.speech;
              const reading = speech && speech === voice.active;
              const displayLocale = active ? locale : turnLocale;
              const controls = voiceMessages(displayLocale);
              return <div key={i} lang={turnLocale} tabIndex={-1} ref={active ? latest : undefined} className="space-y-3">
                <p className="ml-auto w-fit max-w-[90%] rounded-card bg-dark-surface px-4 py-3 text-white">{question}</p>
                <article lang={displayLocale} className="space-y-4 rounded-panel border border-border bg-surface p-4 leading-relaxed sm:p-6">
                  <p className="text-xl font-bold tracking-tight">SaySo<span className="text-accent">.</span></p>
                  {note && <p>{messages(displayLocale)[note]}</p>}
                  {result?.kind === "discover" && followUpPanel}
                  {result && <ChatResponse
                    start={active && !session && !voice.listening && !conversation.prompt ? begin : undefined}
                    locale={displayLocale} explanationLocale={turnLocale} result={result} choose={active && !voice.listening ? ask : undefined} />}
                  {result?.kind !== "discover" && followUpPanel}
                  {speech && <Button size="compact" variant="soft" disabled={voice.listening || !!pending}
                    aria-pressed={!!reading} onClick={() => voice.play(speech)}>
                    {reading ? (voice.phase === "loading" ? controls.cancel : controls.stop)
                      : speech.locale === "en" && displayLocale !== "en" ? controls.readOriginal : controls.read}
                  </Button>}
                  {speech && voice.fallback === speech && (
                    <Button size="compact" variant="secondary" onClick={() => voice.play(speech, true)}>
                      {controls.device[speech.locale]}
                    </Button>
                  )}
                </article>
              </div>;
            })}
            {pending && <div ref={latest} className="space-y-4">
              <p className="ml-auto w-fit max-w-[90%] rounded-card bg-dark-surface px-4 py-3 text-white">{pending}</p>
              <p className="flex items-center gap-2 text-muted"><Icon name="loading" className="motion-safe:animate-spin" /> {copy.checking}</p>
            </div>}
          </div>
        )}
      </main>
      {!checking && <div ref={composer} className="mx-auto max-h-[50dvh] max-[380px]:px-2 w-full max-w-[47rem] shrink-0 space-y-2 overflow-y-auto px-4 pt-2 pb-3">
        <p role="status" className="sr-only">{pending ? copy.checking : turns.length ? copy.ready : ""}</p>
        {error && <p role="alert" className="text-label font-semibold text-accent">{copy[error]}</p>}
        {session && paused && <div className="flex flex-wrap items-center gap-2 rounded-card bg-subtle p-2">
          <p className="min-w-40 flex-1 text-label">{copy.paused}</p>
          <Button size="compact" disabled={!!pending || voice.listening} onClick={() => begin(session.answers.schemeId)}>{copy.resume}</Button>
        </div>}
        {selection && !session && !conversation.prompt && hasEligibilityGuide(selection.id) &&
          (!turns.length || !turns.at(-1)?.result) &&
          <Button size="compact" disabled={!!pending || voice.listening} onClick={() => begin(selection.id)}>{copy.check}</Button>}
        {selection && !!turns.length && <p className="truncate text-label text-muted" title={selection.title}>
          {copy.follow} · {selection.title}
        </p>}
        {voice.notice && <p role="status" className="text-label text-accent">{voice.fallback && voice.notice === "failed" ? audio.tryDevice : audio[voice.notice]}</p>}
        {voice.phase === "loading" && <p role="status" className="text-label">{audio.loading}</p>}
        {voice.listening ? (
          <div className="flex flex-wrap items-center gap-2 rounded-panel border border-border bg-surface p-2">
            <span role="status" className="flex flex-1 items-center gap-2 px-2 text-label font-semibold">
              <Icon name={voice.phase === "recording" || voice.phase === "ready" ? "microphone" : "loading"} className="text-accent" />
              {voice.phase === "recording" ? audio.recording :
                voice.phase === "permission" ? audio.permission : voice.phase === "ready" ? audio.ready : audio.transcribing}
            </span>
            <Button size="compact" variant="secondary" onClick={() => voice.cancel()}>{audio.cancel}</Button>
            {voice.phase === "ready" && <Button size="compact" onClick={transcribe}>{audio.transcribe}</Button>}
            {voice.phase === "recording" && <Button size="compact" onClick={voice.finish}>{audio.stop}</Button>}
          </div>
        ) : <QuestionComposer inputId="question-input" value={draft} onChange={setDraft} onSubmit={ask} disabled={!!pending}
          onSpeak={voiceEnabled ? speak : undefined} speakLabel={audio.speak}
          inputLabel={copy.question} sendLabel={copy.send}
          placeholder={turns.length || selection ? copy.next : copy.placeholder} />}
        <p className="text-center text-caption text-muted">{copy.privacy} {voiceEnabled && audio.privacy}</p>
      </div>}
    </div>
  );
}
