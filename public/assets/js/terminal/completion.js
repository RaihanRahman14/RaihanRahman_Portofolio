/* terminal/completion — Tab completion for command names and their arguments. */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const { own } = OS.text;
  const { s, ln } = OS.term.lines;

  /**
   * @param {object} deps
   * @param {HTMLInputElement} deps.input
   * @param {{COMMANDS: object, HIDDEN: Set<string>, ARGS: object}} deps.commands
   * @param {{print: Function, echo: Function, stick: Function}} deps.output
   * @returns {() => void} complete the current input in place
   */
  OS.term.createCompleter = ({ input, commands: { COMMANDS, HIDDEN, ARGS }, output: { print, echo, stick } }) =>
    function complete() {
      const v = input.value.replace(/^\s+/, ""), parts = v.split(/\s+/);
      const prefix = parts[parts.length - 1].toLowerCase();
      let pool, head = "";
      if (parts.length <= 1) pool = Object.keys(COMMANDS).filter((n) => !HIDDEN.has(n));
      else {   // completing an argument: candidates come from that command
        const cmd = parts[0].toLowerCase();
        pool = own(ARGS, cmd) ? ARGS[cmd] : [];
        head = parts.slice(0, -1).join(" ") + " ";
      }
      const hits = pool.filter((x) => x.startsWith(prefix));
      if (hits.length === 1) input.value = head + hits[0] + (parts.length <= 1 && own(ARGS, hits[0]) ? " " : "");
      else if (hits.length > 1) {
        // Extend to the longest common prefix; if that adds nothing, list the candidates.
        let common = hits[0]; hits.forEach((x) => { while (!x.startsWith(common)) common = common.slice(0, -1); });
        if (common.length > prefix.length) input.value = head + common;
        else { echo(input.value); print([ln(s(hits.join("  "), "dim"))], 0); }
      }
      stick();
    };
})();
