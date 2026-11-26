/* terminal/terminal — the terminal engine: input handling, history, command queue and the
   banner + welcome boot. Mounted by the window manager as the "terminal" app. */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const { own, fmt } = OS.text;
  const { s, k, ln, lc, gap } = OS.term.lines;

  /** Typing speed, in characters per animation frame. */
  const SPEED = { output: 9, banner: 18, welcome: 7 };

  /**
   * @param {object} deps
   * @param {HTMLTemplateElement} deps.template  <template id="tpl-term">
   * @param {HTMLElement} deps.live  aria-live region that receives each command's output as text
   * @param {object} deps.content
   * @param {object} deps.env
   * @param {object} deps.theme
   * @param {object} deps.apps
   * @param {(id: string) => void} deps.openApp
   * @param {(id: string) => void} deps.minWin
   * @returns {{el: HTMLElement, focus: () => void, start: () => void}}
   */
  OS.createTerminal = ({ template, live, content, env, theme, apps, openApp, minWin }) => {
    const { P, T } = content;
    const { finePointer } = env;
    const el = document.importNode(template.content, true).firstElementChild;
    const q = (sel) => el.querySelector(sel);
    const out = q("#out"), bootEl = q("#bootout"), screen = q("#screen"), input = q("#cmd"), form = q("#form");

    const state = { busy: false, skip: false };
    let current = Promise.resolve();
    const hist = []; let hIdx = 0;

    const output = OS.term.createOutput({ screen, out, env, state });
    const { print, echo, stick } = output;
    const commands = OS.term.createCommands({ content, env, theme, apps, history: hist, openApp, minWin });
    const { COMMANDS } = commands;
    const complete = OS.term.createCompleter({ input, commands, output });

    async function run(raw) {
      const line = raw.trim(); echo(line);
      if (!line) { stick(); return; }
      if (hist[hist.length - 1] !== line) hist.push(line);
      hIdx = hist.length;
      const [name, ...args] = line.split(/\s+/);
      const fn = own(COMMANDS, name.toLowerCase()) ? COMMANDS[name.toLowerCase()] : null;
      const res = fn ? fn(args) : [ln(s(fmt(T.notFound, { name }), "err"), T.notFoundA, k("help"), T.notFoundB)];
      if (res === "CLEAR") { out.replaceChildren(); return; }
      res.push(gap());
      state.busy = true; state.skip = false;
      await print(res, SPEED.output);
      state.busy = false; state.skip = false;
      live.textContent = res.map((l) => l.segs.map((x) => x.t).join("")).join("\n");
    }
    /** Run commands one after another; a new command skips the typing of the current one. */
    const enqueue = (cmd) => {
      if (state.busy) state.skip = true;
      current = current.then(() => run(cmd));
      return current;
    };

    /* ---------- input ---------- */
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = input.value; input.value = "";
      enqueue(v);
    });
    input.addEventListener("keydown", (e) => {
      const key = e.key.toLowerCase();
      if (e.key === "ArrowUp") {                       // previous command
        if (hIdx > 0) input.value = hist[--hIdx];
        e.preventDefault();
      } else if (e.key === "ArrowDown") {              // next command, then an empty line
        if (hIdx < hist.length - 1) input.value = hist[++hIdx];
        else { hIdx = hist.length; input.value = ""; }
        e.preventDefault();
      } else if (e.key === "Tab" || (e.ctrlKey && key === "i")) {
        e.preventDefault(); complete();
      } else if (e.ctrlKey && key === "l") {           // clear (the banner stays)
        e.preventDefault(); out.replaceChildren();
      } else if (e.ctrlKey && key === "c" && !getSelection().toString()) {   // not while copying
        e.preventDefault();
        if (state.busy) state.skip = true;
        else { echo(input.value + "^C"); input.value = ""; stick(); }
      }
    });

    // Any key or tap skips the typing effect (modifier keys alone do not).
    el.addEventListener("keydown", (e) => {
      if (state.busy && !["Shift", "Control", "Alt", "Meta"].includes(e.key)) state.skip = true;
    });
    screen.addEventListener("pointerdown", () => { if (state.busy) state.skip = true; });
    const tabBtn = el.querySelector('[data-act="tab"]');
    tabBtn.addEventListener("pointerdown", (e) => e.preventDefault()); // keep the phone keyboard open
    tabBtn.addEventListener("click", () => { complete(); if (finePointer) input.focus({ preventScroll: true }); });
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-run]");
      if (b) { enqueue(b.dataset.run); if (finePointer) input.focus({ preventScroll: true }); return; }
      // Clicking the screen focuses the prompt — unless it was a link or a text selection.
      if (finePointer && e.target.closest(".screen") && !e.target.closest("a") && getSelection().isCollapsed)
        input.focus({ preventScroll: true });
    });

    /* ---------- banner + welcome (kept by `clear`, which only empties #out) ---------- */
    async function boot() {
      state.busy = true;
      await print(OS.term.BANNER.map((b) => lc("banner", b)), SPEED.banner, bootEl);
      await print([gap(), ln(s(P.name, "b"), " · " + P.role), gap(),
        ln(s(T.welcome, "b"), T.welcomeA, k("help"), T.welcomeB),
        ln(s(T.guiA, "dim"), k("gui"), s(T.guiB, "dim")), gap()], SPEED.welcome, bootEl);
      state.busy = false; state.skip = false;
    }

    return Object.freeze({ el, focus: () => input.focus({ preventScroll: true }), start: () => { current = boot(); } });
  };
})();
