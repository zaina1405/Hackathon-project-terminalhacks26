import { beforeEach, describe, expect, it } from "vitest";
import { rapidClosetClicks, toggleAnimeOption } from "@/lib/easter-egg";

describe("secret mascot unlock", () => {
  beforeEach(() => localStorage.clear());
  it("shows the option after five rapid clicks and hides it after another five", () => {
    let clicks: number[] = [];
    for (let click = 0; click < 10; click++) {
      const result = rapidClosetClicks(clicks, click * 100);
      clicks = result.clicks;
      if (result.unlocked) {
        toggleAnimeOption();
        clicks = [];
      }
      expect(localStorage.getItem("quackback.animeUnlocked") === "1").toBe(click >= 4 && click < 9);
    }
  });
  it("can reveal a previously hidden option again", () => {
    expect(toggleAnimeOption()).toBe(true);
    expect(toggleAnimeOption()).toBe(false);
    expect(localStorage.getItem("quackback.animeUnlocked")).toBe("0");
    expect(toggleAnimeOption()).toBe(true);
    expect(localStorage.getItem("quackback.animeUnlocked")).toBe("1");
  });
  it("requires five rapid closet clicks, not four", () => {
    expect(rapidClosetClicks([0, 100, 200], 300).unlocked).toBe(false);
    expect(rapidClosetClicks([0, 100, 200, 300], 400).unlocked).toBe(true);
  });
  it("doesn't unlock from five slow clicks", () => {
    expect(rapidClosetClicks([0, 1000, 2000, 3000], 4000).unlocked).toBe(false);
  });
  it("forgets old clicks and accepts a new rapid sequence", () => {
    const result = rapidClosetClicks([0, 2000, 2100, 2200, 2300], 2400);
    expect(result.clicks).toHaveLength(5);
    expect(result.unlocked).toBe(true);
  });
});