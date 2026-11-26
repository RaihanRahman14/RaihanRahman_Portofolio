/* apps/certs — certs/: certification cards with a verification stamp or the credential ID. */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const { h, ext } = OS.dom;
  const { fmt } = OS.text;

  OS.apps.certs = ({ content }) => {
    const { C, U } = content;
    return h("div", { class: "app pad" },
      h("p", { class: "meta mb-14" }, fmt(U.certs.intro, { n: C.certs.length })),
      h("div", { class: "certs" }, C.certs.map((c) => h("div", { class: "cert" },
        h("div", null, h("h3", null, c.name), h("div", { class: "meta" }, `${c.issuer} · ${c.date}`)),
        c.verify
          ? ext(U.certs.verified, c.verify, "stamp")
          : h("span", { class: "stamp idonly" }, fmt(U.certs.id, { id: c.credentialId }))))));
  };
})();
