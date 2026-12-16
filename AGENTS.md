<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Portable saves read and merge Ultraviolet's native cookie database with revived Date fields; this keeps both proxy transports compatible without exporting the app's own authentication session.
- Keep seasonal availability in the browser-safe Christmas helper, seasonal visuals scoped to the theme selector, and snowfall in the shared shell; permanent themes and proxy content remain unaffected.
- Maintain tab cloaking with a shared head observer that reapplies after router metadata changes and restores the current page title when disabled.
- Neon City theme draws its scrolling skyline with fixed body pseudo-elements scoped to its theme selector; each layer animates by exactly its tile width to loop seamlessly.
- Navigation mode and theme-animation toggle are settings mirrored to `data-nav`/`data-fx` on <html>; layout and scenery react in CSS so pages need no changes.
- Page transitions key a wrapper on the pathname in __root and use spring keyframes in styles.css, disabled under reduced motion.
- Discord-specific proxy fixes live in public/uv/uv.config.js, guarded to discord hosts and page contexts; never override WebSocket there because UV's handler hooks it next and Discord expects its compressed gateway.

- Keep proxy compatibility in UV config hooks and Epoxy streaming helpers; preserve decoded streaming bodies and let Epoxy own Wisp flow control instead of inventing client CONTINUE packets.
- Wisp keepalives use a small HEAD through the same Epoxy connection; browser WebSocket cannot send control-frame pings. Cancellation must never reset the shared provider.
