/* lib/text — string helpers shared by every layer. */
(() => {
  "use strict";
  const OS = (window.RaihanOS = window.RaihanOS || {});

  /** Own-property check: user input never reaches prototype properties. */
  const own = (obj, key) => Object.hasOwn(obj, key);

  /** Fill {name} placeholders from vars; unknown placeholders are left as they are. */
  const fmt = (str, vars) => str.replace(/\{(\w+)\}/g, (m, key) => (own(vars, key) ? String(vars[key]) : m));

  OS.text = Object.freeze({ own, fmt });
})();
