/**
 * One Bullet - shared game rules.
 *
 * Author / Decider: Ju-Nine
 *
 * Single source of truth for tunable constants used by both the client and the
 * server, so the two can never disagree about the shape of a day.
 */

/** Attempts allowed per day. Score is the attempt number that cleared the room. */
export const MAX_ATTEMPTS = 3;

/** Number of committed daily chambers before the rotation repeats. */
export const DAYS_PER_ROTATION = 30;
