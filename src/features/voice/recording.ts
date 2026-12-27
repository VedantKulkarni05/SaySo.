const maxSeconds = 20;
const rate = 16000;

export function encodeWav(samples: Float32Array) {
  const count = Math.min(rate * maxSeconds, samples.length);
  const wav = new DataView(new ArrayBuffer(44 + count * 2));
  function label(offset: number, value: string) {
    for (let i = 0; i < value.length; i++) wav.setUint8(offset + i, value.charCodeAt(i));
  }
  label(0, "RIFF");
  wav.setUint32(4, 36 + count * 2, true);
  label(8, "WAVEfmt ");
  wav.setUint32(16, 16, true);
  wav.setUint16(20, 1, true);
  wav.setUint16(22, 1, true);
  wav.setUint32(24, rate, true);
  wav.setUint32(28, rate * 2, true);
  wav.setUint16(32, 2, true);
  wav.setUint16(34, 16, true);
  label(36, "data");
  wav.setUint32(40, count * 2, true);
  for (let i = 0; i < count; i++) {
    wav.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), true);
  }
  return wav.buffer;
}

export async function record(signal: AbortSignal, onStart: (stop: () => void) => void,
  getStream = () => navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } })) {
  const stream = await getStream();
  const release = () => stream.getTracks().forEach(track => {
    if (track.readyState !== "ended") track.stop();
  });
  try {
    signal.throwIfAborted();
    const recorder = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    let dispose: (() => void) | undefined;
    let silent = false;
    const stop = () => {
      dispose?.();
      if (recorder.state !== "inactive") recorder.stop();
      release();
    };
    const timeout = setTimeout(stop, maxSeconds * 1000);
    signal.addEventListener("abort", stop, { once: true });
    try {
      await new Promise<void>((resolve, reject) => {
        recorder.ondataavailable = event => chunks.push(event.data);
        recorder.onerror = () => reject(new Error("Recording failed"));
        recorder.onstop = () => resolve();
        recorder.start();
        dispose = monitorInput(stream, empty => {
          silent = empty;
          stop();
        });
        onStart(stop);
      });
    } finally {
      dispose?.();
      clearTimeout(timeout);
      signal.removeEventListener("abort", stop);
    }
    signal.throwIfAborted();
    if (silent) throw new Error("silent");
    const context = new OfflineAudioContext(1, maxSeconds * rate, rate);
    const decoded = await context.decodeAudioData(await new Blob(chunks).arrayBuffer());
    return encodeWav(decoded.getChannelData(0));
  } finally {
    release();
  }
}

// Each sample represents 50 ms. Require several voiced frames so a single
// click cannot arm the trailing-silence timer. Count samples, not wall time,
// so a suspended audio context or throttled tab cannot manufacture silence.
export function createSilenceDetector() {
  let floor = 0.004;
  let voiced = 0;
  let quiet = 0;
  let frames = 0;
  let started = false;
  return (rms: number) => {
    frames++;
    // Seed from modest ambient noise, keeping immediate speech detectable.
    if (frames === 1) floor = Math.max(floor, Math.min(0.01, rms));
    const loud = rms >= Math.max(0.012, floor * (started ? 2 : 3));
    if (loud) {
      voiced++;
      if (voiced >= 4) started = true;
      quiet = 0;
    } else {
      floor += (rms - floor) * (rms < floor ? 0.25 : 0.04);
      voiced = 0;
      quiet++;
    }
    if (started && quiet >= 30) return "finished";
    if (!started && frames >= 120 && quiet >= 10) return "silent";
  };
}

function monitorInput(stream: MediaStream, finish: (empty: boolean) => void) {
  if (typeof AudioContext === "undefined") return;
  let context: AudioContext | undefined;
  let timer: ReturnType<typeof setInterval> | undefined;
  const dispose = () => {
    clearInterval(timer);
    if (context && context.state !== "closed") void context.close().catch(() => {});
    context = undefined;
  };
  try {
    const audio = new AudioContext();
    context = audio;
    const analyser = audio.createAnalyser();
    analyser.fftSize = 2048;
    audio.createMediaStreamSource(stream).connect(analyser);
    if (audio.state === "suspended") void audio.resume().catch(dispose);
    const buffer = new Float32Array(analyser.fftSize);
    const detect = createSilenceDetector();
    timer = setInterval(() => {
      if (audio.state !== "running") return;
      analyser.getFloatTimeDomainData(buffer);
      let power = 0;
      for (const sample of buffer) power += sample * sample;
      const result = detect(Math.sqrt(power / buffer.length));
      if (result) finish(result === "silent");
    }, 50);
    return dispose;
  } catch {
    // Audio analysis is optional. Manual stop and the hard limit still apply.
    dispose();
  }
}
