import { useCallback } from "react";
import { DEFAULT_LOOK, getLook, setLook, useLook } from "./duck";

export function normalizeCompanionName(value: string): string {
  return value.trim().slice(0, 16);
}

export function applyCompanionName(value: string): boolean {
  const name = normalizeCompanionName(value);
  if (!name) return false;
  setLook({ name });
  return true;
}

export function getCompanionName(): string {
  return typeof window === "undefined" ? DEFAULT_LOOK.name : normalizeCompanionName(getLook().name) || DEFAULT_LOOK.name;
}

/** Replace mascot references only; never rewrite a learner's own notes or quotations. */
export function companionCopy(text: string, name = getCompanionName()): string {
  return text.replace(/\bSam\b/g, () => name);
}

export function useNameCopy() {
  const look = useLook();
  const name = normalizeCompanionName(look.name) || DEFAULT_LOOK.name;
  return useCallback((text: string) => companionCopy(text, name), [name]);
}