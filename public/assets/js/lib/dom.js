/* lib/dom — tiny DOM builder and element helpers.
   Security: elements are built with createElement/textContent only — never innerHTML — and
   style attributes / on* handler attributes are refused (CSP has no 'unsafe-inline'). */
(() => {
  "use strict";
  const OS = (window.RaihanOS = window.RaihanOS || {});
  const SVG_NS = "http://www.w3.org/2000/svg";

  /** Shorthand for document.getElementById. */
  const $ = (id) => document.getElementById(id);

  /**
   * Create an element.
   * @param {string} tag
   * @param {object|null} attrs  attributes; `class` sets className, `on` is {event: handler}
   * @param {...*} kids  nodes or text (nested arrays are flattened, null/false skipped)
   */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "on") for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
      else if (k === "style" || /^on/i.test(k)) throw new Error("h(): '" + k + "' is not allowed (CSP)");
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat(Infinity))
      if (kid != null && kid !== false) el.append(kid.nodeType ? kid : String(kid));
    return el;
  }

  /** External link: new tab, never leaks the opener or referrer. */
  const ext = (text, href, cls) => h("a", { href, target: "_blank", rel: "noopener noreferrer", class: cls }, text);

  /** <svg class="i"><use href="#i-{id}"></svg> from the inline sprite. */
  const icon = (id, cls) => {
    const s = document.createElementNS(SVG_NS, "svg");
    s.setAttribute("class", "i" + (cls ? " " + cls : ""));
    s.setAttribute("aria-hidden", "true");
    const u = document.createElementNS(SVG_NS, "use");
    u.setAttribute("href", "#i-" + id);
    s.append(u);
    return s;
  };

  OS.dom = Object.freeze({ $, h, ext, icon });
})();
