/* apps/experience — experience.log: work history as log entries. */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const { h } = OS.dom;

  OS.apps.experience = ({ content }) => {
    const { C, U, E } = content;
    return h("div", { class: "app pad log" },
      h("p", { class: "meta" }, U.experience.tail),
      C.experience.map((e) => h("div", { class: "entry" },
        h("div", { class: "ts" }, e.when),
        h("div", null,
          h("div", null, h("span", { class: "lvl" }, U.experience.level), h("b", null, e.role)),
          h("div", { class: "meta" }, `${e.org} · ${e.where}`),
          h("ul", null, e.points.map((p) => h("li", null, p)))))),
      h("p", { class: "meta mt-14" }, `${E.from} → ${E.to}  ${E.school} — ${E.degree}`));
  };
})();
