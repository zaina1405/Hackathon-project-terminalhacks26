import { describe, expect, it } from "vitest";
import { isUnlocked, levelFor, palettes, progressFrom } from "@/lib/duck";

describe("Sam's unlocks", () => {
  it("each finished session's score counts as XP; 100 XP per level", () => {
    expect(progressFrom([72, 72]).xp).toBe(144);
    expect(levelFor(0)).toBe(1);
    expect(levelFor(144)).toBe(2);
  });
  it("an item unlocks once you reach its level", () => {
    expect(isUnlocked({ id: "beanie", level: 2 }, progressFrom([50]))).toBe(false);
    expect(isUnlocked({ id: "beanie", level: 2 }, progressFrom([50, 60]))).toBe(true);
  });
  it("the gold medal needs a 90+ session", () => {
    expect(isUnlocked({ id: "medal", level: 99 }, progressFrom([89, 89, 89]))).toBe(false);
    expect(isUnlocked({ id: "medal", level: 99 }, progressFrom([91]))).toBe(true);
  });
  it("black feathers are level-locked until level 7, with the demo override preserved", () => {
    const black = palettes.find((palette) => palette.id === "black");
    expect(black).toBeDefined();
    if (!black) throw new Error("Black feather palette is missing");
    expect(black.level).toBe(7);
    expect(isUnlocked(black, progressFrom([100, 100, 100, 100, 100, 99]))).toBe(false);
    expect(isUnlocked(black, progressFrom([100, 100, 100, 100, 100, 100]))).toBe(true);
    expect(isUnlocked(black, progressFrom([]), true)).toBe(true);
  });
});
