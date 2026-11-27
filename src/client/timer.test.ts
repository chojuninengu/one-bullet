/**
 * One Bullet - timer tests (Milestone 4).
 *
 * Author / Decider: Ju-Nine
 *
 * The copy toast uses a single-slot replacing timer. These tests prove rapid
 * clicks cancel the previous callback (no timer leak) and that the pending flag
 * always clears after a callback fires.
 */

import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { createReplacingTimer } from "./timer.js";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("createReplacingTimer", () => {
  it("fires the callback after the delay", () => {
    const timer = createReplacingTimer();
    const calls: string[] = [];
    timer.schedule(() => calls.push("a"), 100);

    expect(timer.pending).toBe(true);
    vi.advanceTimersByTime(99);
    expect(calls).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(calls).toEqual(["a"]);
    expect(timer.pending).toBe(false);
  });

  it("cancels the previous callback on rapid reschedules", () => {
    const timer = createReplacingTimer();
    const calls: string[] = [];

    timer.schedule(() => calls.push("a"), 100);
    vi.advanceTimersByTime(50);
    timer.schedule(() => calls.push("b"), 100);
    vi.advanceTimersByTime(50);
    timer.schedule(() => calls.push("c"), 100);
    expect(timer.pending).toBe(true);

    vi.advanceTimersByTime(100);
    expect(calls).toEqual(["c"]);
    expect(timer.pending).toBe(false);
  });

  it("does not fire a cancelled callback", () => {
    const timer = createReplacingTimer();
    const calls: string[] = [];
    timer.schedule(() => calls.push("a"), 100);
    timer.cancel();

    expect(timer.pending).toBe(false);
    vi.advanceTimersByTime(1000);
    expect(calls).toEqual([]);
  });

  it("can be reused after firing without leaking", () => {
    const timer = createReplacingTimer();
    const calls: string[] = [];

    timer.schedule(() => calls.push("a"), 100);
    vi.advanceTimersByTime(100);
    timer.schedule(() => calls.push("b"), 100);
    vi.advanceTimersByTime(100);

    expect(calls).toEqual(["a", "b"]);
    expect(timer.pending).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });
});
