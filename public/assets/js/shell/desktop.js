/* shell/desktop — the desktop file icons (a 4-column home-screen grid on phones, via CSS). */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const { h, icon } = OS.dom;

  /** Icon order on the desktop. */
  const ORDER = ["terminal", "about", "experience", "projects", "certs", "writing", "portscan", "contact", "cv"];

  /**
   * Render the icons into `nav`.
   * @returns {{focusIcon: (id: string) => void}}
   */
  OS.createDesktop = ({ nav, apps, env, openApp }) => {
    ORDER.forEach((id) => nav.append(h("button", { type: "button", class: "icon", "data-app": id, on: { click: () => openApp(id) } },
      h("span", { class: "glyph" }, icon(apps[id].ico)), h("span", { class: "lbl" }, apps[id].label))));

    /** Return keyboard focus to an app's icon after its window closes (not on phones). */
    function focusIcon(id) {
      const icn = nav.querySelector(`.icon[data-app="${id}"]`); if (icn && !env.phone.matches) icn.focus({ preventScroll: true });
    }

    return Object.freeze({ focusIcon });
  };
})();
