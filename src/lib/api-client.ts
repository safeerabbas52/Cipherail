"use client";

import { auth } from "./firebase/client";

/**
 * POST to an authenticated API route with a fresh Firebase ID token.
 * A 401 triggers one forced token refresh and retry so an expired token does
 * not surface as a confusing error while the user is clearly signed in.
 */
export async function authedPost<T>(url: string, body: unknown): Promise<T> {
  const user = auth.currentUser;
  if (!user) throw new Error("You must be signed in to use this feature.");

  let token = await user.getIdToken(true);

  const send = async (idToken: string) =>
    fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(body),
    });

  let res = await send(token);
  if (res.status === 401) {
    // The cached token may be stale or from a previous project/session.
    token = await user.getIdToken(true);
    res = await send(token);
  }

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    if (res.status === 401) {
      throw new Error(
        "Your session could not be verified. Please sign out and sign in again."
      );
    }
    throw new Error(data.error ?? `Request failed (${res.status})`);
  }
  return data;
}
