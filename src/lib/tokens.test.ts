import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { tokens } from "../../design/tokens.mjs";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

describe("design tokens", () => {
  for (const [name, value] of Object.entries(tokens)) {
    it(`--color-${name} matches design/tokens.mjs`, () => {
      expect(css).toContain(`--color-${name}: ${value};`);
    });
  }
});
