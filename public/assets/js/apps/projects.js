/* apps/projects — projects/: an explorer with a project list and a detail pane. */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const { h, ext, icon } = OS.dom;

  OS.apps.projects = ({ content }) => {
    const { C, U, profile } = content;
    const pane = h("div", { class: "pane app pad" });
    const navBtns = [];
    const show = (p) => {
      navBtns.forEach((b) => b.setAttribute("aria-current", b.dataset.id === p.id));
      // replaceChildren() would print a skipped (null) section as the text "null", so drop those first.
      pane.replaceChildren(...[
        h("p", { class: "lbl-sm" }, p.tag), h("h2", null, p.name),
        h("p", { class: "mt-10" }, p.desc), h("p", null, p.more),
        p.why ? h("p", { class: "meta" }, p.why) : null,
        h("div", { class: "row stack" }, p.stack.map((t) => h("span", { class: "chip" }, t))),
        h("div", { class: "row" },
          p.demo ? ext(U.projects.demo, p.demo, "btn primary") : null,
          ext(U.projects.source, p.repo, "btn")),
        p.pipeline.length
          ? h("div", { class: "pipeline" }, h("div", { class: "dim" }, U.projects.pipeline),
            p.pipeline.map((s) => h("div", null, h("span", null, "→ "), s)))
          : null,
      ].filter(Boolean));
      pane.scrollTop = 0;
    };
    const nav = h("nav", { "aria-label": U.projects.nav },
      C.projects.map((p) => {
        const b = h("button", { type: "button", "data-id": p.id, on: { click: () => show(p) } }, icon("folder"), p.name);
        navBtns.push(b); return b;
      }),
      ext(U.projects.more, profile("github").url, "btn more"));
    show(C.projects[0]);
    return h("div", { class: "explorer" }, nav, pane);
  };
})();
