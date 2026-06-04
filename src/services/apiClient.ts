import Constants from "expo-constants";

import { auth } from "./connectionFireBase";

const DEFAULT_API_URL = "http://localhost:3000";

export function getApiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  const fromExtra = Constants.expoConfig?.extra?.apiUrl as string | undefined;
  return (fromEnv ?? fromExtra ?? DEFAULT_API_URL).replace(/\/$/, "");
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

async function parseResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const message =
      (data as { error?: string })?.error ??
      `Erro na requisição (${response.status})`;
    throw new Error(message);
  }

  return data as T;
}

export async function apiGet<T>(path: string, authRequired = false): Promise<T> {
  const headers = await getAuthHeaders();
  if (authRequired && !headers.Authorization) {
    throw new Error("Login necessário.");
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, { headers });
  return parseResponse<T>(response);
}

export async function apiPost<T>(
  path: string,
  body?: unknown,
  authRequired = false,
): Promise<T> {
  const headers = await getAuthHeaders();
  if (authRequired && !headers.Authorization) {
    throw new Error("Login necessário.");
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: "POST",
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return parseResponse<T>(response);
}

export async function apiPatch<T>(
  path: string,
  body: unknown,
  authRequired = true,
): Promise<T> {
  const headers = await getAuthHeaders();
  if (authRequired && !headers.Authorization) {
    throw new Error("Login necessário.");
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify(body),
  });
  return parseResponse<T>(response);
}

export async function apiDelete<T>(
  path: string,
  authRequired = true,
): Promise<T> {
  const headers = await getAuthHeaders();
  if (authRequired && !headers.Authorization) {
    throw new Error("Login necessário.");
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: "DELETE",
    headers,
  });
  return parseResponse<T>(response);
}
