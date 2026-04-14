/** Normalize role strings from API/storage (trim, uppercase). */
export function normalizeRole(role: string | undefined | null): string {
  return (role ?? '').trim().toUpperCase();
}

/** Default landing path after login / when opening "Dashboard" for a role. */
export function homePathForRole(role: string | undefined | null): string {
  const r = normalizeRole(role);
  if (r === 'CLIENT') return '/client-home';
  if (r === 'AGENT') return '/agent-queue';
  if (r === 'ADMIN') return '/admin-governance';
  return '/';
}
