# Architecture

`@jsitbot` is a small Telegram bot with one core responsibility: receive JavaScript, run it inside an isolated sandbox, and send the output back in a Telegram-friendly format.

## Overview

```mermaid
flowchart LR
    A["Telegram update"] --> B["Bot layer"]
    B --> C["Guards"]
    C --> D["Sandbox container (QuickJS)"]
    D --> E["Formatter"]
    E --> F["Telegram response"]
```

## Main Parts

- Bot layer: receives Telegram updates and routes them to the right handler
- Guard layer: applies basic validation and rate limiting
- Sandbox layer: runs untrusted JavaScript in isolation, in a separate container
- Formatting layer: converts output into Telegram-safe text

## Private Message Flow

```mermaid
flowchart TD
    A["Private message"] --> B["Private handler"]
    B --> C{"Command?"}
    C -- "Yes" --> D["Left to the command handlers"]
    C -- "No" --> G{"Valid request?"}
    G -- "No" --> H["Reject"]
    G -- "Yes" --> E["Execute in sandbox"]
    E --> F["Format result"]
    F --> I["Reply, and remember which reply answers which message"]
```

Notes:

- updates are handled several at a time (`src/bot/concurrency.ts`): grammY would otherwise wait for each reply to reach Telegram before it looked at the next update, and the sandbox, which takes a few milliseconds per run, sat idle for most of that. Up to 8 updates are in progress at once. Updates from one user still run one after the other, in order, so an edit is handled after the run it edits; a user who already has 3 in progress or waiting has the rest dropped, since that is a flood, except an edit of a message that already has an edit waiting, which replaces it: of several quick edits of one message only the newest is run, so the answer is the last text. The inline queries of one user, which come with every keystroke, are treated the same way: only the last of the ones that wait is run and answered. One chat takes at most 4 of the 8 places and the rest of its updates wait in line without holding up polling, because an answer to a group that Telegram asked to slow down keeps its place for the whole wait
- normal private text is treated as code; only `/word`, `/word@bot` followed by a space or the end of the message is a command, so a snippet that starts with a regular expression or a comment still runs
- bot-generated inline results received in private chat are handled separately
- output that does not fit in one message (the three sections share about 4000 characters) is cut in the message and sent whole as `output.txt` right after it; an edit removes the old file and sends a new one if the new answer is also cut, and a failure to send the file is only logged
- an edited message is run again and the earlier answer is edited in place; the table that maps messages to answers is in memory and bounded, so after a restart an edit is answered as a new message
- calls to Telegram pass through one layer (`src/runtime/telegramApi.ts`). It sends at most 25 messages, edits and reactions a second, which is under what Telegram allows, so a burst is answered more slowly instead of having most of its answers refused. When Telegram answers 429 with a time to wait, sends to that chat wait that long and the refused call is made again (up to 3 tries, for waits of up to 5 s); other chats are not held back, since the limit that answers with 429 is mostly the per-chat one. A long poll that has not been answered 10 s after its own 30 s timeout is abandoned and started again, so a connection that died without closing costs the bot 40 s, not grammY's default 500 s. Any other call that Telegram has not answered in 30 s is given up, and an upload of the output file (`sendDocument`) in 60 s, so a stalled reply holds its place for that long rather than 500 s. Server errors and lost connections are retried only for calls that are safe to repeat, such as editing a message or answering an inline query; a message is never sent a second time on the chance that the first try went through. When the connection was refused or the name of the host did not resolve, nothing went through, and then a message is tried again as well. The check of BOT_TOKEN at start is a call of this kind and is repeated the same way, so a Telegram that accepts the connection and never answers stops the start after three tries of 30 s each, about 90 s

## Group Flow

A group has many people in it and most of what they write is not code for the bot, so it only reacts to a message that is addressed to it: `/run code`, `@bot code`, either of them as the caption of a code file, in which case the code is the file, or either of them as a reply, in which case the code is the code file the message that is replied to holds, or else its first code block, or its whole text (`src/bot/handlers/runCommand.ts`). Code written in the message or caption itself wins over a file sent with it, as it wins over a replied-to message. The same handler answers in private chats, where `/run` is otherwise ignored like any other command.

- the limits are the ones of private messages and the counters are shared (`src/bot/runner.ts`), so a user gets no more by mixing the two
- a user who is over the request limit or the sandbox time budget gets no answer in a group, since an answer there is one more message for everybody; a message over the length limit does get one
- an edit of the `/run` message is not run again
- in a private chat, a `/run` whose output does not fit gets the whole output as `output.txt` after the answer, as an ordinary message does; in a group it does not, since the file would be one more message for everybody

## Inline Query Flow

```mermaid
flowchart TD
    A["Inline query"] --> B["Inline handler"]
    B --> C{"Short / invalid?"}
    C -- "Yes" --> D["Return help or rejection"]
    C -- "No" --> E["Execute in sandbox"]
    E --> F["Build inline preview"]
    F --> G["Return inline result"]
```

Notes:

- inline mode uses the same sandbox as private messages
- preview is short, final inserted message contains the formatted output
- results are not cached: code can read the clock or call `Math.random()`, and a trivial run costs well under a millisecond of sandbox time (median 0.28 ms for `1 + 1`, timed in process around the run on Windows)

## Sandbox Flow

```mermaid
flowchart TD
    A["User code"] --> R["Request file"]
    R --> S["Supervisor in the sandbox container"]
    S --> B["Confined worker process of this user"]
    B --> C["Fresh WebAssembly instance, capped heap"]
    C --> D["Guest runtime: console, formatter"]
    D --> E["Read the code: expression, script, function body, or TypeScript with types removed"]
    E --> F["Execute with interrupt handler"]
    F --> G["Bounded result string"]
    G --> H["Answer file, checked by the bot"]
```

### The container

The bot and the sandbox are two containers of one image and one checkout (`src/services/sandbox/container/`). The sandbox runs under gVisor and has no network, so the two share two small directories: `requests`, which only the bot can write, and `responses`, which only the sandbox can write.

- The bot (`client.ts`) puts a request in place whole, by renaming it, and looks every 1 to 4 ms for a file of the same name in `responses`. The name is 128 random bits. It takes its request away when it has the answer or has given up, which also tells the sandbox to stop the run and drop the answer. The sandbox looks for requests every 20 ms, or every 3 ms for three seconds after something happened, because gVisor does not report changes that another container makes. A unix socket would need no looking, but gVisor lets a container share one only with a flag for every container of the server. An idle sandbox uses 3 to 4% of one processor.
- `status.json` is renewed every second and says which start of the sandbox this is and whether it refuses. The bot reads it before every run and during one: a status that is missing or over 5 s old means there is no sandbox, and another start than before means that the runs in progress are lost. A sandbox that has just gone away is waited for up to 8 s, so a run asked for during a restart is still done; after that the answer is that the code was not run.
- `isolation.ts` has the sandbox refuse when it is not under gVisor, is root, has capabilities, a network interface or something named like a secret in its environment. The bot refuses on its own account when the sandbox has the same kernel, or its files the same owner, as itself.
- The supervisor (`supervisor.ts`) keeps three workers. A worker belongs to the user whose code it ran first and is never given to another. It is kept 15 s for that user's next run, since an engine that has been used is faster, and 60 s at most, and then killed. One worker that nobody has used is kept ready. The bot does not send the sandbox any Telegram id, only a tag made with a random key.
- A worker (`worker.ts`) reads what it needs, warms up, and installs a system call filter (`confine.ts`) before it says that it is ready. What is left is memory, threads, clocks and its two pipes, so killing it leaves nothing behind, and the workers and the supervisor are out of its reach although they have one uid. Starting one takes about half a second, and none is started next to somebody's run unless another user waits.
- The supervisor passes on what a worker says without looking into it, up to 512 KB. The bot checks it (`protocol.ts`).

With `UNSAFE_LOCAL_SANDBOX=1` (`processSandbox.ts`, `sandboxChild.ts`) the bot starts one child process itself and talks to it over IPC. That is for development, for the benchmark and for the tests of the engine.

### The engine

In the text below, the child is a worker of the container, or the bot's child process in development.

- The child process holds the QuickJS engine and one spare runtime: a WebAssembly instance with a QuickJS runtime and context in it that already carry the guest runtime, built while the process is idle. Every run takes the spare, evaluates the user's code in it and drops it afterwards without tearing it down; the next spare is built once the reply is on its way. Nothing runs in a spare before the run that takes it. At start, the warm-up runs its four programs on one shared instance and builds one spare at the end, so a start builds two instances instead of five: 437 ms of CPU before and 265 ms after (medians of 20 starts, measured with `process.cpuUsage` around the warm-up on Windows). It is started without Bun's automatic `.env` loading.
- A dropped instance is freed when the garbage collector gets to it, and the collector counts every instance as 16 MB however much of it was used. After a run that filled more than a few megabytes, or one around which the size of the process could not be read, the child collects at once, so a series of heavy runs does not pile up hundreds of megabytes of dead instances.
- The instance's memory has a hard maximum. QuickJS's own memory limit counts allocations rather than bytes in the Emscripten build, so it is not what stops a memory bomb.
- The guest runtime (`guest.js`) is evaluated when the spare is built, before any user code, with its comments and indentation removed first since QuickJS would only parse and discard them (a third less to parse). Parsing it is most of the cost of building a spare. Compile-only timings on Windows (medians of 8 blocks of 100 contexts) were 4.53 ms before and 4.22 ms after the console.table and error-wording parts moved out, and 6.72 ms before and 5.48 ms after in a second run on a loaded machine. It captures the built-ins it relies on, installs `console`, and turns results, errors and log lines into short strings, so nothing the guest controls is walked by the host.
- Larger parts of the environment (`structuredClone`, the text encoders and base64, `URL`, `crypto`, `Intl`, the events and abort classes, the drawing code of `console.table` and the Node wording of engine error messages, and anything else that is not needed by every program) live in `src/services/sandbox/extras/` and are not evaluated with the guest runtime. The global is an accessor; the first time the program reads it, the runtime asks the host for that part's source by name and evaluates it, so a program that never uses it never pays for parsing it. The host answers with a string from this repository and nothing else, and the names are fixed in the guest runtime. `String.prototype.localeCompare` and the `toLocaleString` of numbers, big integers and dates are such parts too, reached through a method that evaluates them on the first call. The only other thing the host gives the guest is 128 random bits per run, which `crypto` uses to start its generator; it is a plain generator in the guest, not a call to the host, so it is not suitable for secrets.
- Text crosses the boundary as a C string, so the guest runtime makes it safe first: a NUL or another control character (except tab and line breaks) is written as `\xNN`, and a lone surrogate becomes U+FFFD. Without that, `"a\0b"` came back as `a`.
- The code is tried as one expression, then as a script (the last statement's value is the result), then as a function body (`return`, top-level `await`), whose last statement is returned when it is an expression, as a script's is (`executionWrapper.ts` finds where it starts with the transpiler's REPL mode, and leaves the code where it is so line numbers hold). Code that parses as a script and awaits outside a function is read as a function body all the same: `x = await (y)` is also a script that calls something named `await`. If none parses, the types are stripped with Bun's transpiler and the same readings are tried again. The transpilers run outside the guest, so their macros are switched off: a macro import would otherwise execute there while the types are being removed.
- `setTimeout`, `setInterval` and their `clear` functions live in the guest runtime, as do `queueMicrotask` and `performance.now()`, which adds the virtual time to the real time that has passed. The engine reads the time from `Date.now` of the process, so while the timers run the host adds the time they skipped to that function, and `Date` moves with the clock at no cost to a program that never sleeps. Once the promise queue is empty the host asks the guest to fire the earliest timer, repeating until none is left, so a sleep costs no real time and a run never holds the sandbox while it waits. A timer that keeps rescheduling itself, and an interval that is never cleared, run into the time limit like any other loop. What the callback of `queueMicrotask` or of a `FinalizationRegistry` throws is not the run's result: the guest runtime logs it as a browser does and the run goes on.
- The child says when the guest's clock starts, and the supervisor (the bot, in development) waits for the timeout plus 150 ms from then (400 ms from the moment the run was sent if the child never says). If the child is still busy after that, it is killed and replaced (a replacement is ready in about 130 to 170 ms, measured on Windows and on Linux), and the run is reported as timed out. A process is killed outright; a worker thread kept running a stuck native call, and its memory, for seconds after being terminated.

## Starting and Stopping

- On SIGTERM or SIGINT the bot stops polling, which also tells Telegram which updates it has taken, and then waits for the answers in progress. The rest of a batch Telegram handed over at the same time is not taken: those updates are left for the next start, since they are not confirmed, and answering them now would answer them twice. A message that was taken but not answered before the process exits is never sent again, so the wait is what keeps a restart from losing it.
- "Nothing left" means no update taken and not finished, including one waiting for its turn behind a run, and no call to Telegram in progress. A run shows nothing to Telegram until it is over, so the bot also waits for none to have started for the time limit plus 400 ms (the 150 ms the sandbox allows past it, the restart of its process after a kill, and some room). An idle bot exits about 1.2 s after the signal.
- After 8 s the bot exits with status 1 whatever is left, and a second signal exits at once. A signal while the bot is still starting exits immediately: nothing has been taken yet.
- Pending updates are not dropped on start. Telegram keeps what arrived while the bot was down for 24 hours, and a restart takes seconds, so those messages are answered; a user who sent code during a deploy gets the answer. The per-user and sandbox-time limits apply to them like to any others.

## Security Model

- Each execution is isolated: its own WebAssembly instance, runtime and context, in a confined process that serves one user, in a container under gVisor without a network. [SECURITY.md](SECURITY.md) says what each of these is for
- Code is run in that container or not at all
- CPU time is limited by the engine's interrupt handler and, as a backstop, by killing the process; memory is limited by the instance's maximum size
- Host APIs are not exposed inside guest code
- What comes back from the container is not trusted: its size, its fields and their limits are checked before anything is shown
- Output size is bounded inside the sandbox
- Per-user rate limits apply to private messages, edits and inline queries; a run that times out is charged extra
- Each user also has a budget of sandbox time per window, counted in the milliseconds their runs took and shared by private messages and inline queries. The request limits count runs, and a run can cost a millisecond or the whole timeout; the budget is what stops one account from holding the sandbox for a large share of the time
