/* apps/shared — the apps namespace and widgets used by more than one app.
   Every app is a builder `(ctx) => HTMLElement`; ctx = { content, env, openApp }. */
(() => {
  "use strict";
  const OS = (window.RaihanOS = window.RaihanOS || {});
  const { h } = OS.dom;

  OS.apps = OS.apps || {};

  /** Profile photo (responsive webp). */
  OS.apps.photo = (size, alt) => h("img", {
    src: OS.config.photo, srcset: OS.config.photoSet, sizes: size + "px",
    alt, width: size, height: size, decoding: "async" });
})();
