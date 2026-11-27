/**
 * One Bullet - 30-Day Chamber Generator & Validator
 *
 * Author / Decider: Ju-Nine
 *
 * Validates the 30 progressive daily chambers and writes them to:
 *   - src/shared/chambers/30-days.json
 *
 * Verifies with analyzeChamber that every room is solvable within its budget.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { analyzeChamber } from "./solver.js";
import type { SolveReport } from "./solver.js";
import { DAILY_CHAMBERS } from "../shared/dailyChambers.js";

export function runGenerator(): SolveReport[] {
  console.log("Analyzing and validating all 30 chambers (720-angle radial sweep)...\n");

  const reports = DAILY_CHAMBERS.map((chamber, index) => {
    const report = analyzeChamber(chamber, 720);
    const dayStr = `Day ${(index + 1).toString().padStart(2, "0")}`;
    console.log(
      `${dayStr} | ${(chamber.name ?? chamber.id).padEnd(26)} | Clear: ${report.clearingAnglesCount.toString().padStart(3)}/720 (${(
        report.clearRate * 100
      )
        .toFixed(2)
        .padStart(5)}%) | Diff: ${report.difficulty.padEnd(10)} | Bounces: ${report.minBouncesToClear}`
    );
    return report;
  });

  const unwinnable = reports.filter((r) => r.clearingAnglesCount === 0);
  if (unwinnable.length > 0) {
    console.error(`\nERROR: Found ${unwinnable.length} unwinnable chambers!`);
    unwinnable.forEach((u) => console.error(` - ${u.name}`));
    throw new Error(`${unwinnable.length} chambers failed solvability check`);
  }

  const outDir = path.resolve("src/shared/chambers");
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const jsonPath = path.join(outDir, "30-days.json");
  fs.writeFileSync(jsonPath, JSON.stringify(DAILY_CHAMBERS, null, 2), "utf-8");
  console.log(`\nSuccessfully validated 30/30 chambers! Output written to: ${jsonPath}`);
  return reports;
}

if (process.argv[1]?.endsWith("generate30.ts") || process.argv[1]?.endsWith("generate30.js")) {
  runGenerator();
}
