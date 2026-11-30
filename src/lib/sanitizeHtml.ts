/**
 * Cleans rich text before it is put on the page: scripts, frames, forms and every event handler or script link are removed,
 * so only formatting is left. Runs in the browser (it uses DOMParser).
 */
const BLOCKED = "script,style,iframe,object,embed,form,input,button,textarea,select,link,meta,base,svg,math";

export function sanitizeHtml(html: string): string {
  if (typeof window === "undefined") return "";
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll(BLOCKED).forEach((node) => node.remove());
  doc.body.querySelectorAll("*").forEach((node) => {
    for (const { name, value } of Array.from(node.attributes)) {
      const isHandler = name.toLowerCase().startsWith("on");
      const isLink = /^(href|src|xlink:href|action|formaction)$/i.test(name);
      const isScriptUrl = /^(javascript|data|vbscript):/i.test(value.replace(/[\u0000- ]/g, ""));
      if (isHandler || name === "srcdoc" || (isLink && isScriptUrl)) node.removeAttribute(name);
    }
    if (node.tagName === "A") node.setAttribute("rel", "noopener noreferrer");
  });
  return doc.body.innerHTML;
}
