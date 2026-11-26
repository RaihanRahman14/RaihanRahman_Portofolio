/* shell/boot — the POST / BIOS boot screen. Any key or tap skips it; reduced motion skips it. */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const { h } = OS.dom;
  const { fmt } = OS.text;

  /** Boot screen timing (ms): per POST line, per blank line, before fading out, the fade itself. */
  const DELAY = { line: 110, blank: 60, hold: 260, fade: 360 };

  /**
   * @param {object} deps
   * @param {HTMLElement} deps.screen  #boot
   * @param {HTMLElement} deps.log     #bootlog
   * @param {Array<{t: string, tag?: string}>} deps.lines  ui.boot
   * @param {number} deps.certCount  fills {n} in the boot lines
   * @param {object} deps.env
   * @returns {{run: () => Promise<void>, show: () => void, hide: () => void}}
   */
  OS.createBoot = ({ screen, log, lines, certCount, env }) => {
    const { reduceMotion } = env;
    let bootSkip = false, booting = false;
    const sleep = (ms) => new Promise((r) => setTimeout(r, bootSkip ? 0 : ms));

    async function run() {
      booting = true; bootSkip = reduceMotion; screen.classList.remove("out"); log.replaceChildren();
      for (const line of lines) {
        const t = fmt(line.t, { n: certCount });
        log.append(h("div", { class: line.tag === "warn" ? "w" : null },
          t, line.tag === "ok" ? h("span", { class: "ok" }, "[ OK ]") : null));
        await sleep(t ? DELAY.line : DELAY.blank);
      }
      await sleep(DELAY.hold);
      screen.classList.add("out"); booting = false;
      setTimeout(() => screen.setAttribute("hidden", ""), reduceMotion ? 0 : DELAY.fade);
    }

    const skipBoot = () => { if (booting) bootSkip = true; };
    addEventListener("keydown", skipBoot); screen.addEventListener("pointerdown", skipBoot);

    return Object.freeze({
      run,
      show: () => screen.removeAttribute("hidden"),
      hide: () => screen.setAttribute("hidden", ""),
    });
  };
})();
