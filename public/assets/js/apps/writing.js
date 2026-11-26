/* apps/writing — writing/: the list of Medium articles. */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const { h, ext } = OS.dom;
  const { fmt } = OS.text;

  OS.apps.writing = ({ content }) => {
    const { C, U, profile } = content;
    return h("div", { class: "app pad feed" },
      h("p", { class: "meta" }, fmt(U.writing.intro, { n: C.articles.length })),
      C.articles.map((x, i) => h("a", { class: "item", href: x.url, target: "_blank", rel: "noopener noreferrer" },
        h("span", { class: "n" }, String(i + 1).padStart(2, "0")),
        h("span", { class: "t" }, x.title),
        h("span", { class: "dim go" }, "↗"))),
      h("p", { class: "mt-16" }, ext(U.writing.all, profile("medium").url)));
  };
})();
