"use client";

import { signOut } from "next-auth/react";
import { toast } from "sonner";
import { clearKoraClientData } from "@/lib/utils";

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;

  constructor(message: string, status: number, fields?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields;
  }
}

let handling401 = false;

async function handleUnauthorized() {
  if (typeof window === "undefined" || handling401) return;
  handling401 = true;
  toast.error("Session expired, please sign in again");
  clearKoraClientData();
  const callbackUrl = encodeURIComponent(window.location.pathname + window.location.search);
  await signOut({ redirect: false });
  window.location.href = `/login?callbackUrl=${callbackUrl}`;
}

export interface ApiRequestOptions extends RequestInit {
  accessToken?: string;
  skipAuthRedirect?: boolean;
}

export async function apiFetch<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { accessToken, skipAuthRedirect, headers, ...rest } = options;
  const reqHeaders = new Headers(headers);

  if (rest.body && !(rest.body instanceof FormData) && !reqHeaders.has("Content-Type")) {
    reqHeaders.set("Content-Type", "application/json");
  }
  if (accessToken && !reqHeaders.has("Authorization")) {
    reqHeaders.set("Authorization", `Bearer ${accessToken}`);
  }

  let res: Response;
  try {
    res = await fetch(path, {
      ...rest,
      headers: reqHeaders,
      cache: rest.cache ?? "no-store",
    });
  } catch {
    throw new ApiError("You appear to be offline. Please check your connection.", 0);
  }

  if (res.status === 401 && !skipAuthRedirect) {
    await handleUnauthorized();
    throw new ApiError("Session expired, please sign in again", 401);
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    let fields: Record<string, string> | undefined;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
      if (data?.fields) fields = data.fields;
    } catch {
      // Non-JSON error body
    }
    throw new ApiError(message, res.status, fields);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}
