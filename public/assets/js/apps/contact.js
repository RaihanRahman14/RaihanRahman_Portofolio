/* apps/contact — contact.vcf: e-mail (with copy button) and profile links. */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const { h, ext } = OS.dom;

  /** How long the "copied" / "selected" confirmation stays on the button (ms). */
  const CONFIRM_MS = 2200;

  OS.apps.contact = ({ content }) => {
    const { C, U, P } = content;
    const mail = C.links.email;
    const mailEl = h("a", { href: "mailto:" + mail }, mail);
    const copy = h("button", { type: "button", class: "btn sm" }, U.contact.copy);
    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(mail); copy.textContent = U.contact.copied; }
      catch (e) {
        // Clipboard blocked: select the address so the visitor can copy it by hand.
        const r = document.createRange(); r.selectNodeContents(mailEl);
        const s = getSelection(); s.removeAllRanges(); s.addRange(r);
        copy.textContent = U.contact.selected;
      }
      setTimeout(() => { copy.textContent = U.contact.copy; }, CONFIRM_MS);
    });
    return h("div", { class: "app pad" },
      h("div", { class: "vcard" }, OS.apps.photo(84, ""),
        h("div", null, h("h2", null, P.name), h("div", { class: "meta" }, P.cardRole))),
      h("dl", { class: "kv" },
        h("dt", null, U.contact.email), h("dd", null, mailEl, " ", copy),
        C.links.profiles.map((p) => [h("dt", null, p.id.toUpperCase()), h("dd", null, ext(p.text, p.url))])),
      h("p", { class: "meta mt-20" }, U.contact.note));
  };
})();
