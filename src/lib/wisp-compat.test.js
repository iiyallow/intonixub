import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { streamResponse, requestStreaming, startKeepalive } from '../../public/epoxy/streaming.mjs';

function config() {
  const context = { self: {}, Ultraviolet: { codec: { xor: { encode: encodeURIComponent, decode: decodeURIComponent } } }, URL };
  vm.runInNewContext(readFileSync('public/uv/uv.config.js', 'utf8'), context);
  return context.self;
}

describe('proxy stylesheet compatibility', () => {
  it('rewrites nested imports, fonts and icons without changing comments, data URLs or text', () => {
    const rewrite = config().__ixRewriteCSS;
    const css = '@import "nested.css" screen; a{src:URL( "../font.woff2" );background:url(icons/a.svg);content:"url(fake)"}/*url(fake)*/b{background:url(data:image/png;base64,ab);mask:url(#mask)}';
    const result = rewrite(css, url => 'https://proxy.test/uv/service/' + encodeURIComponent(new URL(url, 'https://youtube.com/assets/main.css').href));
    expect(result).toContain(encodeURIComponent('https://youtube.com/assets/nested.css'));
    expect(result).toContain(encodeURIComponent('https://youtube.com/font.woff2'));
    expect(result).toContain(encodeURIComponent('https://youtube.com/assets/icons/a.svg'));
    expect(result).toContain('content:"url(fake)"');
    expect(result).toContain('/*url(fake)*/');
    expect(result).toContain('url(data:image/png;base64,ab)');
    expect(result).toContain('url(#mask)');
  });
  it('strips integrity and crossorigin before HTML attribute rewriting', () => {
    let callback;
    const uv = { html: { on: (_, fn) => { callback = fn; } }, css: { recast() {} } };
    config().__uv$config.construct(uv);
    for (const tagName of ['link', 'script']) {
      const element = { tagName, attrs: [{ name: 'integrity' }, { name: 'crossorigin' }, { name: 'src' }], getAttribute: () => 'stylesheet' };
      callback(element, 'rewrite');
      expect(element.attrs.map(a => a.name)).toEqual(['src']);
    }
  });
});

describe('Wisp streaming', () => {
  it('delivers chunks before upstream EOF and removes stale compressed lengths', async () => {
    let upstream;
    const response = new Response(new ReadableStream({ start(c) { upstream = c; } }), { headers: { 'content-encoding': 'gzip', 'content-length': '99' } });
    const result = streamResponse(response);
    expect(result.headers).toEqual([]);
    const reader = result.body.getReader();
    upstream.enqueue(new Uint8Array([1, 2]));
    expect((await reader.read()).value).toEqual(new Uint8Array([1, 2]));
    upstream.enqueue(new Uint8Array([3]));
    expect((await reader.read()).value).toEqual(new Uint8Array([3]));
    upstream.close();
    expect((await reader.read()).done).toBe(true);
  });
  it('cancels only the aborted response while another stream continues', async () => {
    const cancelled = vi.fn();
    const abort = new AbortController();
    const a = streamResponse(new Response(new ReadableStream({ cancel: cancelled })), abort.signal);
    const b = streamResponse(new Response(new Uint8Array([4, 5])));
    const reader = a.body.getReader();
    const pending = reader.read();
    abort.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    expect(cancelled).toHaveBeenCalledOnce();
    expect(await new Response(b.body).arrayBuffer()).toEqual(new Uint8Array([4, 5]).buffer);
  });
  it('disposes late responses when aborted before headers', async () => {
    let resolve;
    const cancel = vi.fn();
    const client = { fetch: () => new Promise(r => { resolve = r; }) };
    const abort = new AbortController();
    const result = requestStreaming(client, 'https://youtube.com', {}, abort.signal);
    abort.abort();
    await expect(result).rejects.toMatchObject({ name: 'AbortError' });
    resolve(new Response(new ReadableStream({ cancel })));
    await Promise.resolve();
    expect(cancel).toHaveBeenCalledOnce();
  });
  it('sends a 20-second HEAD keepalive only while the same relay is open', async () => {
    let tick;
    let open = false;
    const timers = { setInterval: vi.fn(fn => { tick = fn; return 1; }), clearInterval: vi.fn() };
    const client = { fetch: vi.fn(async () => new Response(null)) };
    const stop = startKeepalive(client, 'wss://relay.test/wisp/', () => open, timers);
    expect(timers.setInterval).toHaveBeenCalledWith(expect.any(Function), 20000);
    await tick();
    expect(client.fetch).not.toHaveBeenCalled();
    open = true;
    await tick();
    expect(client.fetch).toHaveBeenCalledWith('https://relay.test/health', { method: 'HEAD', redirect: 'manual' });
    stop();
    expect(timers.clearInterval).toHaveBeenCalledWith(1);
  });
});
