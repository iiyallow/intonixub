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

/* Intonix compatibility hooks shared by document rewriting and page recovery. */
(function () {
    function rewriteCSS(css, rewrite) {
        // Tokenize comments/strings too, so URL-looking content in them stays intact.
        return String(css).replace(/\/\*[\s\S]*?\*\/|@import\s+(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|url\(\s*(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|(?:\\.|[^)\\])*)\s*\)|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/gi, function (token) {
            var match = /^(@import\s+)(["'])([\s\S]*)\2$/i.exec(token);
            if (match) return match[1] + match[2] + rewrite(match[3]) + match[2];
            match = /^url\(\s*([\s\S]*?)\s*\)$/i.exec(token);
            if (!match) return token;
            var value = match[1];
            if ((value[0] === '"' || value[0] === "'") && value[value.length - 1] === value[0]) value = value.slice(1, -1);
            if (!value || /^(data:|blob:|#)/i.test(value)) return token;
            // CSS hex escapes and escaped punctuation are decoded before URL resolution.
            value = value.replace(/\\([0-9a-f]{1,6})\s?|\\([^\r\n])/gi, function (_, hex, char) { return hex ? String.fromCodePoint(parseInt(hex, 16) || 65533) : char; });
            return 'url(' + JSON.stringify(String(rewrite(value))) + ')';
        });
    }
    self.__ixRewriteCSS = rewriteCSS;
    self.__uv$config.construct = function (uv) {
        uv.html.on('element', function (element, type) {
            if (type !== 'rewrite' || !['link', 'script'].includes(element.tagName)) return;
            if (element.tagName === 'link' && !/\bstylesheet\b/i.test(element.getAttribute('rel') || '')) return;
            for (var i = element.attrs.length - 1; i >= 0; i--) {
                if (/^(integrity|crossorigin|__uv-attr-integrity|__uv-attr-crossorigin)$/i.test(element.attrs[i].name)) element.attrs.splice(i, 1);
            }
        });
        var recast = uv.css.recast;
        uv.css.recast = function (text, options, type) {
            if (type !== 'rewrite') return recast.call(this, text, options, type);
            return rewriteCSS(text, function (url) {
                if (String(url).startsWith(uv.meta.origin + uv.prefix)) return url;
                return uv.rewriteUrl(url);
            });
        };
    };
    self.__ixBootstrap = function () {
        if (typeof document === 'undefined' || !self.__uv || self.__ixStylesStarted) return;
        self.__ixStylesStarted = true;
        var uv = self.__uv;
        self.__uv$config.construct(uv);
        // Raw methods bypass UV's source-URL getters; fallback fetch itself stays proxied.
        var get = Element.prototype.getAttribute.__uv$function || Element.prototype.getAttribute;
        var set = Element.prototype.setAttribute.__uv$function || Element.prototype.setAttribute;
        var remove = Element.prototype.removeAttribute.__uv$function || Element.prototype.removeAttribute;
        var attempts = new WeakMap();
        var styles = new WeakMap();
        function raw(node, name) { return get.call(node, name); }
        function sanitize(node) {
            if (node.tagName !== 'SCRIPT' && !(node.tagName === 'LINK' && /\bstylesheet\b/i.test(raw(node, 'rel') || ''))) return;
            ['integrity', 'crossorigin', '__uv-attr-integrity', '__uv-attr-crossorigin'].forEach(function (name) { if (raw(node, name) !== null) remove.call(node, name); });
        }
        async function recover(link, failed) {
            sanitize(link);
            var href = raw(link, 'href');
            if (!href || link.disabled || raw(link, 'rel') !== 'stylesheet') return;
            var absolute = new URL(href, location.href).href;
            var proxied = absolute.startsWith(uv.meta.origin + uv.prefix);
            if (!failed && proxied && link.sheet) return;
            if (!failed && proxied && document.readyState === 'loading') return;
            if (attempts.get(link) === absolute) return;
            attempts.set(link, absolute);
            try {
                var source = proxied ? uv.sourceUrl(absolute) : new URL(href, uv.meta.base).href;
                if (!proxied) set.call(link, 'href', uv.rewriteUrl(source));
                // UV's fetch rewrites once; never pass an already encoded URL to it.
                var response = await self.fetch(source, { cache: 'no-store' });
                if (!response.ok) throw new Error('Stylesheet returned ' + response.status);
                var text = await response.text();
                if (!text.trim() || /^\s*(<!doctype|<html)/i.test(text)) throw new Error('Invalid stylesheet response');
                if (!link.isConnected || attempts.get(link) !== absolute) return;
                // Successful original load wins: don't duplicate its rules.
                if (link.sheet) return;
                var base = response.url || source;
                if (base.startsWith(uv.meta.origin + uv.prefix)) base = uv.sourceUrl(base);
                var style = styles.get(link) || document.createElement('style');
                style.media = link.media;
                style.textContent = rewriteCSS(text, function (url) {
                    if (url.startsWith(uv.meta.origin + uv.prefix)) return url;
                    return uv.rewriteUrl(new URL(url, base).href);
                });
                styles.set(link, style);
                link.after(style);
            } catch (error) { console.warn('Intonix stylesheet recovery failed', error); }
        }
        function visit(node) {
            if (node.nodeType !== 1) return;
            sanitize(node);
            if (node.matches('link[rel="stylesheet"]')) void recover(node, false);
            node.querySelectorAll('script,link[rel="stylesheet"]').forEach(function (child) { sanitize(child); if (child.tagName === 'LINK') void recover(child, false); });
        }
        document.addEventListener('error', function (event) { if (event.target?.matches?.('link[rel="stylesheet"]')) void recover(event.target, true); }, true);
        document.addEventListener('load', function (event) { var style = styles.get(event.target); if (style) { style.remove(); styles.delete(event.target); } }, true);
        new MutationObserver(function (records) {
            records.forEach(function (record) {
                if (record.type === 'attributes') visit(record.target);
                else record.addedNodes.forEach(visit);
                record.removedNodes.forEach(function (node) { var style = styles.get(node); if (style) style.remove(); });
            });
        }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['href', 'rel', 'integrity', 'crossorigin'] });
        document.addEventListener('DOMContentLoaded', function () { visit(document.documentElement); }, { once: true });
        visit(document.documentElement);
    };
})();
