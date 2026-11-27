/**
 * One Bullet - "Share My Shot" card.
 *
 * Author / Decider: Ju-Nine
 *
 * Renders the Wordle-style result card that players paste into the Reddit
 * thread. The numbers stay visible so people can compare progress; the ricochet
 * glyph line is wrapped in a Reddit spoiler tag so it never spoils the puzzle.
 */

export interface ShareCardInput {
  /** 1-based day number shown to players. */
  day: number;
  /** Attempt number that cleared the room (1..MAX_ATTEMPTS). */
  attemptsUsed: number;
  maxAttempts: number;
  bounces: number;
  streakDays: number;
}

function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

/**
 * Build the spoiler-tagged share card, for example:
 *
 * One Bullet: Day 07
 * Result: 2/3 attempts (4 bounces)
 * Streak: 3 days 🔥
 * >!🎯💥⬛⬜🎯!<
 */
export function buildShareCard(input: ShareCardInput): string {
  const lines = [
    `One Bullet: Day ${pad2(input.day)}`,
    `Result: ${input.attemptsUsed}/${input.maxAttempts} attempts (${input.bounces} bounces)`,
    `Streak: ${input.streakDays} days 🔥`,
    ">!🎯💥⬛⬜🎯!<",
  ];
  return lines.join("\n");
}
