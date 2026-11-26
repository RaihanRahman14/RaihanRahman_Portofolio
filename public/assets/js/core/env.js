/* core/env — what the visitor's device and preferences allow. */
(() => {
  "use strict";
  const OS = (window.RaihanOS = window.RaihanOS || {});

  /**
   * Read the environment once at start-up.
   * reduceMotion / finePointer are fixed booleans; phone / tablet are live MediaQueryLists.
   */
  OS.createEnv = () => Object.freeze({
    reduceMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
    finePointer: matchMedia("(pointer: fine)").matches,
    phone: matchMedia("(max-width: 640px)"),
    tablet: matchMedia("(min-width: 641px) and (max-width: 1024px)"),
  });
})();
