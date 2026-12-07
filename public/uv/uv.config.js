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

/* IntonixUB Discord patch: native stubs only; UV owns WebSocket (page contexts only). */
(function () {
    try {
        if (typeof window === 'undefined' || !self.location.pathname.startsWith(self.__uv$config.prefix)) return;
        var target = self.__uv$config.decodeUrl(self.location.pathname.slice(self.__uv$config.prefix.length));
        if (!/(^|\.)discord(app)?\.com$/i.test(new URL(target).hostname)) return;
        Object.defineProperty(window, 'DiscordNative', { configurable: true, get: function () { return undefined; }, set: function () {} });
        if (navigator.mediaDevices) {
            navigator.mediaDevices.getUserMedia = function () { return Promise.reject(new DOMException('Voice is not available in the web console', 'NotAllowedError')); };
        }
        window.addEventListener('unhandledrejection', function (e) { e.preventDefault(); });
    } catch (e) { /* never break the proxied page */ }
})();
