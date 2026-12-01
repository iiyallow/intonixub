/** Reapply local cloaking after the router updates the document head. */
export function installTabCloak(doc: Document, title: string, favicon: string) {
  if (!title && !favicon) return () => {};
  let pageTitle = doc.title;
  const apply = () => {
    if (title && doc.title !== title) {
      pageTitle = doc.title;
      doc.title = title;
    }
    if (favicon) {
      let icons = Array.from(doc.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]'));
      if (!icons.length) {
        const icon = doc.createElement("link");
        icon.rel = "icon";
        doc.head.appendChild(icon);
        icons = [icon];
      }
      for (const icon of icons) {
        if (icon.getAttribute("href") !== favicon) icon.setAttribute("href", favicon);
        if (icon.hasAttribute("type")) icon.removeAttribute("type");
      }
    }
  };
  const observer = new MutationObserver(apply);
  observer.observe(doc.head, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["href", "rel", "type"] });
  apply();
  return () => {
    observer.disconnect();
    if (title && doc.title === title) doc.title = pageTitle;
    if (favicon) {
      for (const icon of doc.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]')) icon.href = "/favicon.ico";
    }
  };
}