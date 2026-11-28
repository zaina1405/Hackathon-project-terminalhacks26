import { beforeEach, expect, it } from "vitest";
import { getSettings, resetSettings, setSettings } from "@/lib/settings";
import { toggleAnimeOption } from "@/lib/easter-egg";

beforeEach(() => localStorage.clear());

it("defaults existing accounts to the normal website theme", () => {
  localStorage.setItem("quackback.settings", JSON.stringify({ mascot: "anime" }));
  expect(getSettings().kawaiiWebsite).toBe(false);
  expect(getSettings().mascot).toBe("anime");
});

it("persists the secret website theme independently of the mascot", () => {
  setSettings({ kawaiiWebsite: true });
  expect(JSON.parse(localStorage.getItem("quackback.settings") ?? "{}").kawaiiWebsite).toBe(true);
  expect(getSettings().mascot).toBe("duck");
  setSettings({ kawaiiWebsite: false });
  expect(getSettings().kawaiiWebsite).toBe(false);
});

it("keeps the website theme when five more clicks hide the secret controls", () => {
  toggleAnimeOption();
  setSettings({ kawaiiWebsite: true });
  toggleAnimeOption();
  expect(localStorage.getItem("quackback.animeUnlocked")).toBe("0");
  expect(getSettings().kawaiiWebsite).toBe(true);
});

it("restores the default website theme on settings reset", () => {
  setSettings({ kawaiiWebsite: true });
  resetSettings();
  expect(getSettings().kawaiiWebsite).toBe(false);
});