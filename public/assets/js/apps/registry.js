/* apps/registry — every window the OS can open: labels (from content), icon, default size, builder.
   The terminal has no builder: the window manager mounts the terminal engine's element instead. */
(() => {
  "use strict";
  const OS = window.RaihanOS;

  /** @param {object} ctx  { content, env, openApp } — passed to every app builder */
  OS.createAppRegistry = (ctx) => {
    const U = ctx.content.U;
    const app = (id, ico, w, hgt, builder) =>
      ({ ...U.apps[id], ico, w, h: hgt, build: builder && (() => builder(ctx)) });
    const A = OS.apps;
    return Object.freeze({
      terminal:   app("terminal", "term", 880, 580),
      about:      app("about", "file", 640, 560, A.about),
      experience: app("experience", "log", 700, 560, A.experience),
      projects:   app("projects", "folder", 820, 560, A.projects),
      certs:      app("certs", "shield", 760, 540, A.certs),
      writing:    app("writing", "pen", 640, 500, A.writing),
      portscan:   app("portscan", "radar", 700, 600, A.portscan),
      contact:    app("contact", "card", 560, 520, A.contact),
      cv:         app("cv", "pdf", 880, 760, A.cv),
    });
  };
})();
