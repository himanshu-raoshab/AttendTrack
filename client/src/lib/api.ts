// Typed Fetch API layer. Base is "/api" (Vite proxy in dev) or VITE_API_URL + "/api" when the
// client is deployed on a different origin than the Express server.
import type { AuthResponse } from "./types";

const BASE = `${(import.meta.env.VITE_API_URL as string | undefined) ?? ""}/api`;

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, body: unknown) {
    const msg =
      body && typeof body === "object" && "message" in body && typeof body.message === "string"
        ? body.message
        : `Request failed with ${status}`;
    super(msg);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

// Short-lived JWT access token lives in memory only; the refresh token is an httpOnly cookie.
let accessToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};
export const setUnauthorizedHandler = (fn: (() => void) | null) => {
  onUnauthorized = fn;
};

let refreshing: Promise<AuthResponse | null> | null = null;

// Exchanges the refresh cookie for a new access token. Concurrent callers share one request.
export function refreshSession(): Promise<AuthResponse | null> {
  if (!refreshing) {
    refreshing = fetch(`${BASE}/auth/refresh`, { method: "POST", credentials: "include" })
      .then(async (res) => (res.ok ? ((await res.json()) as AuthResponse) : null))
      .catch(() => null)
      .then((data) => {
        accessToken = data?.accessToken ?? null;
        return data;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

async function request<T>(method: string, path: string, body?: unknown, retry = true): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    credentials: "include",
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  // Access token expired -> refresh once and replay the request.
  if (res.status === 401 && retry && !path.startsWith("/auth/")) {
    const refreshed = await refreshSession();
    if (refreshed) return request<T>(method, path, body, false);
    onUnauthorized?.();
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => null);
    throw new ApiError(res.status, errBody);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const errorMessage = (err: unknown, fallback = "Something went wrong") =>
  err instanceof Error && err.message ? err.message : fallback;

export const apiGet = <T>(path: string) => request<T>("GET", path);
export const apiPost = <T>(path: string, body?: unknown) => request<T>("POST", path, body ?? {});
export const apiPut = <T>(path: string, body?: unknown) => request<T>("PUT", path, body ?? {});
export const apiPatch = <T>(path: string, body?: unknown) => request<T>("PATCH", path, body ?? {});
export const apiDelete = <T>(path: string) => request<T>("DELETE", path);
