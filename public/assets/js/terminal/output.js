/* terminal/output — renders lines into the screen with the left→right typing effect.
   Text is set with textContent only. Typing is skipped when motion is reduced, the tab is hidden
   or state.skip is set (any key/tap while output is busy). */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const { h } = OS.dom;

  /**
   * @param {object} deps
   * @param {HTMLElement} deps.screen  scrolling container
   * @param {HTMLElement} deps.out     default target for printed lines
   * @param {object} deps.env
   * @param {{skip: boolean}} deps.state  shared with the engine
   */
  OS.term.createOutput = ({ screen, out, env, state }) => {
    const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    const stick = () => { screen.scrollTop = screen.scrollHeight; };

    function makeNode(seg) {
      let n;
      if (seg.href) {
        n = document.createElement("a"); n.href = seg.href;
        if (seg.dl) n.download = seg.dl;
        if (/^https?:/.test(seg.href)) { n.target = "_blank"; n.rel = "noopener noreferrer"; }
      }
      else if (seg.run) { n = document.createElement("button"); n.type = "button"; n.dataset.run = seg.run; }
      else n = document.createElement("span");
      if (seg.c) n.className = seg.c;
      return n;
    }

    /** Print lines, typing `speed` characters per frame (0 = instantly). */
    async function print(lines, speed, target = out) {
      for (const line of lines) {
        const div = document.createElement("div");
        div.className = "ln" + (line.cls ? " " + line.cls : "");
        target.appendChild(div);
        const parts = line.segs.map((seg) => { const n = makeNode(seg); div.appendChild(n); return [n, seg.t]; });
        if (env.reduceMotion || state.skip || !speed || document.hidden) {
          parts.forEach(([n, t]) => { n.textContent = t; });
          continue;
        }
        for (const [n, t] of parts) for (let i = 0; i < t.length;) {
          if (state.skip) { n.textContent = t; break; }
          i = Math.min(t.length, i + speed); n.textContent = t.slice(0, i); stick(); await frame();
        }
      }
      stick();
    }

    /** Echo a command after the prompt, as the shell does. */
    function echo(cmd) {
      out.append(h("div", { class: "ln" },
        h("span", { class: "u" }, "hacker@raihanrahman"), ":", h("span", { class: "p" }, "~"), "$ ", cmd));
    }

    return Object.freeze({ print, echo, stick });
  };
})();
