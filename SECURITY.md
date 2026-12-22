# Security Policy

This bot runs code written by strangers. The sandbox is the whole security model, so reports about it are welcome and taken seriously. [ARCHITECTURE.md](ARCHITECTURE.md) explains how it is built.

## Reporting a vulnerability

Please report privately, not in a public issue or pull request.

- Email: azer.piano14@gmail.com
- Or, on GitHub, use **Security > Report a vulnerability** on the repository page, if that button is there.

Include the code that triggers the problem (a message you can paste into a chat with the bot is ideal), what you expected, what happened, and the commit you tested. A report with a working proof of concept is much easier to act on than one without.

This is a one-person project, so replies are best effort. You will get an acknowledgement, a fix or a clear answer, and credit in the fix if you want it. Please give me time to ship a fix before you publish details.

Only the latest commit on `master` is supported.

## Please test locally

Run your own instance (see the README) and attack that. Do not run exploits, floods or long-running loops against the public [@jsitbot](https://t.me/jsitbot).

## What stands between a program and the bot

Four things, each of which holds without the ones before it:

1. The WebAssembly engine. The guest has no host functions beyond the ones listed in [ARCHITECTURE.md](ARCHITECTURE.md).
2. The worker process, which serves one user, has an empty environment, and before it gets any code gives up every system call that opens a path, makes a connection or a process, or touches another process (`src/services/sandbox/container/confine.ts`).
3. The container: gVisor instead of the host's kernel, no network, a uid of its own, a read-only root, no capabilities, and limits on memory, processors and processes.
4. The bot's distrust of the answers: it reads plain files only, up to a fixed size, and takes from them exactly the fields a run has, within their limits.

The bot has no access to Docker or to anything else with which it could start or change a container. When the sandbox is missing, or the checks of the sandbox or of the bot find that it is not shut in, code is not run. The checks that the sandbox makes of itself are there to catch a container that was started wrong; they are no evidence about a sandbox that somebody has taken over.

## Abuse suite

`test/abuse` runs hostile input through the engine, in the process that development uses, and the bot's handlers on every `bun test`, which CI runs on every pull request and on every push to master. Each case is a snippet and the outcome it must end with: a result, the time limit, the memory limit, or a named error. After every case the same pool must answer a benign run correctly within two seconds, and the output must stay within its bounds. The suite covers:

- CPU: loops, unbounded recursion, catastrophic regular expressions, huge joins and repeats, BigInt towers, comparators that loop or throw, deep stringify, generators, proxies and getters that call themselves, and loops inside printing.
- Memory: doubling arrays, strings and typed arrays, huge maps and buffers, closures that keep data alive, and WebAssembly, which the guest does not have.
- Output: a million lines, a 10 MB string, escape sequences, markup, lone surrogates, NUL bytes, errors whose parts throw, and the MarkdownV2 of every message the bot sends for them.
- Escapes: the constructor and Function routes to the global object, eval, dynamic import and require, `Atomics.wait`, `Error.prepareStackTrace`, and changes to built-ins that must not reach the next run.
- Protocol: code at and one character over the length limit, whitespace and comment-only messages, bursts of edits, fifty users at once, a flood from one user, inline queries with hostile text, and commands in odd places.

`test/confinement.test.ts` makes the system calls a worker has given up, from native code, next to a file and a process that hold a fake token. `test/containerSandbox.test.ts` covers the container's supervisor and the bot's side of it: users kept apart, answers that make no sense, a sandbox that is missing, refuses, dies or does not answer. `test/gvisor` checks the container itself and needs gVisor, so it is skipped in CI, which says so; [README.md](README.md) has the command.

It does not cover: input that is generated rather than written down (there is no fuzzing), the real Telegram API (the suite uses fakes), the behaviour of Bun, QuickJS or the Emscripten build beyond the cases listed, memory exhaustion of the machine beyond the 64 MB cap, timing side channels, or load beyond fifty users. The cases that end at the time limit run with the production one; the others get a longer clock, so that they come out the same on a machine that is busy with other work. No one outside this project has reviewed the suite or the cases.

## In scope

- **Guest escape.** Code in a message or inline query that reaches anything outside the QuickJS context: the worker process, its modules, files, environment, network, or the bot's token or configuration. An escape is worth reporting even when the container still holds it. This includes the step that strips TypeScript types before the code runs.
- **Host API exposure.** A way for guest code to get hold of a host object or function, through `console`, the output formatter, the timers, the parts of the environment that are loaded on first use (`src/services/sandbox/extras/`: `URL`, `crypto` and the like) or the error and result paths.
- **Crossing the boundary with data.** Output that is not bounded as documented (more than 50 console lines of 2000 characters, or a result over 4000 characters), or that breaks out of the code block the bot puts it in and injects Telegram formatting.
- **A wall that does not hold.** A way out of a confined worker into the supervisor, the worker of another user or the container; a way out of the container; a file in the shared directories that makes the bot do or show something it should not; or a configuration in which the bot runs code without the container although it was not told to.
- **Denial of service that survives the watchdog.** A run that keeps a worker busy past its timeout plus the 150 ms grace period, that stops the replacement from starting, that crashes the bot process, or that leaves memory or processes behind after it was killed.
- **Memory cap bypass.** Guest memory use beyond the 64 MB limit, or a run that exhausts the memory of the machine.
- **State carried between runs.** Anything one run can leave behind that a later run, by the same user or another, can see or be affected by.
- **Rate limit bypass** by a single account.

## Out of scope

- `crypto.getRandomValues` and `crypto.randomUUID` not being secure. They come from a small generator inside the sandbox on purpose and say so in the README.
- Using the whole budget. A run that takes 700 ms, allocates 64 MB, prints 50 lines or ends with a timeout or memory error is the sandbox working.
- Guest code changing its own world: replacing built-ins, polluting prototypes, making its own output look odd or unreadable. Each run has a fresh instance, so it affects nobody else. Reading the guest runtime source (`guest.js`) is not a leak either, since the repository is public.
- Flooding from many accounts, or anything else that is a matter of request volume. Per-user limits are the protection here, and Telegram applies its own.
- Bugs in Telegram, Bun, gVisor, QuickJS or `quickjs-emscripten` themselves. Report them upstream. If one of them can be exploited through this bot, that part is in scope and I would like to know.
- A bot started with `UNSAFE_LOCAL_SANDBOX=1`. That is for development: code runs in a child process of the bot, without the container, and the log says so at every start.
- Problems that need a leaked bot token, or access to the machine the bot runs on.
- Reports from a scanner with no working proof of concept, and missing hardening that has no demonstrated effect.
