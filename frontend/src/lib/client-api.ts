"use client";

// ==============================================================================
// APPELS AU BACKEND DEPUIS LE NAVIGATEUR
// Toujours via /backend/... (même adresse que le site, relayé vers l'API par Vercel).
// ==============================================================================

export class ApiError extends Error {
  status: number;
  code?: string;
  fieldErrors?: Record<string, string>;
  constructor(message: string, status: number, code?: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

/** true si le backend n'est pas branché (site sans API) : on bascule alors en mode local */
export const isNoBackend = (e: unknown) => e instanceof ApiError && e.code === "NO_BACKEND";

export async function apiFetch<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/backend${path}`, {
      method: options.method ?? "GET",
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
        "x-toon-client": "1",
        ...(options.body !== undefined && { "Content-Type": "application/json" }),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: AbortSignal.timeout(75000),
    });
  } catch {
    throw new ApiError("Connexion impossible. Vérifiez votre connexion internet puis réessayez.", 0, "NETWORK");
  }
  const json = await res.json().catch(() => null);
  // Pas de JSON = pas de backend derrière /backend (page 404 du site)
  if (!json) throw new ApiError("Service indisponible pour le moment.", res.status, res.status === 404 ? "NO_BACKEND" : "BAD_RESPONSE");
  if (!res.ok || !json.success) throw new ApiError(json.message ?? "Une erreur est survenue", res.status, json.code, json.fieldErrors);
  return json.data as T;
}

export const errorMessage = (e: unknown, fallback = "Une erreur est survenue") =>
  e instanceof ApiError ? (e.fieldErrors ? Object.values(e.fieldErrors)[0] : e.message) : fallback;
