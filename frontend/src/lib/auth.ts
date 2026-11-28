// Front-end auth adapter. Today it's a demo that keeps accounts in this browser
// (localStorage). Replace signUp/signIn/signOut with calls to the real backend.
import { useEffect, useState } from "react";

export interface User { name: string; email: string; guest?: boolean }
interface StoredUser extends User { password: string }

const USERS = "qb:users";
const SESSION = "qb:session";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export type FieldErrors = Partial<Record<"name" | "email" | "password", string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateSignUp(v: { name: string; email: string; password: string }): FieldErrors {
  const e: FieldErrors = {};
  if (!v.name.trim()) e.name = "Tell Sam what to call you.";
  if (!EMAIL_RE.test(v.email.trim())) e.email = "Enter a valid email address.";
  if (v.password.length < 8) e.password = "Use at least 8 characters.";
  else if (!/[a-zA-Z]/.test(v.password) || !/\d/.test(v.password)) e.password = "Mix letters and at least one number.";
  return e;
}

export function validateSignIn(v: { email: string; password: string }): FieldErrors {
  const e: FieldErrors = {};
  if (!EMAIL_RE.test(v.email.trim())) e.email = "Enter a valid email address.";
  if (!v.password) e.password = "Enter your password.";
  return e;
}

function readUsers(): StoredUser[] {
  try { return JSON.parse(localStorage.getItem(USERS) ?? "[]") as StoredUser[]; } catch { return []; }
}

export function getUser(): User | null {
  if (typeof window === "undefined") return null;
  try { return JSON.parse(localStorage.getItem(SESSION) ?? "null") as User | null; } catch { return null; }
}

const wait = () => new Promise((r) => setTimeout(r, 500));

export async function signUp(v: { name: string; email: string; password: string }): Promise<User> {
  await wait();
  const email = v.email.trim().toLowerCase();
  const users = readUsers();
  if (users.some((u) => u.email === email)) throw new Error("An account with this email already exists. Try logging in.");
  const user = { name: v.name.trim(), email };
  localStorage.setItem(USERS, JSON.stringify([...users, { ...user, password: v.password }]));
  localStorage.setItem(SESSION, JSON.stringify(user));
  emit();
  return user;
}

export async function signIn(v: { email: string; password: string }): Promise<User> {
  await wait();
  const email = v.email.trim().toLowerCase();
  const found = readUsers().find((u) => u.email === email && u.password === v.password);
  if (!found) throw new Error("That email and password don't match.");
  const user = { name: found.name, email: found.email };
  localStorage.setItem(SESSION, JSON.stringify(user));
  emit();
  return user;
}

/** Try the app without an account. */
export function startGuest(): User {
  const user: User = { name: "Guest", email: "", guest: true };
  localStorage.setItem(SESSION, JSON.stringify(user));
  emit();
  return user;
}

export function signOut() {
  localStorage.removeItem(SESSION);
  emit();
}

/** undefined while checking (first render / SSR), then the user or null. */
export function useUser(): User | null | undefined {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    const update = () => setUser(getUser());
    update();
    listeners.add(update);
    window.addEventListener("storage", update);
    return () => { listeners.delete(update); window.removeEventListener("storage", update); };
  }, []);
  return user;
}
