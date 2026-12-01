import { loadEnvFile } from "node:process";
import { afterAll, beforeAll, vi } from "vitest";

// Runs before importing api.ts, which captures credentials at module load time.
loadEnvFile(".env.local");

if (!process.env.SURELOCK_API_BASE_URL || !process.env.SURELOCK_API_KEY) {
  throw new Error(
    "Live tests require SURELOCK_API_BASE_URL and SURELOCK_API_KEY in .env.local.",
  );
}

const realFetch = globalThis.fetch;

beforeAll(() => {
  // Bound real HTTP requests so failures leave time for the finally cleanup.
  // No responses are mocked and no headers or credentials are logged.
  vi.stubGlobal(
    "fetch",
    (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const timeout = AbortSignal.timeout(10_000);
      const signal = init?.signal
        ? AbortSignal.any([init.signal, timeout])
        : timeout;
      return realFetch(input, { ...init, signal });
    },
  );
});

afterAll(() => {
  vi.unstubAllGlobals();
});
