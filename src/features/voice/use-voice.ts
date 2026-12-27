"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/components/ui/language-switcher";
import type { Speech } from "@/lib/server/voice";
import { playOnDevice } from "./device";
import { record } from "./recording";

type Phase = "idle" | "permission" | "recording" | "ready" | "transcribing" | "loading" | "playing";
type Feedback = "silent" | "noVoice" | "denied" | "failed" | "unsupported" | "limit" | "unclear" | "review" | "expired" | "disabled";

async function post(path: string, headers: Record<string, string>, body: BodyInit, signal: AbortSignal) {
  const response = await fetch(path, {
    method: "POST", headers, body, signal: AbortSignal.any([signal, AbortSignal.timeout(18000)]),
  });
  if (!response.ok) {
    const { code } = await response.json();
    throw new Error(code);
  }
  return response;
}

function feedback(error: unknown): Feedback {
  if (error instanceof DOMException && error.name === "NotAllowedError") return "denied";
  if (error instanceof Error) {
    switch (error.message) {
      case "silent": case "disabled": case "expired": case "limit": case "unclear": return error.message;
      case "invalid": return "unclear";
    }
  }
  return "failed";
}

export function useVoice() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [notice, setNotice] = useState<Feedback>();
  const [fallback, setFallback] = useState<Speech>();
  const [active, setActive] = useState<Speech>();
  const current = useRef<AbortController | null>(null);
  const stopRecording = useRef<() => void>(undefined);
  const clip = useRef<ArrayBuffer | null>(null);
  const cache = useRef(new WeakMap<Speech, Blob>());

  useEffect(() => () => current.current?.abort(), []);

  function cancel(message?: Feedback) {
    current.current?.abort();
    current.current = null;
    stopRecording.current = undefined;
    clip.current = null;
    setPhase("idle");
    setActive(undefined);
    setFallback(undefined);
    setNotice(message);
  }

  async function listen() {
    cancel();
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder || !window.OfflineAudioContext) {
      setNotice("unsupported");
      return;
    }
    const controller = new AbortController();
    current.current = controller;
    const { signal } = controller;
    setPhase("permission");
    try {
      const wav = await record(signal, stop => {
        setPhase("recording");
        stopRecording.current = stop;
      });
      signal.throwIfAborted();
      if (wav.byteLength < 8044) return cancel("unclear");
      clip.current = wav;
      setPhase("ready");
    } catch (error) {
      if (!signal.aborted) cancel(feedback(error));
    }
  }

  async function transcribe(language: Locale, onText: (text: string) => boolean) {
    const wav = clip.current;
    const signal = current.current?.signal;
    if (!wav || !signal || signal.aborted) return;
    clip.current = null;
    setPhase("transcribing");
    try {
      const response = await post("/api/stt", { "Content-Type": "audio/wav", "x-sayso-locale": language }, wav, signal);
      const { transcript } = await response.json();
      if (!signal.aborted) cancel(onText(transcript) ? "review" : "unclear");
    } catch (error) {
      if (!signal.aborted) cancel(feedback(error));
    }
  }

  async function play(speech: Speech, device = false) {
    cancel();
    if (active === speech) return;
    const controller = new AbortController();
    current.current = controller;
    const { signal } = controller;
    setActive(speech);
    setPhase("loading");
    if (device) {
      playOnDevice(speech, signal, () => setPhase("playing"), cancel);
      return;
    }

    function offerDevice(error: unknown) {
      if (signal.aborted) return;
      cache.current.delete(speech);
      cancel(feedback(error));
      if (window.speechSynthesis && window.SpeechSynthesisUtterance) setFallback(speech);
    }
    try {
      let audio = cache.current.get(speech);
      if (!audio) {
        const response = await post("/api/tts", { "Content-Type": "application/json" }, JSON.stringify(speech), signal);
        audio = await response.blob();
        signal.throwIfAborted();
        cache.current.set(speech, audio);
      }
      const url = URL.createObjectURL(audio);
      const player = new Audio(url);
      signal.addEventListener("abort", () => {
        player.onended = player.onerror = null;
        player.pause();
        player.removeAttribute("src");
        URL.revokeObjectURL(url);
      }, { once: true });
      player.onended = () => cancel();
      player.onerror = offerDevice;
      await player.play();
      if (!signal.aborted) setPhase("playing");
    } catch (error) {
      offerDevice(error);
    }
  }

  return { phase, notice, active, fallback, listen, transcribe, play, cancel, finish: () => stopRecording.current?.(),
    listening: phase === "permission" || phase === "recording" || phase === "ready" || phase === "transcribing" };
}
