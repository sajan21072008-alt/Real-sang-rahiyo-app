/** Usernames: 3–24 chars, lowercase letters, digits and underscores, with at least one underscore. */
export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/^@/, "");
}

export function usernameError(raw: string): string | null {
  const u = normalizeUsername(raw);
  if (u.length < 3 || u.length > 24) return "Use 3 to 24 characters";
  if (!/^[a-z0-9_]+$/.test(u)) return "Only letters, numbers and _ allowed";
  if (!u.includes("_")) return "Your username must include an underscore _";
  return null;
}
