export const maxSeconds = 20;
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
    const stop = () => {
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
        onStart(stop);
      });
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener("abort", stop);
    }
    signal.throwIfAborted();
    const context = new OfflineAudioContext(1, maxSeconds * rate, rate);
    const decoded = await context.decodeAudioData(await new Blob(chunks).arrayBuffer());
    return encodeWav(decoded.getChannelData(0));
  } finally {
    release();
  }
}
