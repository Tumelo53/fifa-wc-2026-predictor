import { useAuthStore } from "../store/authStore";

const BASE = "/api";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const { accessToken, refreshToken, setTokens, logout } = useAuthStore.getState();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  let res = await fetch(`${BASE}${path}`, { ...options, headers });

  if (res.status === 401 && refreshToken) {
    const refreshRes = await fetch(`${BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    if (refreshRes.ok) {
      const tokens = await refreshRes.json();
      setTokens(tokens.accessToken, tokens.refreshToken);
      headers.Authorization = `Bearer ${tokens.accessToken}`;
      res = await fetch(`${BASE}${path}`, { ...options, headers });
    } else {
      logout();
      throw new Error("Session expired");
    }
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }

  return res.json();
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: "POST", body: JSON.stringify(body) }),
};

// Client-side only auth for when the backend isn't available
export function localRegister(email: string, _password: string) {
  const id = `user-${Date.now()}`;
  const shareSlug = `share-${Date.now()}`;
  return {
    user: { id, email, shareSlug },
    accessToken: `local-token-${id}`,
    refreshToken: `local-refresh-${id}`,
  };
}

export function localLogin(email: string, _password: string) {
  const stored = localStorage.getItem("fifa-local-users");
  const users: Record<string, { id: string; shareSlug: string }> = stored ? JSON.parse(stored) : {};
  const existing = users[email];
  if (existing) {
    return {
      user: { id: existing.id, email, shareSlug: existing.shareSlug },
      accessToken: `local-token-${existing.id}`,
      refreshToken: `local-refresh-${existing.id}`,
    };
  }
  return localRegister(email, _password);
}

export function saveLocalUser(email: string, id: string, shareSlug: string) {
  const stored = localStorage.getItem("fifa-local-users");
  const users: Record<string, { id: string; shareSlug: string }> = stored ? JSON.parse(stored) : {};
  users[email] = { id, shareSlug };
  localStorage.setItem("fifa-local-users", JSON.stringify(users));
}
