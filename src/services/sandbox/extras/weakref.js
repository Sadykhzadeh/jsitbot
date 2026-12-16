(function (register, seed, host, builtins) {
  "use strict";

  // Node keeps the target of a WeakRef for the rest of the job it was made in. The
  // engine counts references and frees an object nothing else holds at once, so a
  // program that made a WeakRef to a fresh object got undefined back. The targets
  // are held here until the run ends, which is as long as a job lasts for a program.
  const held = new builtins.SafeSet();
  const WeakRef = new host.Proxy(host.WeakRef, {
    // No prototype, so that a get or construct the program put on Object.prototype is not taken for a trap.
    __proto__: null,
    construct(target, args, newTarget) {
      const ref = builtins.reflectConstruct(target, args, newTarget);
      held.add(args[0]);
      return ref;
    },
  });

  return { WeakRef };
})
