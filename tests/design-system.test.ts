import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const tokens = readFileSync("src/app/design-tokens.css", "utf8");
const declarations = new Map(
  [...tokens.matchAll(/(--pp-[\w-]+):\s*([^;]+);/g)].map((match) => [
    match[1],
    match[2].trim(),
  ]),
);
function styles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? styles(join(directory, entry.name))
      : entry.name.endsWith(".css")
        ? [join(directory, entry.name)]
        : [],
  );
}
function channel(hex: string) {
  const n = parseInt(hex, 16) / 255;
  return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
}
function luminance(hex: string) {
  return [0.2126, 0.7152, 0.0722].reduce(
    (value, factor, index) =>
      value + factor * channel(hex.slice(1 + index * 2, 3 + index * 2)),
    0,
  );
}
function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((a, b) => b - a);
  return (x + 0.05) / (y + 0.05);
}

describe("Paris Pulse design foundations", () => {
  it("uses one four-pixel spacing scale and rem type scale", () => {
    for (const [name, value] of declarations) {
      if (name.startsWith("--pp-space-")) {
        const px = Number.parseInt(name.split("-").at(-1)!, 10);
        expect(px % 4, name).toBe(0);
        expect(Number.parseFloat(value) * 16, name).toBe(px);
        expect(value).toMatch(/rem$/);
      } else if (/^--pp-type-\d+$/.test(name)) {
        expect(Number.parseFloat(value) * 16, name).toBe(
          Number(name.split("-").at(-1)),
        );
      }
    }
    expect(declarations.get("--pp-target")).toBe("var(--pp-space-44)");
    expect(declarations.get("--pp-target-comfort")).toBe("var(--pp-space-48)");
    expect(declarations.get("--pp-text-body")).toBe("var(--pp-type-16)");
  });

  it("has no undefined design-token references in authored styles", () => {
    for (const file of styles("src")) {
      const source = readFileSync(file, "utf8");
      for (const match of source.matchAll(/var\((--pp-[\w-]+)/g)) {
        expect(declarations.has(match[1]), `${file}: ${match[1]}`).toBe(true);
      }
    }
  });

  it("keeps authored component gap, margin and padding on the shared scale", () => {
    // Structural legacy sidebar offsets and the centred banner's content width
    // are layout dimensions, not component whitespace.
    const allowed = new Set(["margin-left:240px", "margin-left:210px"]);
    for (const file of styles("src").filter(
      (file) => !file.endsWith("design-tokens.css"),
    )) {
      const source = readFileSync(file, "utf8").replace(
        /\/\*[\s\S]*?\*\//g,
        "",
      );
      const declarations = source.matchAll(
        /(?:^|[;{])\s*((?:margin|padding)(?:-[\w-]+)?|(?:row-|column-)?gap|scroll-(?:margin|padding)(?:-[\w-]+)?)\s*:\s*([^;{}]+)/gm,
      );
      for (const [, property, value] of declarations) {
        if (allowed.has(`${property}:${value.trim()}`)) continue;
        const checked = value.replace("100vw - 1200px", "100vw - 0");
        expect(
          checked.match(/(?:[1-9]\d*|\.\d+)(?:px|rem)\b/g) ?? [],
          `${file}: ${property}: ${value}`,
        ).toEqual([]);
      }
    }
  });

  it("meets contrast targets for the standard reading palette and controls", () => {
    for (const surface of [
      "--pp-paper",
      "--pp-card",
      "--pp-white",
      "--pp-tint",
    ]) {
      for (const foreground of [
        "--pp-ink",
        "--pp-ink-soft",
        "--pp-muted",
        "--pp-accent",
        "--pp-spot",
      ]) {
        expect(
          contrast(declarations.get(surface)!, declarations.get(foreground)!),
          `${foreground} on ${surface}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
      for (const boundary of ["--pp-focus", "--pp-control-border"]) {
        expect(
          contrast(declarations.get(surface)!, declarations.get(boundary)!),
          `${boundary} on ${surface}`,
        ).toBeGreaterThanOrEqual(3);
      }
    }
  });
});
