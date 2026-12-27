// Route bundles in one Node process share these bounded observations.
// There is deliberately no active probe or request metadata.
const services = ["gemini", "stt", "tts"];
const lifetime = 15 * 60_000;

export function createHealthMonitor(now = Date.now) {
  const history = new Map(services.map(service => [service, []]));
  function observe(service, outcome) {
    const entries = history.get(service);
    if (!entries || !["success", "failure", "timeout"].includes(outcome)) return;
    entries.push({ at: now(), outcome });
    if (entries.length > 3) entries.shift();
  }
  function status(service, enabled) {
    if (!enabled) return "disabled";
    const cutoff = now() - lifetime;
    const recent = history.get(service).filter(entry => entry.at > cutoff);
    if (!recent.length) return "unknown";
    if (recent.every(entry => entry.outcome === "success")) return "available";
    if (recent.length === 3 && recent.every(entry => entry.outcome !== "success")) return "unavailable";
    return "degraded";
  }
  return { observe, status };
}

const key = Symbol.for("sayso.provider-health.v1");
const monitor = globalThis[key] ??= createHealthMonitor();

export function providerHealth() {
  const voice = Boolean(process.env.SARVAM_API_KEY?.trim());
  return {
    gemini: monitor.status("gemini", Boolean(process.env.GEMINI_API_KEY?.trim())),
    sarvam: { transcription: monitor.status("stt", voice), playback: monitor.status("tts", voice) },
  };
}

// Call only after input validation, local quota checks and cache lookup.
export function trackCall(service, signal, deadline) {
  let finished = false;
  return (success, timeoutError = false) => {
    if (finished || signal.aborted) return;
    finished = true;
    const timedOut = deadline.aborted || timeoutError;
    monitor.observe(service, timedOut ? "timeout" : success ? "success" : "failure");
  };
}
