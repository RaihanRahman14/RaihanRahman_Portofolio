/* apps/about — about.txt: photo, role, short bio, education. */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const { h, ext } = OS.dom;

  OS.apps.about = ({ content, openApp }) => {
    const { C, U, P, E, rich } = content;
    const paragraph = (para) => h("p", null, rich(para, (part) => ext(part.text, part.url)));
    return h("div", { class: "app pad" },
      h("div", { class: "about" },
        OS.apps.photo(132, P.photoAlt),
        h("div", { class: "txt" },
          h("h2", null, P.name), h("p", { class: "meta" }, P.role + " · " + P.city),
          h("div", { class: "row actions" },
            h("button", { class: "btn primary", type: "button", on: { click: () => openApp("projects") } },
              U.about.projects),
            h("button", { class: "btn", type: "button", on: { click: () => openApp("contact") } }, U.about.contact)))),
      C.about.map(paragraph),
      h("p", { class: "meta mt-18" }, `${E.school} — ${E.degree} · ${E.when}`));
  };
})();
