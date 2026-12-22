import { dlopen, ptr } from "bun:ffi";
import { openSync, closeSync } from "node:fs";

// What a worker may ask of the kernel once it holds a user's program: memory,
// threads, clocks, and the pipes it already has. There is no call here that
// opens a path, makes a socket or a process, or touches another process, so
// two workers of one container cannot see or disturb each other even though
// they have the same uid. Anything not listed fails with EPERM.
const ALLOWED_X64 = {
  read: 0, write: 1, close: 3, fstat: 5, poll: 7, lseek: 8, mmap: 9, mprotect: 10, munmap: 11, brk: 12,
  rt_sigaction: 13, rt_sigprocmask: 14, rt_sigreturn: 15, readv: 19, writev: 20, sched_yield: 24, mremap: 25,
  mincore: 27, madvise: 28, nanosleep: 35, getpid: 39, sendto: 44, recvfrom: 45, exit: 60, uname: 63, fcntl: 72, getcwd: 79,
  gettimeofday: 96, getrusage: 98, sysinfo: 99, rt_sigsuspend: 130, sigaltstack: 131, sched_getparam: 143, sched_getscheduler: 145,
  gettid: 186, time: 201, futex: 202, sched_getaffinity: 204, restart_syscall: 219, clock_gettime: 228,
  clock_getres: 229, clock_nanosleep: 230, exit_group: 231, epoll_wait: 232, epoll_ctl: 233, pselect6: 270,
  ppoll: 271, set_robust_list: 273, epoll_pwait: 281, timerfd_settime: 286, timerfd_gettime: 287, getrandom: 318,
  membarrier: 324, rseq: 334, epoll_pwait2: 441,
} as const;

const PRCTL = 157;
const CLONE = 56;
const CLONE3 = 435;
const TGKILL = 234;
const SECCOMP = 317;

const CLONE_THREAD = 0x10000;
const PR_SET_NAME = 15;
const PR_SET_NO_NEW_PRIVS = 38;
const PR_SET_VMA = 0x53564d41;
const SECCOMP_SET_MODE_FILTER = 1;
const SECCOMP_FILTER_FLAG_TSYNC = 1;

const AUDIT_ARCH_X86_64 = 0xc000003e;
const X32_BIT = 0x40000000;

const RET_KILL = 0x80000000;
const RET_ERRNO = 0x00050000;
const RET_ALLOW = 0x7fff0000;
const EPERM = 1;
const ENOSYS = 38;

const LOAD = 0x20;
const RETURN = 0x06;
const JUMP_EQUAL = 0x15;
const JUMP_AT_LEAST = 0x35;
const JUMP_ANY_BIT = 0x45;

// Offsets in struct seccomp_data; an argument is read by its low half.
const NUMBER = 0;
const ARCH = 4;
const FIRST_ARGUMENT = 16;

type Instruction = [code: number, whenTrue: number, whenFalse: number, value: number];

const answer = (value: number): Instruction => [RETURN, 0, 0, value];

/** The first argument decides: `matches` holds one test per value that is let through. */
function byFirstArgument(syscall: number, matches: Array<[test: number, value: number]>): Instruction[] {
  return [
    [JUMP_EQUAL, 0, matches.length * 2 + 2, syscall],
    [LOAD, 0, 0, FIRST_ARGUMENT],
    ...matches.flatMap(([test, value]): Instruction[] => [[test, 0, 1, value], answer(RET_ALLOW)]),
    answer(RET_ERRNO | EPERM),
  ];
}

function filter(pid: number): Instruction[] {
  return [
    [LOAD, 0, 0, ARCH],
    [JUMP_EQUAL, 1, 0, AUDIT_ARCH_X86_64],
    answer(RET_KILL),
    [LOAD, 0, 0, NUMBER],
    [JUMP_AT_LEAST, 0, 1, X32_BIT],
    answer(RET_ERRNO | EPERM),
    ...Object.values(ALLOWED_X64).flatMap((number): Instruction[] => [[JUMP_EQUAL, 0, 1, number], answer(RET_ALLOW)]),
    // Threads, not processes. The flags of clone3 are in memory, where a filter
    // cannot look, so it is reported as missing and the C library uses clone.
    ...byFirstArgument(CLONE, [[JUMP_ANY_BIT, CLONE_THREAD]]),
    [JUMP_EQUAL, 0, 1, CLONE3],
    answer(RET_ERRNO | ENOSYS),
    // The garbage collector stops the engine's own threads with signals.
    ...byFirstArgument(TGKILL, [[JUMP_EQUAL, pid]]),
    ...byFirstArgument(PRCTL, [[JUMP_EQUAL, PR_SET_NAME], [JUMP_EQUAL, PR_SET_VMA]]),
    answer(RET_ERRNO | EPERM),
  ];
}

function encode(instructions: Instruction[]): Uint8Array {
  const bytes = new Uint8Array(instructions.length * 8);
  const view = new DataView(bytes.buffer);
  instructions.forEach(([code, whenTrue, whenFalse, value], index) => {
    view.setUint16(index * 8, code, true);
    view.setUint8(index * 8 + 2, whenTrue);
    view.setUint8(index * 8 + 3, whenFalse);
    view.setUint32(index * 8 + 4, value >>> 0, true);
  });
  return bytes;
}

const SYMBOLS = {
  syscall: { args: ["i64", "i64", "i64", "ptr", "i64", "i64"], returns: "i64" },
  prctl: { args: ["i32", "i64", "i64", "i64", "i64"], returns: "i32" },
} as const;

function openLibc() {
  // glibc, then musl.
  for (const name of ["libc.so.6", "libc.musl-x86_64.so.1"]) {
    try {
      return dlopen(name, SYMBOLS);
    } catch {
      // The other one, then.
    }
  }
  throw new Error("no C library to install a system call filter with");
}

/**
 * Takes away, for good and from every thread of this process, every system call
 * that is not in the list above. Throws when that did not work: a worker that is
 * not confined must not be given anything to run.
 */
export function confineProcess(): void {
  if (process.platform !== "linux" || process.arch !== "x64") {
    throw new Error(`the system call filter is written for linux x64, not ${process.platform} ${process.arch}`);
  }

  const libc = openLibc();
  const instructions = filter(process.pid);
  const program = encode(instructions);
  // struct sock_fprog: a count, then a pointer to the instructions.
  const header = new BigUint64Array([BigInt(instructions.length), BigInt(ptr(program))]);

  if (libc.symbols.prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0) !== 0) {
    throw new Error("could not set no-new-privileges");
  }
  const installed = libc.symbols.syscall(SECCOMP, SECCOMP_SET_MODE_FILTER, SECCOMP_FILTER_FLAG_TSYNC, ptr(header), 0, 0);
  if (Number(installed) !== 0) {
    throw new Error("the kernel refused the system call filter");
  }

  let opened: number;
  try {
    opened = openSync("/", "r");
  } catch {
    return;
  }
  closeSync(opened);
  throw new Error("the system call filter does not hold");
}
