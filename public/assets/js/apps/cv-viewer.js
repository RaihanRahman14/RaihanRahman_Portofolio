/* apps/cv-viewer — cv.pdf shown as a page viewer instead of an embedded PDF: CSP blocks
   frames/objects and many phones can't render PDFs inline. The generator ships the exact markup
   cv.pdf is printed from in <template id="tpl-cv">; here it is laid out onto A4 sheets the same
   way print does it, with zoom controls and a floating download button. */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const { $, h, icon } = OS.dom;
  const { fmt } = OS.text;

  /** Zoom presets for the − / + buttons, and the overall zoom limits. */
  const STEPS = [0.5, 0.67, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
  const ZOOM_MIN = 0.25, ZOOM_MAX = 2;
  /** Width of an A4 sheet in CSS pixels (210mm at 96 dpi), used before the first sheet exists. */
  const A4_WIDTH_PX = 794;
  // Leaves are kept whole; these containers may continue on the next sheet (as a shallow copy).
  const SPLIT = new Set(["SECTION", "UL", "OL", "DL"]);

  /** Flatten the CV into unbreakable leaves, each with the containers it sits in. */
  function leaves(node, path, list) {
    for (const kid of node.children) {
      if (SPLIT.has(kid.tagName)) leaves(kid, [...path, kid], list);
      else list.push({ el: kid, path });
    }
    return list;
  }

  OS.apps.cv = ({ content }) => {
    const V = content.U.cvApp;
    const src = document.importNode($("tpl-cv").content, true).firstElementChild;
    src.querySelector(".noprint")?.remove();
    const stack = h("div", { class: "stack" });
    const pages = h("div", { class: "pages" }, stack);
    const scroller = h("div", { class: "scroller", tabindex: "0", role: "document", "aria-label": V.label }, pages);
    const count = h("span", { class: "count", "aria-live": "polite" });
    const pct = h("span", { class: "pct" });
    const tool = (ico, label, fn) =>
      h("button", { type: "button", "aria-label": label, title: label, on: { click: fn } }, icon(ico));
    let zoom = 1, fitMode = true, sheets = [];

    /** Pour the leaves into A4 sheets, starting a new sheet whenever one overflows. */
    function paginate() {
      const all = leaves(src, [], []);
      const groups = [];   // a heading or skill name never ends a sheet on its own
      for (let i = 0; i < all.length; i++)
        groups.push(/^(H2|DT)$/.test(all[i].el.tagName) && all[i + 1] ? [all[i], all[++i]] : [all[i]]);
      let sheet, copies, limit, used;
      const newSheet = () => {
        sheet = h("div", { class: "cv sheet" }); stack.append(sheet); copies = new Map(); used = false;
        // the lowest y a leaf may reach on this sheet
        limit = sheet.getBoundingClientRect().top + sheet.clientHeight
          - parseFloat(getComputedStyle(sheet).paddingBottom);
      };
      const container = (path) => path.reduce((parent, node) => {
        if (!copies.has(node)) { const c = node.cloneNode(false); parent.append(c); copies.set(node, c); }
        return copies.get(node);
      }, sheet);
      const put = (group) => group.map(({ el, path }) => {
        const c = el.cloneNode(true); container(path).append(c); return c;
      });
      stack.replaceChildren(); newSheet();
      for (const group of groups) {
        const placed = put(group);
        const overflow = placed.some((c) => c.getBoundingClientRect().bottom > limit + 0.5);
        if (overflow && used) {
          placed.forEach((c) => c.remove());
          for (const [node, c] of [...copies].reverse()) if (!c.childElementCount) { c.remove(); copies.delete(node); }
          newSheet(); put(group);
        }
        used = true;
      }
      sheets = [...stack.children];
    }

    function setZoom(z, fit) {
      fitMode = !!fit;
      const pos = scroller.scrollTop / Math.max(1, scroller.scrollHeight);
      zoom = Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) * 100) / 100;
      stack.style.zoom = zoom;
      pct.textContent = Math.round(zoom * 100) + "%";
      scroller.scrollTop = pos * scroller.scrollHeight;
      updateCount();
    }
    /** Zoom at which one sheet fills the viewer's width. */
    const fitZoom = () => (scroller.clientWidth - 2 * parseFloat(getComputedStyle(pages).paddingLeft))
      / (sheets[0] ? sheets[0].offsetWidth : A4_WIDTH_PX);
    function updateCount() {
      const mark = scroller.getBoundingClientRect().top + scroller.clientHeight * 0.4;
      let n = 1; sheets.forEach((s, i) => { if (s.getBoundingClientRect().top <= mark) n = i + 1; });
      count.textContent = fmt(V.page, { n, total: sheets.length });
    }
    scroller.addEventListener("scroll", updateCount, { passive: true });

    // Pagination needs real layout, so wait until the window is in the document and has a size.
    const start = () => {
      if (!scroller.isConnected || !scroller.clientWidth) { requestAnimationFrame(start); return; }
      stack.style.zoom = 1; paginate();
      setZoom(Math.min(1, fitZoom()), true);
      new ResizeObserver(() => {
        if (fitMode && scroller.clientWidth) setZoom(Math.min(1, fitZoom()), true);
      }).observe(scroller);
    };
    requestAnimationFrame(start);

    return h("div", { class: "pdfv" }, scroller,
      h("a", { class: "btn primary dl", href: OS.config.cvUrl, download: OS.config.cvDownloadName },
        icon("dl"), V.download),
      h("div", { class: "tools", role: "toolbar", "aria-label": V.toolbar },
        count, h("span", { class: "sep", "aria-hidden": "true" }),
        tool("min", V.zoomOut, () => setZoom([...STEPS].reverse().find((s) => s < zoom - 0.001) ?? STEPS[0])),
        pct,
        tool("plus", V.zoomIn, () => setZoom(STEPS.find((s) => s > zoom + 0.001) ?? STEPS[STEPS.length - 1])),
        tool("fit", V.fit, () => setZoom(fitZoom(), true))));
  };
})();
