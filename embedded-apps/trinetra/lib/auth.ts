// Trinetra has no login of its own: reaching it at all is only valid because the Emami Apps hub
// already authenticated the visitor. Same-origin localStorage keys the hub's AuthContext writes on
// login — identical to every sibling embedded app's hubEmailLogin.ts (no shared package, so this
// is duplicated rather than imported).
const HUB_EMAIL_STORAGE_KEY = "emami_apps_user_email";
const HUB_TOKEN_STORAGE_KEY = "emami_apps_session_token";

function hubEmail(): string | null {
  if (typeof window === "undefined" || !window.localStorage) return null;
  try {
    return window.localStorage.getItem(HUB_EMAIL_STORAGE_KEY);
  } catch {
    return null;
  }
}

// The session token is what the hub clears on logout, so check it too — an email alone could be
// a stale localStorage leftover.
export function hasHubSession(): boolean {
  if (typeof window === "undefined" || !window.localStorage) return false;
  try {
    return Boolean(window.localStorage.getItem(HUB_TOKEN_STORAGE_KEY) && hubEmail());
  } catch {
    return false;
  }
}

// Title-cases the email's local part as a display name (rupam.roy@... -> "Rupam Roy"), the same
// fallback every sibling app and the hub's own backend use when no real name is known.
function nameFromEmail(email: string): string {
  const local = email.split("@")[0] || "";
  const name = local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ");
  return name || email;
}

// The signed-in hub user's display name, or null if there is no hub session.
export function getHubName(): string | null {
  if (!hasHubSession()) return null;
  const email = hubEmail();
  return email ? nameFromEmail(email) : null;
}

// No valid hub session -> send the visitor to the hub's own login at the site root.
export function redirectToHubLogin(): void {
  if (typeof window !== "undefined") window.location.href = "/";
}
