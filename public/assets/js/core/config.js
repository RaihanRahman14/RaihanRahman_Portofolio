/* core/config — fixed values used across the OS (paths, storage keys, defaults). */
(() => {
  "use strict";
  const OS = (window.RaihanOS = window.RaihanOS || {});

  OS.config = Object.freeze({
    photo: "/assets/img/raihan-320.webp",
    photoSet: "/assets/img/raihan-320.webp 320w, /assets/img/raihan-640.webp 640w",
    cvUrl: "/cv.pdf",
    cvDownloadName: "Raihan-Rahman-CV.pdf",
    defaultTheme: "nightshift",
    storage: Object.freeze({ theme: "term-theme", booted: "raihanos-booted" }),
    clock: Object.freeze({ timeZone: "Asia/Jakarta", suffix: " WIB", everyMs: 20000 }),
  });
})();
