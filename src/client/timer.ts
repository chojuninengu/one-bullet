/**
 * One Bullet - replacing timer.
 *
 * Author / Decider: Ju-Nine
 *
 * A single-slot timer where scheduling a new callback cancels the previous one.
 * The copy toast uses it, so rapid "Share my shot" clicks never leave a stale
 * timeout pending or leak a handle.
 */

export interface ReplacingTimer {
  /** Schedule `fn`, cancelling any callback that has not fired yet. */
  schedule(fn: () => void, ms: number): void;
  /** Cancel a pending callback, if any. */
  cancel(): void;
  /** True while a callback is still scheduled. */
  readonly pending: boolean;
}

export function createReplacingTimer(): ReplacingTimer {
  let handle: ReturnType<typeof setTimeout> | undefined;

  return {
    schedule(fn, ms) {
      if (handle !== undefined) {
        clearTimeout(handle);
      }
      handle = setTimeout(() => {
        handle = undefined;
        fn();
      }, ms);
    },
    cancel() {
      if (handle !== undefined) {
        clearTimeout(handle);
        handle = undefined;
      }
    },
    get pending() {
      return handle !== undefined;
    },
  };
}
