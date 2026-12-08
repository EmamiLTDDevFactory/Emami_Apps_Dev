// TODO: replace with OTP/SSO auth. Name-only entry is intentional for v1 —
// everything auth-related is isolated in this module so swapping in a real
// auth layer later doesn't require restructuring the rest of the app.

const STORAGE_KEY = "trinetra_user_name";

export function getStoredName(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(STORAGE_KEY);
}

export function storeName(name: string): void {
  window.localStorage.setItem(STORAGE_KEY, name);
}

export function clearName(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}
