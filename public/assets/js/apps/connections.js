/* apps/connections — connections/: people grouped under a heading (e.g. Senior), each with a link
   to their site, their role at an organisation (linked) and a short note. */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const { h, ext } = OS.dom;

  OS.apps.connections = ({ content }) => {
    const { C, U } = content;
    return h("div", { class: "app pad conn" },
      C.connections.map((g) => h("section", { class: "conn-group" },
        h("h2", { class: "conn-h" }, g.label),
        g.people.map((p) => h("div", { class: "person" },
          h("h3", null, ext(p.name + " ↗", p.url)),
          h("p", { class: "meta" }, p.role + U.connections.at, ext(p.org, p.orgUrl)),
          h("p", { class: "note" }, p.note))))));
  };
})();
