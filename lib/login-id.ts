export const ADMIN_USERNAME = "admin";

export function normalizeAdminUsername(value: string): string | null {
  const username = value.trim().toLowerCase();
  if (username === ADMIN_USERNAME) return ADMIN_USERNAME;
  return null;
}

export function looksLikeUsername(value: string): boolean {
  return /[a-zA-Z]/.test(value);
}
