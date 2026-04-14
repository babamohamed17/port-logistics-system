const API_BASE = '';
const TOKEN_KEY = 'port_logistics_token';
const USER_KEY = 'port_logistics_user';

export interface AuthUser {
  username: string;
  role: string;
  operationsClientId?: number | null;
}

export interface LoginResponse {
  token: string | null;
  username: string;
  role: string;
  pendingApproval?: boolean;
  operationsClientId?: number | null;
}

export interface UserListItem {
  id: number;
  username: string;
  role: string;
  approved: boolean;
  operationsClientId?: number | null;
}

export interface RoleChangeAuditItem {
  id: number;
  targetUserId: number;
  targetUsername: string;
  fromRole?: string;
  toRole: string;
  changedBy: string;
  changedAt: string;
}

export interface PagedResult<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface CreateUserRequest {
  username: string;
  password: string;
  role: string;
  operationsClientId?: number | null;
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function setStoredAuth(token: string, user: AuthUser): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearStoredAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || res.statusText || 'Login failed');
  }
  return data as LoginResponse;
}

function authHeaders(): Record<string, string> {
  const t = getStoredToken();
  return {
    'Content-Type': 'application/json',
    ...(t ? { Authorization: `Bearer ${t}` } : {}),
  };
}

export async function listUsers(): Promise<UserListItem[]> {
  const res = await fetch(`${API_BASE}/api/auth/admin/users`, {
    method: 'GET',
    headers: authHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || res.statusText || 'Failed to list users');
  return data as UserListItem[];
}

export async function createUser(req: CreateUserRequest): Promise<UserListItem> {
  const res = await fetch(`${API_BASE}/api/auth/admin/users`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(req),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || res.statusText || 'Failed to create user');
  return data as UserListItem;
}

export async function approveUser(id: number): Promise<UserListItem> {
  const res = await fetch(`${API_BASE}/api/auth/admin/users/${id}/approve`, {
    method: 'PATCH',
    headers: authHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || res.statusText || 'Failed to approve user');
  return data as UserListItem;
}

export interface UpdateUserRequest {
  role: string;
  newPassword?: string;
  operationsClientId?: number | null;
}

export async function updateUser(id: number, req: UpdateUserRequest): Promise<UserListItem> {
  const res = await fetch(`${API_BASE}/api/auth/admin/users/${id}`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify(req),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || res.statusText || 'Failed to update user');
  return data as UserListItem;
}

export async function listRoleChangeAudit(params?: { q?: string; page?: number; size?: number }): Promise<PagedResult<RoleChangeAuditItem>> {
  const sp = new URLSearchParams();
  if (params?.q) sp.set('q', params.q);
  sp.set('page', String(params?.page ?? 0));
  sp.set('size', String(params?.size ?? 20));
  const res = await fetch(`${API_BASE}/api/auth/admin/users/role-audit?${sp.toString()}`, {
    method: 'GET',
    headers: authHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || res.statusText || 'Failed to list role audit');
  return data as PagedResult<RoleChangeAuditItem>;
}

export async function listClientMappingIssues(params?: { q?: string; page?: number; size?: number }): Promise<PagedResult<UserListItem>> {
  const sp = new URLSearchParams();
  if (params?.q) sp.set('q', params.q);
  sp.set('page', String(params?.page ?? 0));
  sp.set('size', String(params?.size ?? 20));
  const res = await fetch(`${API_BASE}/api/auth/admin/users/mapping-issues?${sp.toString()}`, {
    method: 'GET',
    headers: authHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || res.statusText || 'Failed to list mapping issues');
  return data as PagedResult<UserListItem>;
}

export async function deleteUser(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}/api/auth/admin/users/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (res.status === 204) return;
  const data = await res.json().catch(() => ({}));
  throw new Error((data as { error?: string }).error || res.statusText || 'Failed to delete user');
}

export async function register(
  username: string,
  password: string,
  role?: string
): Promise<LoginResponse> {
  const res = await fetch(`${API_BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, role: role || 'AGENT' }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || res.statusText || 'Registration failed');
  }
  return data as LoginResponse;
}
