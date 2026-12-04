/*global Ultraviolet*/
self.__uv$config = {
    prefix: '/uv/service/',
    encodeUrl: Ultraviolet.codec.xor.encode,
    decodeUrl: Ultraviolet.codec.xor.decode,
    handler: '/uv/uv.handler.js',
    client: '/uv/uv.client.js',
    bundle: '/uv/uv.bundle.js',
    config: '/uv/uv.config.js',
    sw: '/uv/uv.sw.js',
};

/* IntonixUB Discord patch: plain-JSON gateway + native stubs (page contexts only). */
(function () {
    try {
        if (typeof window === 'undefined' || !self.location.pathname.startsWith(self.__uv$config.prefix)) return;
        var target = self.__uv$config.decodeUrl(self.location.pathname.slice(self.__uv$config.prefix.length));
        if (!/(^|\.)discord(app)?\.com$/i.test(new URL(target).hostname)) return;
        var wrap = function (C) {
            if (!C || C.__ixWrapped) return C;
            var p = new Proxy(C, {
                construct: function (t, args) {
                    try {
                        var u = new URL(String(args[0]), target);
                        if (/gateway.*discord/i.test(u.hostname)) { u.searchParams.delete('compress'); args = [u.toString()].concat(args.slice(1)); }
                    } catch (e) { /* leave url */ }
                    return Reflect.construct(t, args);
                },
                get: function (t, k) { return k === '__ixWrapped' ? true : Reflect.get(t, k); },
            });
            return p;
        };
        var current = wrap(window.WebSocket);
        Object.defineProperty(window, 'WebSocket', { configurable: true, get: function () { return current; }, set: function (v) { current = wrap(v); } });
        Object.defineProperty(window, 'DiscordNative', { configurable: true, get: function () { return undefined; }, set: function () {} });
        if (navigator.mediaDevices) {
            navigator.mediaDevices.getUserMedia = function () { return Promise.reject(new DOMException('Voice is not available in the web console', 'NotAllowedError')); };
        }
        window.addEventListener('unhandledrejection', function (e) { e.preventDefault(); });
    } catch (e) { /* never break the proxied page */ }
})();
