/* shell/window-manager — windows on the desktop: open, focus/z-order, minimise, maximise,
   close, taskbar buttons and pointer dragging (CSSOM left/top only — no style attributes). */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const { h, icon } = OS.dom;

  /** Gap kept between a new window and the desktop edge, and the room a window leaves free (px). */
  const EDGE = 8, FIT = 32;
  /** Each new window opens offset from the previous one; the pattern repeats after `steps`. */
  const CASCADE = { x: 140, y: 24, dx: 30, dy: 26, steps: 6 };
  /** While dragging, keep this much of a window on screen: width, and the title bar's height (px). */
  const KEEP_VISIBLE = { x: 80, y: 38 };

  /**
   * @param {object} deps
   * @param {HTMLElement} deps.desk
   * @param {HTMLElement} deps.taskbar
   * @param {object} deps.apps  app registry
   * @param {object} deps.env
   * @param {object} deps.labels  ui.win labels
   * @param {() => {el: HTMLElement, focus: Function}} deps.getTerminal
   * @param {() => void} deps.onChange  after any change that can cover/uncover the desktop
   * @param {(id: string) => void} deps.onClose  after a window is closed
   */
  OS.createWindowManager = ({ desk, taskbar, apps, env, labels, getTerminal, onChange, onClose }) => {
    const { finePointer, phone, tablet } = env;
    const wins = new Map();
    let z = 10, cascade = 0;

    function openApp(id) {
      const a = apps[id]; if (!a) return null;
      let w = wins.get(id);
      if (!w) w = createWin(id, a);
      w.el.classList.remove("min");
      w.task.classList.remove("min");
      focusWin(id);
      onChange();
      return w;
    }

    function createWin(id, a) {
      const body = h("div", { class: "wbody" });
      const el = h("section", { class: "win", role: "dialog", "aria-label": a.label, tabindex: "-1" },
        h("div", { class: "wbar" },
          h("span", { class: "wi" }, icon(a.ico)), h("span", { class: "wt" }, a.title),
          h("div", { class: "wbtns" },
            h("button", { type: "button", class: "back", "aria-label": labels.backLabel,
              on: { click: () => closeWin(id) } }, icon("back"), labels.back),
            h("button", { type: "button", class: "min", "aria-label": labels.min,
              on: { click: () => minWin(id) } }, icon("min")),
            h("button", { type: "button", class: "max", "aria-label": labels.max,
              on: { click: () => toggleMax(id) } }, icon("max")),
            h("button", { type: "button", class: "close", "aria-label": labels.close,
              on: { click: () => closeWin(id) } }, icon("x")))),
        body);
      body.append(id === "terminal" ? getTerminal().el : a.build());
      // Cascade new windows from the top-left, always fully inside the desktop.
      const dw = desk.clientWidth, dh = desk.clientHeight;
      const w = Math.min(a.w, dw - FIT), hgt = Math.min(a.h, dh - FIT);
      const x = Math.max(EDGE, Math.min(dw - w - EDGE, CASCADE.x + cascade * CASCADE.dx)),
        y = Math.max(EDGE, Math.min(dh - hgt - EDGE, CASCADE.y + cascade * CASCADE.dy));
      cascade = (cascade + 1) % CASCADE.steps;
      Object.assign(el.style, { left: x + "px", top: y + "px", width: w + "px", height: hgt + "px" });
      if (tablet.matches) el.classList.add("max");
      desk.append(el);
      const task = h("button", { type: "button", class: "task", on: { click: () => taskClick(id) } },
        icon(a.ico), a.label);
      taskbar.append(task);
      el.addEventListener("pointerdown", () => focusWin(id), true);
      el.addEventListener("keydown", (e) => { if (e.key === "Escape" && id !== "terminal") closeWin(id); });
      const bar = el.querySelector(".wbar");
      bar.addEventListener("dblclick", (e) => { if (!e.target.closest("button")) toggleMax(id); });
      makeDraggable(el, bar);
      const rec = { el, task };
      wins.set(id, rec);
      return rec;
    }

    function focusWin(id) {
      wins.forEach((w, k) => {
        w.el.classList.toggle("focused", k === id);
        w.task.classList.toggle("active", k === id && !w.el.classList.contains("min"));
      });
      const w = wins.get(id); if (!w) return;
      w.el.style.zIndex = ++z;
      if (id === "terminal") { if (finePointer) getTerminal().focus(); }
      else if (!w.el.contains(document.activeElement)) w.el.focus({ preventScroll: true });
    }
    function minWin(id) {
      const w = wins.get(id); if (!w) return;
      w.el.classList.add("min"); w.task.classList.add("min"); w.task.classList.remove("active");
      onChange();
    }
    function toggleMax(id) { const w = wins.get(id); if (w) { w.el.classList.toggle("max"); onChange(); } }
    function closeWin(id) {
      const w = wins.get(id); if (!w) return;
      w.el.remove(); w.task.remove(); wins.delete(id); onChange();
      onClose(id);
    }
    function taskClick(id) {
      const w = wins.get(id);
      if (w.el.classList.contains("min")) {
        w.el.classList.remove("min"); w.task.classList.remove("min"); focusWin(id);
      }
      else if (w.el.classList.contains("focused")) minWin(id);
      else focusWin(id);
      onChange();
    }
    function closeAll() { wins.forEach((_, id) => closeWin(id)); }

    /** True while a visible window hides the whole desktop (maximised, or any window on a phone). */
    function coversDesktop() {
      let covered = false;
      wins.forEach((w) => {
        if (!w.el.classList.contains("min") && (w.el.classList.contains("max") || phone.matches)) covered = true;
      });
      return covered;
    }

    function makeDraggable(el, handle) {
      let sx, sy, ox, oy, dragging = false;
      handle.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || e.target.closest("button") || el.classList.contains("max") || phone.matches) return;
        dragging = true; el.classList.add("dragging");
        sx = e.clientX; sy = e.clientY; ox = el.offsetLeft; oy = el.offsetTop;
        handle.setPointerCapture(e.pointerId);
      });
      handle.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        // Keep at least 80px of the window and its title bar reachable.
        const maxX = desk.clientWidth - KEEP_VISIBLE.x, maxY = desk.clientHeight - KEEP_VISIBLE.y;
        el.style.left = Math.max(KEEP_VISIBLE.x - el.offsetWidth, Math.min(maxX, ox + e.clientX - sx)) + "px";
        el.style.top = Math.max(0, Math.min(maxY, oy + e.clientY - sy)) + "px";
      });
      const end = () => { dragging = false; el.classList.remove("dragging"); };
      handle.addEventListener("pointerup", end); handle.addEventListener("pointercancel", end);
    }

    return Object.freeze({
      open: openApp, close: closeWin, minimize: minWin, toggleMax, focus: focusWin, closeAll, coversDesktop
    });
  };
})();
