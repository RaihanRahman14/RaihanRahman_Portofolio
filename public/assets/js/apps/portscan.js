/* apps/portscan — Port Scanner: a fake scan whose "open ports" reveal the skill groups. */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const { h } = OS.dom;
  const { fmt } = OS.text;

  /** Delay before the first scan, and between two result rows (ms). */
  const START_MS = 60, ROW_MS = 160;

  OS.apps.portscan = ({ content, env }) => {
    const { C, U } = content;
    const S = U.scan;
    const fill = h("i");
    const tbody = h("tbody");
    const status = h("p", { class: "meta" }, S.starting);
    const skills = h("div", { class: "skills", hidden: true },
      h("p", { class: "lbl-sm" }, S.skills),
      C.skills.map((g) => h("div", null,
        h("div", { class: "p grp" }, g.group),
        h("div", { class: "row" }, g.items.map((x) => h("span", { class: "chip" }, x))))));
    const rescan = h("button", { type: "button", class: "btn", on: { click: () => run() } }, S.rescan);
    let timer;
    function run() {
      clearInterval(timer); tbody.replaceChildren(); skills.hidden = true; fill.style.width = "0%";
      status.textContent = S.scanning;
      let i = 0;
      const step = () => {
        const { port, service, note } = C.ports[i];
        tbody.append(h("tr", null,
          h("td", null, port), h("td", { class: "open" }, S.open),
          h("td", null, service), h("td", { class: "dim" }, note)));
        i++; fill.style.width = (i / C.ports.length * 100) + "%";
        if (i >= C.ports.length) {
          clearInterval(timer);
          status.textContent = fmt(S.done, { n: C.ports.length });
          skills.hidden = false;
        }
      };
      if (env.reduceMotion) { while (i < C.ports.length) step(); } else timer = setInterval(step, ROW_MS);
    }
    setTimeout(run, START_MS);
    return h("div", { class: "app pad scan" },
      h("div", { class: "row spread" }, h("h2", null, S.heading), rescan),
      status, h("div", { class: "bar", role: "presentation" }, fill),
      h("div", { class: "tbl" }, h("table", null,
        h("thead", null, h("tr", null,
          h("th", null, S.port), h("th", null, S.state), h("th", null, S.service), h("th", null, S.notes))),
        tbody)),
      skills);
  };
})();
