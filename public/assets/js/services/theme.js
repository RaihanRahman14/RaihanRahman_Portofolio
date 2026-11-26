/* services/theme — colour themes. The default theme has no body[data-term]; the others set it.
   The choice is saved in localStorage (wrapped in try/catch: storage may be unavailable). */
(() => {
  "use strict";
  const OS = (window.RaihanOS = window.RaihanOS || {});
  const { own } = OS.text;

  /**
   * @param {object} deps
   * @param {Array<{id: string, desc: string}>} deps.themes  content `themes` list
   * @param {() => void} deps.onChange  called after every theme switch (wallpaper re-reads colours)
   */
  OS.createTheme = ({ themes, onChange }) => {
    const { defaultTheme, storage } = OS.config;
    /** {themeId: description}, in content order. */
    const THEMES = Object.fromEntries(themes.map((t) => [t.id, t.desc]));

    const current = () => document.body.dataset.term || defaultTheme;

    function set(name) {
      if (name === defaultTheme) delete document.body.dataset.term; else document.body.dataset.term = name;
      try { localStorage.setItem(storage.theme, name); } catch (e) { /* storage unavailable */ }
      onChange();
    }

    /** Re-apply the saved theme (only known theme ids are accepted). */
    function restore() {
      try {
        const t = localStorage.getItem(storage.theme);
        if (t && own(THEMES, t)) { if (t !== defaultTheme) document.body.dataset.term = t; }
      } catch (e) { /* ignore */ }
    }

    return Object.freeze({ THEMES, has: (name) => own(THEMES, name), current, set, restore });
  };
})();
