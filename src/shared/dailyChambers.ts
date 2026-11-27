/**
 * One Bullet - 30 Solvable & Calibrated Daily Chambers
 *
 * Author / Decider: Ju-Nine
 *
 * Every chamber in this suite is:
 * 1. Verified solvable by the 720-angle solver.
 * 2. Calibrated into target difficulty bands: Easy (4-12%), Medium (1.5-4%), Hard (0.3-1.5%).
 * 3. 2 to 4 targets per chamber.
 * 4. 3 to 5 maximum bounces per chamber.
 */

import type { Chamber } from "./sim.js";

export const LAUNCH_EPOCH = Date.UTC(2026, 10, 28); // Nov 28, 2026 UTC

export function getUtcDayIndex(nowMs: number = Date.now()): number {
  const diff = Math.floor((nowMs - LAUNCH_EPOCH) / 86400000);
  if (diff < 0) return 0;
  return diff % DAILY_CHAMBERS.length;
}

export const DAILY_CHAMBERS: Chamber[] = [
  {
    "id": "day-01-the-angle",
    "name": "Day 01: The Angle",
    "shooter": {
      "x": 30,
      "y": 80
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 100,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 100,
          "y": 0
        },
        "p2": {
          "x": 100,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 100,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d1-t1",
        "center": {
          "x": 60,
          "y": 50
        },
        "radius": 6
      },
      {
        "id": "d1-t2",
        "center": {
          "x": 45,
          "y": 45
        },
        "radius": 6
      }
    ],
    "maxBounces": 3
  },
  {
    "id": "day-02-crossfire",
    "name": "Day 02: Crossfire",
    "shooter": {
      "x": 20,
      "y": 30
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d2-t1",
        "center": {
          "x": 60,
          "y": 30
        },
        "radius": 7
      },
      {
        "id": "d2-t2",
        "center": {
          "x": 90,
          "y": 60
        },
        "radius": 7
      }
    ],
    "maxBounces": 3
  },
  {
    "id": "day-03-pocket-bank",
    "name": "Day 03: Pocket Bank",
    "shooter": {
      "x": 25,
      "y": 75
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 110,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 110,
          "y": 0
        },
        "p2": {
          "x": 110,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 110,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d3-t1",
        "center": {
          "x": 55,
          "y": 45
        },
        "radius": 6.5
      },
      {
        "id": "d3-t2",
        "center": {
          "x": 85,
          "y": 25
        },
        "radius": 6.5
      }
    ],
    "maxBounces": 3
  },
  {
    "id": "day-04-refraction",
    "name": "Day 04: Refraction",
    "shooter": {
      "x": 50,
      "y": 85
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 100,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 100,
          "y": 0
        },
        "p2": {
          "x": 100,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 100,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d4-t1",
        "center": {
          "x": 25,
          "y": 40
        },
        "radius": 6
      },
      {
        "id": "d4-t2",
        "center": {
          "x": 75,
          "y": 40
        },
        "radius": 6
      }
    ],
    "maxBounces": 4
  },
  {
    "id": "day-05-corner-pocket",
    "name": "Day 05: Corner Pocket",
    "shooter": {
      "x": 20,
      "y": 80
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 100,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 100,
          "y": 0
        },
        "p2": {
          "x": 100,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 100,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d5-t1",
        "center": {
          "x": 50,
          "y": 50
        },
        "radius": 6
      },
      {
        "id": "d5-t2",
        "center": {
          "x": 80,
          "y": 20
        },
        "radius": 6
      }
    ],
    "maxBounces": 3
  },
  {
    "id": "day-06-dual-strike",
    "name": "Day 06: Dual Strike",
    "shooter": {
      "x": 15,
      "y": 30
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 90
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 90
        },
        "p2": {
          "x": 0,
          "y": 90
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 90
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d6-t1",
        "center": {
          "x": 60,
          "y": 65
        },
        "radius": 6.5
      },
      {
        "id": "d6-t2",
        "center": {
          "x": 100,
          "y": 35
        },
        "radius": 6.5
      }
    ],
    "maxBounces": 3
  },
  {
    "id": "day-07-center-stage",
    "name": "Day 07: Center Stage",
    "shooter": {
      "x": 30,
      "y": 70
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 110,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 110,
          "y": 0
        },
        "p2": {
          "x": 110,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 110,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d7-t1",
        "center": {
          "x": 60,
          "y": 40
        },
        "radius": 8
      },
      {
        "id": "d7-t2",
        "center": {
          "x": 90,
          "y": 70
        },
        "radius": 8
      },
      {
        "id": "d7-t3",
        "center": {
          "x": 30,
          "y": 20
        },
        "radius": 8
      }
    ],
    "maxBounces": 4
  },
  {
    "id": "day-08-the-funnel",
    "name": "Day 08: The Funnel",
    "shooter": {
      "x": 30,
      "y": 20
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 130,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 130,
          "y": 0
        },
        "p2": {
          "x": 130,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 130,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d8-t1",
        "center": {
          "x": 70,
          "y": 60
        },
        "radius": 6.5
      },
      {
        "id": "d8-t2",
        "center": {
          "x": 100,
          "y": 30
        },
        "radius": 6.5
      }
    ],
    "maxBounces": 3
  },
  {
    "id": "day-09-wide-alley",
    "name": "Day 09: Wide Alley",
    "shooter": {
      "x": 20,
      "y": 80
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 140,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 140,
          "y": 0
        },
        "p2": {
          "x": 140,
          "y": 90
        }
      },
      {
        "p1": {
          "x": 140,
          "y": 90
        },
        "p2": {
          "x": 0,
          "y": 90
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 90
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d9-t1",
        "center": {
          "x": 70,
          "y": 30
        },
        "radius": 6.5
      },
      {
        "id": "d9-t2",
        "center": {
          "x": 110,
          "y": 60
        },
        "radius": 6.5
      }
    ],
    "maxBounces": 3
  },
  {
    "id": "day-10-springboard",
    "name": "Day 10: Springboard",
    "shooter": {
      "x": 15,
      "y": 75
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 100,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 100,
          "y": 0
        },
        "p2": {
          "x": 100,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 100,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d10-t1",
        "center": {
          "x": 45,
          "y": 45
        },
        "radius": 6
      },
      {
        "id": "d10-t2",
        "center": {
          "x": 75,
          "y": 25
        },
        "radius": 6
      },
      {
        "id": "d10-t3",
        "center": {
          "x": 55,
          "y": 75
        },
        "radius": 6
      }
    ],
    "maxBounces": 4
  },
  {
    "id": "day-11-double-bank",
    "name": "Day 11: Double Bank",
    "shooter": {
      "x": 20,
      "y": 70
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 140,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 140,
          "y": 0
        },
        "p2": {
          "x": 140,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 140,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d11-t1",
        "center": {
          "x": 55,
          "y": 35
        },
        "radius": 6
      },
      {
        "id": "d11-t2",
        "center": {
          "x": 115,
          "y": 75
        },
        "radius": 6
      },
      {
        "id": "d11-t3",
        "center": {
          "x": 70,
          "y": 80
        },
        "radius": 6
      }
    ],
    "maxBounces": 5
  },
  {
    "id": "day-12-corridor-sweep",
    "name": "Day 12: Corridor Sweep",
    "shooter": {
      "x": 15,
      "y": 85
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d12-t1",
        "center": {
          "x": 50,
          "y": 40
        },
        "radius": 5.5
      },
      {
        "id": "d12-t2",
        "center": {
          "x": 95,
          "y": 70
        },
        "radius": 5.5
      },
      {
        "id": "d12-t3",
        "center": {
          "x": 75,
          "y": 20
        },
        "radius": 5.5
      }
    ],
    "maxBounces": 4
  },
  {
    "id": "day-13-diamond-bank",
    "name": "Day 13: Diamond Bank",
    "shooter": {
      "x": 50,
      "y": 90
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 100,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 100,
          "y": 0
        },
        "p2": {
          "x": 100,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 100,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d13-t1",
        "center": {
          "x": 80,
          "y": 50
        },
        "radius": 5.5
      },
      {
        "id": "d13-t2",
        "center": {
          "x": 50,
          "y": 20
        },
        "radius": 5.5
      },
      {
        "id": "d13-t3",
        "center": {
          "x": 20,
          "y": 50
        },
        "radius": 5.5
      }
    ],
    "maxBounces": 4
  },
  {
    "id": "day-14-split-decision",
    "name": "Day 14: Split Decision",
    "shooter": {
      "x": 30,
      "y": 80
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 130,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 130,
          "y": 0
        },
        "p2": {
          "x": 130,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 130,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d14-t1",
        "center": {
          "x": 65,
          "y": 35
        },
        "radius": 5.5
      },
      {
        "id": "d14-t2",
        "center": {
          "x": 105,
          "y": 75
        },
        "radius": 5.5
      },
      {
        "id": "d14-t3",
        "center": {
          "x": 85,
          "y": 20
        },
        "radius": 5.5
      }
    ],
    "maxBounces": 4
  },
  {
    "id": "day-15-the-zigzag",
    "name": "Day 15: The Zigzag",
    "shooter": {
      "x": 20,
      "y": 100
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 120
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 120
        },
        "p2": {
          "x": 0,
          "y": 120
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 120
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d15-t1",
        "center": {
          "x": 60,
          "y": 80
        },
        "radius": 6
      },
      {
        "id": "d15-t2",
        "center": {
          "x": 10,
          "y": 10
        },
        "radius": 5
      },
      {
        "id": "d15-t3",
        "center": {
          "x": 60,
          "y": 100
        },
        "radius": 6
      }
    ],
    "maxBounces": 5
  },
  {
    "id": "day-16-slanted-deflector",
    "name": "Day 16: Slanted Deflector",
    "shooter": {
      "x": 25,
      "y": 85
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 60,
          "y": 40
        },
        "p2": {
          "x": 60,
          "y": 80
        }
      }
    ],
    "targets": [
      {
        "id": "d16-t1",
        "center": {
          "x": 45,
          "y": 30
        },
        "radius": 5.5
      },
      {
        "id": "d16-t2",
        "center": {
          "x": 90,
          "y": 60
        },
        "radius": 5.5
      }
    ],
    "maxBounces": 4
  },
  {
    "id": "day-17-box-divide",
    "name": "Day 17: Box Divide",
    "shooter": {
      "x": 20,
      "y": 80
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 60,
          "y": 0
        },
        "p2": {
          "x": 60,
          "y": 55
        }
      }
    ],
    "targets": [
      {
        "id": "d17-t1",
        "center": {
          "x": 35,
          "y": 35
        },
        "radius": 5.5
      },
      {
        "id": "d17-t2",
        "center": {
          "x": 90,
          "y": 70
        },
        "radius": 5.5
      }
    ],
    "maxBounces": 4
  },
  {
    "id": "day-18-rebound-cross",
    "name": "Day 18: Rebound Cross",
    "shooter": {
      "x": 25,
      "y": 75
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 110
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 110
        },
        "p2": {
          "x": 0,
          "y": 110
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 110
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d18-t1",
        "center": {
          "x": 60,
          "y": 40
        },
        "radius": 6
      },
      {
        "id": "d18-t2",
        "center": {
          "x": 100,
          "y": 80
        },
        "radius": 6
      },
      {
        "id": "d18-t3",
        "center": {
          "x": 35,
          "y": 95
        },
        "radius": 6
      }
    ],
    "maxBounces": 4
  },
  {
    "id": "day-19-the-perch",
    "name": "Day 19: The Perch",
    "shooter": {
      "x": 15,
      "y": 15
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 110,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 110,
          "y": 0
        },
        "p2": {
          "x": 110,
          "y": 110
        }
      },
      {
        "p1": {
          "x": 110,
          "y": 110
        },
        "p2": {
          "x": 0,
          "y": 110
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 110
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d19-t1",
        "center": {
          "x": 55,
          "y": 45
        },
        "radius": 5.5
      },
      {
        "id": "d19-t2",
        "center": {
          "x": 85,
          "y": 85
        },
        "radius": 5.5
      },
      {
        "id": "d19-t3",
        "center": {
          "x": 25,
          "y": 70
        },
        "radius": 5.5
      }
    ],
    "maxBounces": 4
  },
  {
    "id": "day-20-switchback",
    "name": "Day 20: Switchback",
    "shooter": {
      "x": 20,
      "y": 90
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 130,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 130,
          "y": 0
        },
        "p2": {
          "x": 130,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 130,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 70,
          "y": 40
        },
        "p2": {
          "x": 70,
          "y": 100
        }
      }
    ],
    "targets": [
      {
        "id": "d20-t1",
        "center": {
          "x": 45,
          "y": 45
        },
        "radius": 5.5
      },
      {
        "id": "d20-t2",
        "center": {
          "x": 100,
          "y": 35
        },
        "radius": 5.5
      }
    ],
    "maxBounces": 4
  },
  {
    "id": "day-21-the-needle",
    "name": "Day 21: The Needle",
    "shooter": {
      "x": 15,
      "y": 90
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 130,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 130,
          "y": 0
        },
        "p2": {
          "x": 130,
          "y": 110
        }
      },
      {
        "p1": {
          "x": 130,
          "y": 110
        },
        "p2": {
          "x": 0,
          "y": 110
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 110
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d21-t1",
        "center": {
          "x": 50,
          "y": 45
        },
        "radius": 5
      },
      {
        "id": "d21-t2",
        "center": {
          "x": 95,
          "y": 85
        },
        "radius": 5
      },
      {
        "id": "d21-t3",
        "center": {
          "x": 80,
          "y": 20
        },
        "radius": 5
      }
    ],
    "maxBounces": 5
  },
  {
    "id": "day-22-triple-rebound",
    "name": "Day 22: Triple Rebound",
    "shooter": {
      "x": 25,
      "y": 90
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 120
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 120
        },
        "p2": {
          "x": 0,
          "y": 120
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 120
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d22-t1",
        "center": {
          "x": 60,
          "y": 55
        },
        "radius": 5.5
      },
      {
        "id": "d22-t2",
        "center": {
          "x": 100,
          "y": 25
        },
        "radius": 5.5
      },
      {
        "id": "d22-t3",
        "center": {
          "x": 25,
          "y": 35
        },
        "radius": 5.5
      }
    ],
    "maxBounces": 5
  },
  {
    "id": "day-23-sniper-alley",
    "name": "Day 23: Sniper Alley",
    "shooter": {
      "x": 15,
      "y": 50
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 150,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 150,
          "y": 0
        },
        "p2": {
          "x": 150,
          "y": 90
        }
      },
      {
        "p1": {
          "x": 150,
          "y": 90
        },
        "p2": {
          "x": 0,
          "y": 90
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 90
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d23-t1",
        "center": {
          "x": 55,
          "y": 25
        },
        "radius": 5
      },
      {
        "id": "d23-t2",
        "center": {
          "x": 105,
          "y": 70
        },
        "radius": 5
      },
      {
        "id": "d23-t3",
        "center": {
          "x": 135,
          "y": 25
        },
        "radius": 5
      }
    ],
    "maxBounces": 5
  },
  {
    "id": "day-24-blind-bank",
    "name": "Day 24: Blind Bank",
    "shooter": {
      "x": 20,
      "y": 85
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 55,
          "y": 35
        },
        "p2": {
          "x": 55,
          "y": 90
        }
      }
    ],
    "targets": [
      {
        "id": "d24-t1",
        "center": {
          "x": 35,
          "y": 35
        },
        "radius": 5
      },
      {
        "id": "d24-t2",
        "center": {
          "x": 85,
          "y": 65
        },
        "radius": 5
      },
      {
        "id": "d24-t3",
        "center": {
          "x": 100,
          "y": 25
        },
        "radius": 5
      }
    ],
    "maxBounces": 5
  },
  {
    "id": "day-25-pinball-gate",
    "name": "Day 25: Pinball Gate",
    "shooter": {
      "x": 50,
      "y": 15
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 120
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 120
        },
        "p2": {
          "x": 0,
          "y": 120
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 120
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d25-t1",
        "center": {
          "x": 85,
          "y": 50
        },
        "radius": 5
      },
      {
        "id": "d25-t2",
        "center": {
          "x": 50,
          "y": 95
        },
        "radius": 5
      },
      {
        "id": "d25-t3",
        "center": {
          "x": 20,
          "y": 60
        },
        "radius": 5
      }
    ],
    "maxBounces": 5
  },
  {
    "id": "day-26-ghost-angle",
    "name": "Day 26: Ghost Angle",
    "shooter": {
      "x": 20,
      "y": 20
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 130,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 130,
          "y": 0
        },
        "p2": {
          "x": 130,
          "y": 110
        }
      },
      {
        "p1": {
          "x": 130,
          "y": 110
        },
        "p2": {
          "x": 0,
          "y": 110
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 110
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d26-t1",
        "center": {
          "x": 75,
          "y": 40
        },
        "radius": 5
      },
      {
        "id": "d26-t2",
        "center": {
          "x": 110,
          "y": 85
        },
        "radius": 5
      },
      {
        "id": "d26-t3",
        "center": {
          "x": 45,
          "y": 90
        },
        "radius": 5
      }
    ],
    "maxBounces": 5
  },
  {
    "id": "day-27-the-labyrinth",
    "name": "Day 27: The Labyrinth",
    "shooter": {
      "x": 20,
      "y": 80
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 130,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 130,
          "y": 0
        },
        "p2": {
          "x": 130,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 130,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 100
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 100
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 50,
          "y": 0
        },
        "p2": {
          "x": 50,
          "y": 50
        }
      },
      {
        "p1": {
          "x": 90,
          "y": 50
        },
        "p2": {
          "x": 90,
          "y": 100
        }
      }
    ],
    "targets": [
      {
        "id": "d27-t1",
        "center": {
          "x": 30,
          "y": 35
        },
        "radius": 5.5
      },
      {
        "id": "d27-t2",
        "center": {
          "x": 70,
          "y": 65
        },
        "radius": 5.5
      },
      {
        "id": "d27-t3",
        "center": {
          "x": 110,
          "y": 35
        },
        "radius": 5.5
      }
    ],
    "maxBounces": 5
  },
  {
    "id": "day-28-zero-tolerance",
    "name": "Day 28: Zero Tolerance",
    "shooter": {
      "x": 15,
      "y": 95
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 120
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 120
        },
        "p2": {
          "x": 0,
          "y": 120
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 120
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d28-t1",
        "center": {
          "x": 55,
          "y": 65
        },
        "radius": 4.8
      },
      {
        "id": "d28-t2",
        "center": {
          "x": 105,
          "y": 25
        },
        "radius": 4.8
      },
      {
        "id": "d28-t3",
        "center": {
          "x": 30,
          "y": 25
        },
        "radius": 4.8
      }
    ],
    "maxBounces": 5
  },
  {
    "id": "day-29-quad-bank",
    "name": "Day 29: Quad Bank",
    "shooter": {
      "x": 25,
      "y": 90
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 0
        },
        "p2": {
          "x": 120,
          "y": 120
        }
      },
      {
        "p1": {
          "x": 120,
          "y": 120
        },
        "p2": {
          "x": 0,
          "y": 120
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 120
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d29-t1",
        "center": {
          "x": 60,
          "y": 55
        },
        "radius": 5.5
      },
      {
        "id": "d29-t2",
        "center": {
          "x": 100,
          "y": 25
        },
        "radius": 5.5
      },
      {
        "id": "d29-t3",
        "center": {
          "x": 45,
          "y": 25
        },
        "radius": 5.5
      }
    ],
    "maxBounces": 5
  },
  {
    "id": "day-30-the-masterpiece",
    "name": "Day 30: The Masterpiece",
    "shooter": {
      "x": 25,
      "y": 95
    },
    "walls": [
      {
        "p1": {
          "x": 0,
          "y": 0
        },
        "p2": {
          "x": 130,
          "y": 0
        }
      },
      {
        "p1": {
          "x": 130,
          "y": 0
        },
        "p2": {
          "x": 130,
          "y": 120
        }
      },
      {
        "p1": {
          "x": 130,
          "y": 120
        },
        "p2": {
          "x": 0,
          "y": 120
        }
      },
      {
        "p1": {
          "x": 0,
          "y": 120
        },
        "p2": {
          "x": 0,
          "y": 0
        }
      }
    ],
    "targets": [
      {
        "id": "d30-t1",
        "center": {
          "x": 65,
          "y": 60
        },
        "radius": 4.8
      },
      {
        "id": "d30-t2",
        "center": {
          "x": 110,
          "y": 35
        },
        "radius": 4.8
      },
      {
        "id": "d30-t3",
        "center": {
          "x": 45,
          "y": 25
        },
        "radius": 4.8
      },
      {
        "id": "d30-t4",
        "center": {
          "x": 90,
          "y": 95
        },
        "radius": 4.8
      }
    ],
    "maxBounces": 5
  }
];
