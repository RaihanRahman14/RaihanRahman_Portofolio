/* services/clock — the WIB (Asia/Jakarta) clock in the top bar. */
(() => {
  "use strict";
  const OS = (window.RaihanOS = window.RaihanOS || {});

  /** Show the time in `el` now and keep it updated. */
  OS.startClock = (el) => {
    const { timeZone, suffix, everyMs } = OS.config.clock;
    const tick = () => {
      try {
        const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone });
        el.textContent = time.format(new Date()) + suffix;
      }
      catch (e) { /* no Intl tz */ }
    };
    tick(); setInterval(tick, everyMs);
  };
})();
