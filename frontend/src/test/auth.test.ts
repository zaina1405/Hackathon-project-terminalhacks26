import { describe, expect, it } from "vitest";
import { validateSignIn, validateSignUp } from "@/lib/auth";

describe("sign-up rules", () => {
  it("accepts a name, valid email and 8+ char password with a number", () => {
    expect(validateSignUp({ name: "Zain", email: "z@x.com", password: "quack1234" })).toEqual({});
  });
  it("requires a name", () => {
    expect(validateSignUp({ name: " ", email: "z@x.com", password: "quack1234" }).name).toBeDefined();
  });
  it("rejects an invalid email", () => {
    expect(validateSignUp({ name: "Z", email: "nope", password: "quack1234" }).email).toBeDefined();
  });
  it("rejects passwords shorter than 8", () => {
    expect(validateSignUp({ name: "Z", email: "z@x.com", password: "ab1" }).password).toBeDefined();
  });
  it("rejects passwords without a number", () => {
    expect(validateSignUp({ name: "Z", email: "z@x.com", password: "quackquack" }).password).toBeDefined();
  });
});

describe("log-in rules", () => {
  it("requires a password", () => {
    expect(validateSignIn({ email: "z@x.com", password: "" }).password).toBeDefined();
  });
});

import { safeRedirect } from "@/components/app/AuthForm";
describe("post-login redirect", () => {
  it("keeps same-site paths", () => expect(safeRedirect("/teach/abc")).toBe("/teach/abc"));
  it("blocks other sites", () => {
    expect(safeRedirect("//evil.com")).toBe("/app");
    expect(safeRedirect("https://evil.com")).toBe("/app");
  });
});

import { getUser, startGuest } from "@/lib/auth";
describe("guest demo", () => {
  it("lets someone in without an account", () => {
    localStorage.clear();
    expect(getUser()).toBeNull();
    startGuest();
    expect(getUser()?.guest).toBe(true);
  });
});
