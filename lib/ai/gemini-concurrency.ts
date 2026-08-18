/**
 * A simple concurrency limiter for Gemini API calls.
 *
 * Ensures no more than MAX_CONCURRENT Gemini requests are in flight
 * at once across the whole server, regardless of how many users
 * trigger requests simultaneously (e.g. 10 CVs uploaded at once).
 * Excess calls wait in a queue and run as soon as a slot frees up.
 */

const MAX_CONCURRENT = 3;

let activeCount = 0;
const queue: Array<() => void> = [];

function acquireSlot(): Promise<void> {
  return new Promise((resolve) => {
    if (activeCount < MAX_CONCURRENT) {
      activeCount++;
      resolve();
    } else {
      queue.push(() => {
        activeCount++;
        resolve();
      });
    }
  });
}

function releaseSlot(): void {
  activeCount--;
  const next = queue.shift();
  if (next) next();
}

export async function withGeminiConcurrencyLimit<T>(
  fn: () => Promise<T>
): Promise<T> {
  await acquireSlot();
  try {
    return await fn();
  } finally {
    releaseSlot();
  }
}
