/* shell/menu — the RaihanOS menu (top-left brand button) and the desktop right-click menu:
   open terminal / about, themes, language, restart. */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const { h, icon } = OS.dom;

  /**
   * @param {object} deps
   * @param {HTMLElement} deps.brand  the top-bar menu button
   * @param {HTMLElement} deps.desk   right-click target
   * @param {object} deps.content
   * @param {object} deps.theme
   * @param {(id: string) => void} deps.openApp
   * @param {() => void} deps.restart
   */
  OS.createMenu = ({ brand, desk, content, theme, openApp, restart }) => {
    const { C, U } = content;
    let menuEl = null;

    function closeMenu() { if (menuEl) { menuEl.remove(); menuEl = null; brand.setAttribute("aria-expanded", "false"); } }

    function showMenu(x, y) {
      closeMenu();
      const cur = theme.current();
      menuEl = h("div", { class: "menu", role: "menu" },
        h("button", { type: "button", role: "menuitem", on: { click: () => { closeMenu(); openApp("terminal"); } } }, icon("term"), U.menu.terminal),
        h("button", { type: "button", role: "menuitem", on: { click: () => { closeMenu(); openApp("about"); } } }, icon("file"), U.menu.about),
        h("hr"), h("div", { class: "sub" }, U.menu.theme),
        Object.keys(theme.THEMES).map((t) => h("button", { type: "button", role: "menuitemradio", "aria-checked": String(t === cur), class: t === cur ? "on" : null, on: { click: () => { closeMenu(); theme.set(t); } } }, t)),
        h("hr"), h("div", { class: "sub" }, U.menu.lang),
        h("button", { type: "button", role: "menuitemradio", "aria-checked": "true", class: "on", lang: C.lang, on: { click: closeMenu } }, U.menu.langSelf),
        h("button", { type: "button", role: "menuitemradio", "aria-checked": "false", lang: C.alt.lang, on: { click: () => { closeMenu(); location.assign(C.alt.path); } } }, C.alt.name),
        h("hr"),
        h("button", { type: "button", role: "menuitem", on: { click: () => { closeMenu(); restart(); } } }, U.menu.restart));
      document.body.append(menuEl);
      // Keep the menu on screen.
      const r = menuEl.getBoundingClientRect();
      menuEl.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x)) + "px";
      menuEl.style.top = Math.max(8, Math.min(innerHeight - r.height - 8, y)) + "px";
      menuEl.querySelector("button").focus();
    }

    brand.addEventListener("click", (e) => { e.stopPropagation(); if (menuEl) return closeMenu(); const r = e.currentTarget.getBoundingClientRect(); showMenu(r.left, r.bottom + 4); brand.setAttribute("aria-expanded", "true"); });
    desk.addEventListener("contextmenu", (e) => { if (e.target.closest(".win")) return; e.preventDefault(); showMenu(e.clientX, e.clientY); });
    document.addEventListener("pointerdown", (e) => { if (menuEl && !menuEl.contains(e.target) && !e.target.closest("#brand")) closeMenu(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
  };
})();
