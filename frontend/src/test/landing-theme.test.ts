import { beforeEach, expect, it } from "vitest";
import { getLandingDark, setLandingDark } from "@/lib/landing-theme";

beforeEach(() => localStorage.clear());

it("starts light when no homepage preference is saved", () => {
  expect(getLandingDark()).toBe(false);
});

it("saves both dark and light homepage selections", () => {
  setLandingDark(true);
  expect(localStorage.getItem("quackback.landingDark")).toBe("1");
  expect(getLandingDark()).toBe(true);
  setLandingDark(false);
  expect(getLandingDark()).toBe(false);
});

it("does not alter the app's saved theme or secret skin", () => {
  localStorage.setItem("quackback.theme", "duck");
  localStorage.setItem("quackback.settings", JSON.stringify({ kawaiiWebsite: true }));
  setLandingDark(true);
  expect(localStorage.getItem("quackback.theme")).toBe("duck");
  expect(localStorage.getItem("quackback.settings")).toBe(JSON.stringify({ kawaiiWebsite: true }));
});