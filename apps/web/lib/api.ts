"use client";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("waasw_token");
}

export function setToken(token: string) {
  localStorage.setItem("waasw_token", token);
}

export function clearToken() {
  localStorage.removeItem("waasw_token");
}

export async function api<T = any>(
  path: string,
  init: RequestInit & { json?: unknown } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    ...(init.headers as Record<string, string>),
  };
  const token = getToken();
  if (token) headers["authorization"] = `Bearer ${token}`;

  let body = init.body;
  if (init.json !== undefined) {
    headers["content-type"] = "application/json";
    body = JSON.stringify(init.json);
  }

  const res = await fetch(`${API_URL}${path}`, { ...init, headers, body });
  if (res.status === 401 && typeof window !== "undefined") {
    clearToken();
    if (!path.startsWith("/auth")) window.location.href = "/login";
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as any).error ?? `خطأ ${res.status}`);
  return data as T;
}

export async function uploadMedia(file: File): Promise<{ id: string; type: string; url: string }> {
  const fd = new FormData();
  fd.append("file", file);
  const token = getToken();
  const res = await fetch(`${API_URL}/media`, {
    method: "POST",
    headers: token ? { authorization: `Bearer ${token}` } : undefined,
    body: fd,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "فشل الرفع");
  return data;
}

export { API_URL };
