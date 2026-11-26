/* apps/about — about.txt: photo, role, short bio, education. */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const { h } = OS.dom;

  OS.apps.about = ({ content, openApp }) => {
    const { C, U, P, E } = content;
    return h("div", { class: "app pad" },
      h("div", { class: "about" },
        OS.apps.photo(132, P.photoAlt),
        h("div", { class: "txt" },
          h("h2", null, P.name), h("p", { class: "meta" }, P.role + " · " + P.city),
          h("div", { class: "row actions" },
            h("button", { class: "btn primary", type: "button", on: { click: () => openApp("projects") } }, U.about.projects),
            h("button", { class: "btn", type: "button", on: { click: () => openApp("contact") } }, U.about.contact)))),
      C.about.map((p) => h("p", null, p)),
      h("p", { class: "meta mt-18" }, `${E.school} — ${E.degree} · ${E.when}`));
  };
})();
