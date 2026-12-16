/** Keep decompressed bodies streaming; cancellation owns only this response. */
export function streamResponse(response, signal) {
  const headers = [];
  const raw = response.rawHeaders || Object.fromEntries(response.headers);
  const entries = Array.isArray(raw) ? raw : Object.entries(raw);
  const encoding = entries.find(([key]) => key.toLowerCase() === 'content-encoding')?.[1];
  const decoded = /^(gzip|br)$/i.test(String(encoding));
  for (const [key, value] of entries) {
    if (decoded && /^(content-encoding|content-length)$/i.test(key)) continue;
    for (const item of Array.isArray(value) ? value : [value]) headers.push([key, item]);
  }
  const body = response.body;
  if (!body) return { body: null, headers, status: response.status, statusText: response.statusText };
  const reader = body.getReader();
  let done = false;
  let controller;
  const cleanup = () => signal?.removeEventListener('abort', abort);
  const cancel = async (reason) => {
    if (done) return;
    done = true;
    cleanup();
    await reader.cancel(reason);
  };
  const abort = () => {
    if (done) return;
    controller.error(signal.reason || new DOMException('Request aborted', 'AbortError'));
    void cancel(signal.reason).catch(() => {});
  };
  const streaming = new ReadableStream({
    start(value) {
      controller = value;
      signal?.addEventListener('abort', abort, { once: true });
      if (signal?.aborted) abort();
    },
    async pull(value) {
      if (done) return;
      try {
        const chunk = await reader.read();
        if (done) return;
        if (chunk.done) { done = true; cleanup(); value.close(); }
        else value.enqueue(chunk.value);
      } catch (error) { if (!done) { done = true; cleanup(); value.error(error); } }
    },
    cancel,
  }, { highWaterMark: 0 });
  return { body: streaming, headers, status: response.status, statusText: response.statusText };
}

export async function requestStreaming(client, url, options, signal) {
  signal?.throwIfAborted();
  // Epoxy has no fetch AbortSignal API. If cancelled before headers, dispose
  // the response as soon as it arrives; never reset the shared stream provider.
  let listener;
  const pending = client.fetch(url, options);
  if (!signal) return streamResponse(await pending);
  const aborted = new Promise((_, reject) => {
    listener = () => reject(signal.reason || new DOMException('Request aborted', 'AbortError'));
    signal.addEventListener('abort', listener, { once: true });
  });
  pending.then(response => {
    if (signal.aborted) void response.body?.cancel(signal.reason).catch(() => {});
  }, () => {});
  try { return streamResponse(await Promise.race([pending, aborted]), signal); }
  finally { signal.removeEventListener('abort', listener); }
}

/** A valid HTTP HEAD on the SAME multiplexed connection, not a fake Wisp packet.
 * Browser WebSocket cannot send control-frame pings. Epoxy owns DATA/CONTINUE/CLOSE.
 */
export function startKeepalive(client, relay, isOpen, timers = globalThis) {
  const health = new URL('/health', relay);
  health.protocol = health.protocol === 'wss:' ? 'https:' : 'http:';
  let busy = false;
  const timer = timers.setInterval(async () => {
    if (busy || !isOpen()) return;
    busy = true;
    try {
      const response = await client.fetch(health.href, { method: 'HEAD', redirect: 'manual' });
      await response.body?.cancel();
    } catch { /* Normal requests report connection failures. */ }
    finally { busy = false; }
  }, 20000);
  return () => timers.clearInterval(timer);
}

/** Native WebSocket adapter using Epoxy's documented custom provider API. */
export function websocketProvider(relay, state) {
  return () => new Promise((resolve, reject) => {
    const socket = new WebSocket(relay);
    socket.binaryType = 'arraybuffer';
    let controller;
    let ended = false;
    const end = (error) => {
      if (ended) return;
      ended = true;
      state.open = false;
      if (controller) error ? controller.error(error) : controller.close();
      else reject(error || new Error('Wisp closed before opening'));
    };
    socket.addEventListener('error', () => end(new Error('Wisp connection failed')));
    socket.addEventListener('close', () => end());
    socket.addEventListener('message', event => { if (!ended) controller.enqueue(event.data); });
    socket.addEventListener('open', () => {
      state.open = true;
      const read = new ReadableStream({
        start(value) { controller = value; },
        cancel() { ended = true; state.open = false; socket.close(); },
      });
      const write = new WritableStream({
        write(packet) {
          if (socket.readyState !== WebSocket.OPEN) throw new Error('Wisp connection closed');
          socket.send(packet);
        },
        close() { socket.close(); },
        abort() { socket.close(); },
      });
      resolve({ read, write });
    });
  });
}
