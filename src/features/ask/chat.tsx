"use client";

import Link from "next/link";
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

type Selection = { id: string; title: string; department: string };
type Turn = { locale: Locale; question: string; result: AskResult };
type Props = { voiceEnabled: boolean; initial?: Selection; prompt: string; invalid: boolean };

export function AskChat({ voiceEnabled, initial, prompt, invalid }: Props) {
  const [locale, setLocale] = useState<Locale>("en");
  const copy = messages(locale);
  const voice = useVoice();
  const audio = voiceMessages(locale);
  const [selection, setSelection] = useState(initial);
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
    transcript.current?.scrollTo({ top: latest.current ? latest.current.offsetTop - 20 : 0, behavior: "instant" });
  }, [turns, pending, error]);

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
    setSelection(undefined);
    if (initial || prompt || invalid) window.history.replaceState(null, "", "/ask");
    requestAnimationFrame(() => composer.current?.querySelector("input")?.focus());
  }

  async function ask(question: string, schemeId = selection?.id) {
    if (request.current || voice.listening) return;
    voice.cancel();
    const controller = new AbortController();
    request.current = controller;
    setPending(question);
    setDraft("");
    setError("");
    try {
      const res = await fetch("/api/ask", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, schemeId, locale }),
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
      setTurns(previous => [...previous, { question, result, locale }]);
      const scheme = "scheme" in result && result.scheme;
      setSelection(scheme ? { id: scheme.id, title: scheme.source.title, department: scheme.department } : undefined);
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
    if (prompt && draft === copy.starter) setDraft(messages(next).starter);
    setLocale(next);
  }
  return (
    <div lang={locale} className="relative flex h-dvh flex-col overflow-hidden wrap-anywhere [&_:focus-visible]:outline-accent">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-surface px-3 py-2 md:px-8 md:py-3">
        <Link href="/" aria-label={`SaySo · ${copy.home}`} className="text-wordmark-compact font-bold lg:text-wordmark">
          SaySo<span className="text-accent">.</span>
        </Link>
        <Link href="/" className="hidden rounded-pill bg-background px-5 py-3 text-nav font-semibold md:inline-flex">
          ← {copy.home}
        </Link>
        <Link href="/schemes" className="py-3 text-nav font-semibold text-accent hover:underline">{copy.schemes}</Link>
        <Button variant="secondary" size="compact" className="ml-auto" onClick={clear}
          disabled={!turns.length && !selection && !draft && !pending && !error && !voice.listening}>
          <Icon name="plus" size={15} /> {copy.reset}
        </Button>
        <div className="flex max-sm:w-full max-sm:justify-center">
          <LanguageSwitcher locale={locale} onChange={changeLanguage} label={copy.language} />
        </div>
      </header>
      <main ref={transcript} className="relative min-h-0 flex-1 overflow-y-auto px-4" aria-label="Ask SaySo" tabIndex={0}>
        {!turns.length && !pending ? (
          <section className="mx-auto flex min-h-full max-w-3xl flex-col justify-center gap-4 py-8 text-center sm:gap-5">
            <p className="text-label font-semibold text-accent">{copy.region} · MahaDBT 2.0</p>
            <h1 className="text-guide-heading-compact font-bold tracking-tight md:text-guide-heading">
              {selection?.title ?? copy.heading}
            </h1>
            <p className={`text-2xl text-accent md:text-3xl ${locale === "en" ? "font-editorial italic" : ""}`}>{copy.tagline}</p>
            <p className="text-muted md:text-body-lg">{selection?.department ?? copy.description}</p>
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
            {turns.map(({ question, result, locale: turnLocale }, i) => {
              const active = i === turns.length - 1 && !pending;
              const speech = result.speech;
              const reading = speech && speech === voice.active;
              const controls = voiceMessages(turnLocale);
              return <div key={i} lang={turnLocale} tabIndex={-1} ref={active ? latest : undefined} className="space-y-3">
                <p className="ml-auto w-fit max-w-[90%] rounded-card bg-dark-surface px-4 py-3 text-white">{question}</p>
                <article className="space-y-4 rounded-panel border border-border bg-surface p-4 leading-relaxed sm:p-6">
                  <p className="text-xl font-bold tracking-tight">SaySo<span className="text-accent">.</span></p>
                  <ChatResponse locale={turnLocale} result={result} question={question} choose={active && !voice.listening ? ask : undefined} />
                  {speech && <Button size="compact" variant="soft" disabled={voice.listening || !!pending}
                    aria-pressed={!!reading} onClick={() => voice.play(speech)}>
                    {reading ? (voice.phase === "loading" ? controls.cancel : controls.stop)
                      : speech.locale !== turnLocale ? controls.readOriginal : controls.read}
                  </Button>}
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
      <div ref={composer} className="mx-auto max-h-[50dvh] w-full max-w-[47rem] shrink-0 space-y-2 overflow-y-auto px-4 pt-2 pb-3">
        <p role="status" className="sr-only">{pending ? copy.checking : turns.length ? copy.ready : ""}</p>
        {error && <p role="alert" className="text-label font-semibold text-accent">{copy[error]}</p>}
        {selection && !!turns.length && <p className="truncate text-label text-muted" title={selection.title}>
          {copy.follow} · {selection.title}
        </p>}
        {voice.notice && <p role="status" className="text-label text-accent">{audio[voice.notice]}</p>}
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
        ) : <QuestionComposer value={draft} onChange={setDraft} onSubmit={ask} disabled={!!pending}
          onSpeak={voiceEnabled ? speak : undefined} speakLabel={audio.speak}
          inputLabel={copy.question} sendLabel={copy.send}
          placeholder={turns.length || selection ? copy.next : copy.placeholder} />}
        <p className="text-center text-caption text-muted">{copy.privacy} {voiceEnabled && audio.privacy}</p>
      </div>
    </div>
  );
}
