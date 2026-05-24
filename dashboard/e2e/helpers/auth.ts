import { Page, request as playwrightRequest } from '@playwright/test';

type Role = 'ADMIN' | 'AGENT' | 'CLIENT';

const credsByRole: Record<Role, { usernameEnv: string; passwordEnv: string }> = {
  ADMIN: { usernameEnv: 'E2E_ADMIN_USER', passwordEnv: 'E2E_ADMIN_PASS' },
  AGENT: { usernameEnv: 'E2E_AGENT_USER', passwordEnv: 'E2E_AGENT_PASS' },
  CLIENT: { usernameEnv: 'E2E_CLIENT_USER', passwordEnv: 'E2E_CLIENT_PASS' },
};

export async function loginViaApiAndSeedStorage(page: Page, role: Role): Promise<boolean> {
  const cfg = credsByRole[role];
  const username = process.env[cfg.usernameEnv];
  const password = process.env[cfg.passwordEnv];
  const apiBase = process.env.E2E_API_BASE || 'http://localhost:18080';

  if (!username || !password) return false;

  const ctx = await playwrightRequest.newContext();
  const res = await ctx.post(`${apiBase}/api/auth/login`, {
    data: { username, password },
  });
  if (!res.ok()) {
    await ctx.dispose();
    return false;
  }
  const data = (await res.json()) as { token: string; username: string; role: string; operationsClientId?: number | null };
  await ctx.dispose();

  await page.addInitScript((authData) => {
    localStorage.setItem('port_logistics_token', authData.token);
    localStorage.setItem(
      'port_logistics_user',
      JSON.stringify({
        username: authData.username,
        role: authData.role,
        operationsClientId: authData.operationsClientId ?? null,
      })
    );
  }, data);
  return true;
}
