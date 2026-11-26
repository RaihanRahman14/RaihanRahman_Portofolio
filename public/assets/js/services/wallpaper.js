/* services/wallpaper — a slow network of nodes on the desktop canvas.
   ~30 fps cap; paused when the tab is hidden, the desktop is covered, or motion is reduced. */
(() => {
  "use strict";
  const OS = (window.RaihanOS = window.RaihanOS || {});

  /**
   * @param {object} deps
   * @param {HTMLCanvasElement} deps.canvas
   * @param {HTMLElement} deps.desk  element whose size the canvas follows
   * @param {object} deps.env
   * @param {() => boolean} deps.isCovered  true while a window hides the whole desktop
   */
  /** Node count: one per AREA_PER_NODE px², between MIN and MAX. */
  const NODES = { areaPerNode: 26000, min: 18, max: 48 };
  /** Max node speed (px per frame), share of highlighted nodes, distance under which nodes link (px). */
  const SPEED = .18, HOT_SHARE = .08, LINK_DISTANCE = 150;
  /** Minimum time between two frames (ms): ~30 fps is plenty for a drifting wallpaper. */
  const FRAME_MS = 33;
  /** Wait after the last resize event before re-scattering the nodes (ms). */
  const RESIZE_DEBOUNCE_MS = 150;

  OS.createWallpaper = ({ canvas, desk, env, isCovered }) => {
    const cv = canvas, ctx = cv.getContext("2d");
    let nodes = [], W = 0, H = 0, dpr = 1, wallColors = {}, running = false, last = 0;

    /** Take the line/node colours from the current theme's custom properties. */
    function readColors() {
      const cs = getComputedStyle(document.body);
      wallColors = {
        line: cs.getPropertyValue("--border").trim(),
        node: cs.getPropertyValue("--path").trim(),
        hot: cs.getPropertyValue("--user").trim() };
      draw();
    }

    /** Match the canvas to the desktop and scatter a new set of nodes. */
    function size() {
      dpr = Math.min(2, devicePixelRatio || 1); W = desk.clientWidth; H = desk.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(NODES.max, Math.max(NODES.min, (W * H) / NODES.areaPerNode)));
      nodes = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - .5) * SPEED, vy: (Math.random() - .5) * SPEED,
        hot: Math.random() < HOT_SHARE }));
      draw();
    }

    function draw() {
      if (!W) return;
      ctx.clearRect(0, 0, W, H);
      const R = LINK_DISTANCE;
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < R) {
          ctx.globalAlpha = (1 - d / R) * .55; ctx.strokeStyle = wallColors.line;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      for (const p of nodes) {
        ctx.globalAlpha = p.hot ? .9 : .5; ctx.fillStyle = p.hot ? wallColors.hot : wallColors.node;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.hot ? 2.6 : 1.6, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function loop(t) {
      if (!running) return;
      if (t - last > FRAME_MS) {
        last = t;
        for (const p of nodes) {   // drift, bouncing off the edges
          p.x += p.vx; p.y += p.vy;
          if (p.x < 0 || p.x > W) p.vx *= -1;
          if (p.y < 0 || p.y > H) p.vy *= -1;
        }
        draw();
      }
      requestAnimationFrame(loop);
    }

    /** Start or stop the animation to match visibility, coverage and motion preference. */
    function update() {
      const should = !env.reduceMotion && !document.hidden && !isCovered();
      if (should && !running) { running = true; requestAnimationFrame(loop); }
      else if (!should) running = false;
    }

    document.addEventListener("visibilitychange", update);
    let rt;
    addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { size(); update(); }, RESIZE_DEBOUNCE_MS); });

    return Object.freeze({ readColors, size, update });
  };
})();
