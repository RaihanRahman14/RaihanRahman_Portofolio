/* core/content — read-only access to window.RAIHAN_CONTENT (generated from content/*.json). */
(() => {
  "use strict";
  const OS = (window.RaihanOS = window.RaihanOS || {});

  /**
   * Short names for the content sections every module uses.
   * C = whole document, U = ui labels, T = terminal labels, P = person, E = education.
   */
  OS.createContent = (C) => Object.freeze({
    C,
    U: C.ui,
    T: C.ui.term,
    P: C.person,
    E: C.education,
    /** A links.profiles entry by id ("github", "medium", …). */
    profile: (id) => C.links.profiles.find((p) => p.id === id),
  });
})();
