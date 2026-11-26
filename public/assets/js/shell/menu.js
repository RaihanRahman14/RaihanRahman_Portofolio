/* shell/menu — the RaihanOS menu (top-left brand button) and the desktop right-click menu:
   open terminal / about, themes, language, restart. */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const { h, icon } = OS.dom;

  /** Smallest gap between the menu and the viewport edge (px). */
  const EDGE = 8;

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

    function closeMenu() {
      if (menuEl) { menuEl.remove(); menuEl = null; brand.setAttribute("aria-expanded", "false"); }
    }

    /** A menu button that closes the menu, then runs `action`. */
    const item = (role, attrs, action, ...kids) =>
      h("button", { type: "button", role, ...attrs, on: { click: () => { closeMenu(); action(); } } }, ...kids);

    function showMenu(x, y) {
      closeMenu();
      const cur = theme.current();
      menuEl = h("div", { class: "menu", role: "menu" },
        item("menuitem", {}, () => openApp("terminal"), icon("term"), U.menu.terminal),
        item("menuitem", {}, () => openApp("about"), icon("file"), U.menu.about),
        h("hr"), h("div", { class: "sub" }, U.menu.theme),
        Object.keys(theme.THEMES).map((t) =>
          item("menuitemradio", { "aria-checked": String(t === cur), class: t === cur ? "on" : null },
            () => theme.set(t), t)),
        h("hr"), h("div", { class: "sub" }, U.menu.lang),
        h("button", { type: "button", role: "menuitemradio", "aria-checked": "true", class: "on", lang: C.lang,
          on: { click: closeMenu } }, U.menu.langSelf),
        item("menuitemradio", { "aria-checked": "false", lang: C.alt.lang },
          () => location.assign(C.alt.path), C.alt.name),
        h("hr"),
        item("menuitem", {}, restart, U.menu.restart));
      document.body.append(menuEl);
      // Keep the menu on screen.
      const r = menuEl.getBoundingClientRect();
      menuEl.style.left = Math.max(EDGE, Math.min(innerWidth - r.width - EDGE, x)) + "px";
      menuEl.style.top = Math.max(EDGE, Math.min(innerHeight - r.height - EDGE, y)) + "px";
      menuEl.querySelector("button").focus();
    }

    brand.addEventListener("click", (e) => {
      e.stopPropagation();
      if (menuEl) return closeMenu();
      const r = e.currentTarget.getBoundingClientRect();
      showMenu(r.left, r.bottom + 4);
      brand.setAttribute("aria-expanded", "true");
    });
    desk.addEventListener("contextmenu", (e) => {
      if (e.target.closest(".win")) return;
      e.preventDefault(); showMenu(e.clientX, e.clientY);
    });
    document.addEventListener("pointerdown", (e) => {
      if (menuEl && !menuEl.contains(e.target) && !e.target.closest("#brand")) closeMenu();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
  };
})();
