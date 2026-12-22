export interface SandboxExecutionSuccess {
  ok: true;
  logs: string[];
  result: string;
  durationMs: number;
  timedOut: false;
  truncated: boolean;
}

export interface SandboxExecutionFailure {
  ok: false;
  logs: string[];
  error: string;
  /** Line of the submitted code the error came from, when it is known. */
  line?: number;
  /** Column of a syntax error on that line, counted in code points from 1. */
  column?: number;
  durationMs: number;
  timedOut: boolean;
  truncated: boolean;
}

export type SandboxExecution = SandboxExecutionSuccess | SandboxExecutionFailure;

export interface SandboxService {
  /**
   * `owner` tells the users apart: a sandbox that keeps a process between runs
   * keeps one per owner, and a run without one shares its process with nobody.
   */
  execute(code: string, owner?: string): Promise<SandboxExecution>;
  /** Gets everything the first run would otherwise pay for out of the way. */
  warmUp?(): Promise<void>;
  /** Releases processes or instances held by the service. */
  dispose?(): void | Promise<void>;
}

export interface SandboxOptions {
  timeoutMs: number;
  memoryLimitBytes: number;
  maxStackSizeBytes: number;
  maxLogs: number;
  maxLogLength: number;
  maxResultLength: number;
}

export const DEFAULT_SANDBOX_OPTIONS: SandboxOptions = {
  timeoutMs: 700,
  memoryLimitBytes: 64 * 1024 * 1024,
  maxStackSizeBytes: 512 * 1024,
  maxLogs: 50,
  maxLogLength: 2_000,
  maxResultLength: 4_000,
};

export function resolveSandboxOptions(options?: Partial<SandboxOptions>): SandboxOptions {
  return { ...DEFAULT_SANDBOX_OPTIONS, ...options };
}
