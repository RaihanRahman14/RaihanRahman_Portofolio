/* apps/registry — THE list of windows the OS can open. Everything else derives from it:
   desktop icon order, `start <app>` and its Tab completion. To add an app, add one line here
   (plus its builder file, its labels in ui.apps and, if it should appear in `ls`, a FILES entry
   in terminal/commands.js).
   The terminal has no builder: the window manager mounts the terminal engine's element instead. */
(() => {
  "use strict";
  const OS = window.RaihanOS;

  /** Window size used when the desktop is large enough (pixels). */
  const size = (w, h) => ({ w, h });

  /**
   * [id, sprite icon, default size, extra `start` aliases] — in desktop order.
   * The builder is OS.apps[id] (none for the terminal).
   */
  const APPS = [
    ["terminal",    "term",   size(880, 580)],
    ["about",       "file",   size(640, 560)],
    ["experience",  "log",    size(700, 560)],
    ["projects",    "folder", size(820, 560)],
    ["certs",       "shield", size(760, 540)],
    ["writing",     "pen",    size(640, 500)],
    ["connections", "users",  size(600, 460)],
    ["portscan",    "radar",  size(700, 600), ["scanner"]],
    ["contact",     "card",   size(560, 520)],
    ["cv",          "pdf",    size(880, 760)],
  ];

  /**
   * @param {object} ctx  { content, env, openApp } — passed to every app builder
   * @returns {Readonly<Object<string, {label, title, ico, w, h, aliases, build?}>>} keyed by id, in desktop order
   */
  OS.createAppRegistry = (ctx) => {
    const labels = ctx.content.U.apps;
    const entries = APPS.map(([id, ico, { w, h }, aliases = []]) => {
      const builder = id === "terminal" ? undefined : OS.apps[id];
      return [id, Object.freeze({ ...labels[id], ico, w, h, aliases, build: builder && (() => builder(ctx)) })];
    });
    return Object.freeze(Object.fromEntries(entries));
  };

  /** Ids of the apps `start` can open (every app except the terminal itself), in desktop order. */
  OS.startableApps = (apps) => Object.keys(apps).filter((id) => id !== "terminal");
})();
