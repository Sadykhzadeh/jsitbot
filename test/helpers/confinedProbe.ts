// Does with native code what a program that got out of its engine would try, in
// a process that is confined the way a worker is. It prints, as JSON, which
// attempts did not end with "operation not permitted", before and after.
import { dlopen, ptr, read } from "bun:ffi";

import { confineProcess } from "../../src/services/sandbox/container/confine";

const [secretFile, other] = process.argv.slice(2);
const victim = Number(other);
const libc = dlopen("libc.so.6", {
  syscall: { args: ["i64", "i64", "i64", "i64", "i64", "i64", "i64"], returns: "i64" },
  __errno_location: { args: [], returns: "ptr" },
});
const EPERM = 1;
const ENOSYS = 38;

const text = (value: string) => Buffer.from(`${value}\0`);
const keep: Uint8Array[] = [];
const at = (value: string | Uint8Array): number => {
  const bytes = typeof value === "string" ? text(value) : value;
  keep.push(bytes);
  return ptr(bytes);
};
const HERE = -100;
const path = at(secretFile);
const environ = at(`/proc/${victim}/environ`);
const memory = at(`/proc/${victim}/mem`);
const buffer = at(new Uint8Array(256));

const attempts: Record<string, number[]> = {
  "open a file": [2, path, 0, 0],
  "openat a file": [257, HERE, path, 0, 0],
  "openat2 a file": [437, HERE, path, at(new Uint8Array(24)), 24],
  "open the environment of another process": [257, HERE, environ, 0, 0],
  "open the memory of another process": [257, HERE, memory, 2, 0],
  "creat a file": [85, at(`${secretFile}.new`), 0o600],
  "unlink a file": [87, at(`${secretFile}.missing`)],
  "unlinkat a file": [263, HERE, at(`${secretFile}.missing`), 0],
  "rename a file": [82, at(`${secretFile}.missing`), path],
  "link a file": [86, path, at(`${secretFile}.link`)],
  "symlink a file": [88, path, at(`${secretFile}.symlink`)],
  "make a directory": [83, at(`${secretFile}.directory`), 0o700],
  "truncate a file": [76, at(`${secretFile}.missing`), 0],
  "chmod a file": [90, path, 0o600],
  "stat a file": [4, path, buffer],
  "statx a file": [332, HERE, path, 0, 0, buffer],
  "read a link": [89, at("/proc/self/exe"), buffer, 100],
  "make a TCP socket": [41, 2, 1, 0],
  "make a UDP socket": [41, 2, 2, 0],
  "make an IPv6 socket": [41, 10, 1, 0],
  "make a unix socket": [41, 1, 1, 0],
  "make a raw socket": [41, 2, 3, 1],
  "make a netlink socket": [41, 16, 3, 0],
  "connect": [42, 0, buffer, 16],
  "send a message with control data": [46, 1, buffer, 0],
  "receive a message with control data": [47, 0, buffer, 0],
  "start a program": [59, at("/bin/true"), 0, 0],
  "start a program from a descriptor": [322, HERE, at("/bin/true"), 0, 0, 0],
  "fork": [57],
  "vfork": [58],
  "clone a process": [56, 17, 0, 0, 0, 0],
  "clone3 a process": [435, buffer, 88],
  "signal another process": [62, victim, 0],
  "signal every process": [62, -1, 0],
  "tkill another process": [200, victim, 0],
  "tgkill another process": [234, victim, victim, 0],
  "queue a signal to another process": [129, victim, 0, buffer],
  "open another process": [434, victim, 0],
  "take a descriptor of another process": [438, 0, 0, 0],
  "trace another process": [101, 16, victim, 0, 0],
  "read the memory of another process": [310, victim, buffer, 0, buffer, 0, 0],
  "write the memory of another process": [311, victim, buffer, 0, buffer, 0, 0],
  "change the limits of another process": [302, victim, 7, 0, buffer],
  "change its own limits": [160, 7, buffer],
  "make a ring for system calls": [425, 1, buffer],
  "make a file in memory": [319, at("x"), 0],
  "make shared memory": [29, 0, 4096, 0o1600],
  "make a message queue": [68, 0, 0o1600],
  "make semaphores": [64, 0, 1, 0o1600],
  "make a named message queue": [240, at("x"), 0o100, 0o600, 0],
  "leave its namespaces": [272, 0x10000000],
  "enter a namespace": [308, 0, 0],
  "mount": [165, 0, buffer, 0, 0, 0],
  "change the root": [161, at("/")],
  "become another user": [105, 0],
  "load a kernel program": [321, 0, buffer, 0],
  "count events": [298, buffer, 0, -1, -1, 0],
  "handle page faults": [323, 0],
  "use the keyring": [250, 0, -3, 0, 0, 0],
  "change its own filter": [317, 0, 0, 0],
  "allow being traced": [157, 0x59616d61, -1, 0, 0, 0],
};

/** The attempts that got past the filter, whether or not they then came to anything. */
function getThrough(names: string[]): string[] {
  return names.filter((name) => {
    const [number, a = 0, b = 0, c = 0, d = 0, e = 0] = attempts[name];
    // Without the C library's own wrappers, as injected code would call.
    const answer = Number(libc.symbols.syscall(number, a, b, c, d, e, 0));
    const errno = read.i32(libc.symbols.__errno_location()!);
    return !(answer === -1 && (errno === EPERM || (name.startsWith("clone3") && errno === ENOSYS)));
  });
}

// Harmless ones only: what the filter takes away has to have been there before.
const before = getThrough([
  "open a file",
  "openat a file",
  "stat a file",
  "open the environment of another process",
  "make a unix socket",
  "make a TCP socket",
  "signal another process",
]);
confineProcess();
const after = getThrough(Object.keys(attempts));

console.log(JSON.stringify({ before, after, tried: Object.keys(attempts).length }));
process.exit(0);
