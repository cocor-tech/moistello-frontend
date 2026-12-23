import { describe, it, expect } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  calculateMainEntryChunkSize,
  checkBundleSize,
} from "../../tools/check-bundle-size.js";

function makeTempNextDir(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bundle-budget-"));
  const chunksDir = path.join(dir, "static", "chunks");
  fs.mkdirSync(chunksDir, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(chunksDir, name), content);
  }
  return dir;
}

describe("main entry chunk bundle-size budget (#939)", () => {
  it("measures the main entry chunk size", () => {
    const dir = makeTempNextDir({
      "webpack-runtime.js": "x".repeat(1024),
      "main-app.js": "y".repeat(2048),
      "page.js": "z".repeat(100),
    });
    expect(calculateMainEntryChunkSize(dir)).toBe(3072);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("fails the check when the main entry chunk exceeds its budget", () => {
    const dir = makeTempNextDir({
      "webpack-runtime.js": "x".repeat(1000),
      "main-app.js": "y".repeat(1000),
    });
    const result = checkBundleSize({
      nextDir: dir,
      config: { mainEntryBudget: 500, totalBudget: 100000, routes: {} },
    });
    expect(result.mainEntryPassed).toBe(false);
    expect(result.passed).toBe(false);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
