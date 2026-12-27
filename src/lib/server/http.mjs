// @ts-check

/** Browser request boundary only. Direct HTTP clients can omit these headers.
 * @param {Request} request
 */
export function allowsBrowserRequest(request) {
  const site = request.headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin") return false;
  const origin = request.headers.get("origin");
  if (origin === null) return true;
  // Next can use an internal URL behind a proxy. The browser sends the public Host.
  try {
    const url = new URL(origin);
    const target = new URL(request.url);
    const protocolMatches = url.protocol === target.protocol ||
      (site === "same-origin" && url.protocol === "https:" && target.protocol === "http:");
    return origin === url.origin && protocolMatches &&
      url.host === (request.headers.get("host") ?? target.host);
  } catch {
    return false;
  }
}

/** Count streamed bytes even when Content-Length is missing or compressed.
 * @param {Request | Response} message
 * @param {number} limit
 */
export async function readBytes(message, limit) {
  const reader = message.body?.getReader();
  if (!reader) throw new Error("Empty body");
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new Error("Body too large");
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks, size);
  } finally {
    reader.releaseLock();
  }
}

/** @param {Request | Response} message
 * @param {number} limit
 */
export async function readJson(message, limit) {
  const bytes = await readBytes(message, limit);
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}
