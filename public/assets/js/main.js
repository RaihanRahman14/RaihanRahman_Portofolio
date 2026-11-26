/* main — composition root of RaihanOS. Creates every module, wires their dependencies together
   and starts the OS: boot screen (once per session) → desktop with the terminal maximised.

   Dependency rule: lib ← core ← services / apps / terminal / shell ← main. Modules never reach
   for each other directly; anything they need from another module is passed in here (late-bound
   arrows for the cycles: windows ↔ wallpaper, windows ↔ terminal, theme → wallpaper).

   All visible text comes from window.RAIHAN_CONTENT (generated from content/*.json). */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const C = window.RAIHAN_CONTENT;
  if (!OS || !C) return;
  const { $ } = OS.dom;

  const content = OS.createContent(C);
  const env = OS.createEnv();
  const desk = $("desk");

  // The semantic text version stays readable for screen readers, but keyboard focus belongs to the OS.
  document.querySelectorAll("#text a").forEach((a) => { a.tabIndex = -1; });

  let wm, desktop, wall, terminal;   // assigned below; used only after start-up
  const openApp = (id) => wm.open(id);

  const theme = OS.createTheme({ themes: C.themes, onChange: () => wall.readColors() });
  const apps = OS.createAppRegistry({ content, env, openApp });

  wm = OS.createWindowManager({
    desk, taskbar: $("taskbar"), apps, env, labels: content.U.win,
    getTerminal: () => terminal,
    onChange: () => wall.update(),
    onClose: (id) => desktop.focusIcon(id),
  });
  desktop = OS.createDesktop({ nav: $("icons"), apps, env, openApp });
  OS.startClock($("clock"));
  OS.createMenu({ brand: $("brand"), desk, content, theme, openApp, restart: () => restart() });
  theme.restore();
  wall = OS.createWallpaper({ canvas: $("wall"), desk, env, isCovered: () => wm.coversDesktop() });
  terminal = OS.createTerminal({
    template: $("tpl-term"), live: $("live"), content, env, theme, apps,
    openApp, minWin: (id) => wm.minimize(id),
  });
  const boot = OS.createBoot({
    screen: $("boot"), log: $("bootlog"), lines: content.U.boot, certCount: C.certs.length, env });

  function launchTerminal() {
    const w = wm.open("terminal"); w.el.classList.add("max"); wall.update();
  }
  async function restart() {
    wm.closeAll();
    boot.show();
    await boot.run();
    launchTerminal();
  }

  /* ---------- go ---------- */
  wall.readColors(); wall.size();
  let seen = false;
  try {   // the boot screen plays once per browser session
    seen = sessionStorage.getItem(OS.config.storage.booted) === "1";
    sessionStorage.setItem(OS.config.storage.booted, "1");
  } catch (e) { /* storage unavailable: always boot */ }
  (seen ? Promise.resolve(boot.hide()) : boot.run()).then(() => { launchTerminal(); terminal.start(); });
})();
