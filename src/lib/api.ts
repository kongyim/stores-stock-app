import "server-only";

const BASE_URL = process.env.SURELOCK_API_BASE_URL;
const API_KEY = process.env.SURELOCK_API_KEY;

export async function apiRequest<T = unknown>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  if (!BASE_URL || !API_KEY) {
    throw new Error("Missing API configuration");
  }

  const url = `${BASE_URL.replace(/\/+$/, "")}/${endpoint.replace(/^\/+/, "")}`;
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  headers.set("Authorization", `Bearer ${API_KEY}`);

  const response = await fetch(url, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  try {
    return await response.json();
  } catch (error) {
    throw new Error("Invalid JSON response", {
      cause: error,
    });
  }
}
