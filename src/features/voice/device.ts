import type { Speech } from "@/lib/server/voice";

export function deviceVoice(voices: SpeechSynthesisVoice[], locale: Speech["locale"]) {
  const local = voices.filter(voice => voice.localService &&
    voice.lang.toLowerCase().split(/[-_]/)[0] === locale);
  return local.find(voice => voice.lang.toLowerCase().replace("_", "-") === locale + "-in") ?? local[0];
}

// Start only from the visitor's device-playback button. Some engines populate
// the voice list asynchronously, so give them a bounded window to do so.
export function playOnDevice(speech: Speech, signal: AbortSignal, onStart: () => void,
  done: (error?: "noVoice" | "failed") => void) {
  if (signal.aborted) return;
  const synth = window.speechSynthesis;
  if (!synth || !window.SpeechSynthesisUtterance) return done("noVoice");
  let utterance: SpeechSynthesisUtterance | undefined;
  let timer: ReturnType<typeof setTimeout>;
  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    synth.removeEventListener("voiceschanged", start);
    signal.removeEventListener("abort", close);
    if (utterance) {
      utterance.onend = utterance.onerror = utterance.onstart = null;
      if (signal.aborted) synth.cancel();
    }
  }
  function finish(error?: "noVoice" | "failed") {
    if (closed) return;
    close();
    done(error);
  }
  function start() {
    if (closed || utterance) return;
    try {
      const voice = deviceVoice(synth.getVoices(), speech.locale);
      if (!voice) return;
      clearTimeout(timer);
      utterance = new SpeechSynthesisUtterance(speech.text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      timer = setTimeout(() => {
        finish("failed");
        synth.cancel();
      }, 5000);
      utterance.onstart = () => {
        clearTimeout(timer);
        onStart();
      };
      utterance.onend = () => finish();
      utterance.onerror = () => finish("failed");
      synth.speak(utterance);
    } catch {
      finish("failed");
    }
  }
  signal.addEventListener("abort", close, { once: true });
  synth.addEventListener("voiceschanged", start);
  timer = setTimeout(() => finish("noVoice"), 1500);
  start();
}
