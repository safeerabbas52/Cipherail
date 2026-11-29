import "server-only";

import { NextRequest } from "next/server";
import { adminAuth, adminConfigured, adminDb } from "./firebase/admin";
import type { UserProfile } from "./types";
import { todayKey } from "./utils";

export async function authenticate(
  req: NextRequest
): Promise<{ uid: string; profile: UserProfile }> {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new ApiError("Missing authorization token.", 401);
  if (!adminConfigured) {
    throw new ApiError(
      "Admin SDK is not configured. Remove the placeholder FIREBASE_SERVICE_ACCOUNT_JSON or fill in FIREBASE_PRIVATE_KEY in .env.local.",
      500
    );
  }

  let decoded;
  try {
    decoded = await adminAuth.verifyIdToken(token);
  } catch (error) {
    const code = (error as { code?: string })?.code ?? "unknown";
    console.warn("[api-auth] ID token verification failed:", code);
    if (code === "auth/id-token-expired" || code === "auth/id-token-revoked") {
      throw new ApiError("Your session expired. Please sign out and sign in again.", 401);
    }
    if (code === "auth/project-id-mismatch" || code === "auth/argument-error") {
      throw new ApiError(
        "Firebase Admin credentials do not match the client project. Check .env.local.",
        401
      );
    }
    throw new ApiError("Invalid or expired token. Please sign in again.", 401);
  }

  const snap = await adminDb.collection("users").doc(decoded.uid).get();
  if (!snap.exists) throw new ApiError("User profile not found.", 403);
  const profile = snap.data() as UserProfile;
  if (profile.role === "suspended") throw new ApiError("This account is suspended.", 403);
  return { uid: decoded.uid, profile };
}

export async function requireAdmin(req: NextRequest): Promise<string> {
  const { uid, profile } = await authenticate(req);
  if (profile.role !== "admin") throw new ApiError("Administrator access required.", 403);
  return uid;
}

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

/**
 * Atomically consume one unit of a daily AI quota. Returns remaining count.
 * Resets the counter automatically when the UTC day changes.
 */
export async function consumeQuota(
  uid: string,
  kind: "messages" | "quizzes",
  limit: number
): Promise<number> {
  const ref = adminDb.collection("users").doc(uid);
  const today = todayKey();

  const remaining = await adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new ApiError("User profile not found.", 403);
    const profile = snap.data() as UserProfile;
    const usage = profile.aiUsage ?? { date: today, messages: 0, quizzes: 0 };
    const reset = usage.date !== today;
    const used = reset ? 0 : usage[kind];
    if (used >= limit) return -1;

    tx.update(ref, {
      aiUsage: {
        date: today,
        messages: reset ? 0 : usage.messages,
        quizzes: reset ? 0 : usage.quizzes,
        [kind]: used + 1,
      },
    });
    return Math.max(0, limit - used - 1);
  });

  if (remaining < 0) {
    throw new ApiError(
      kind === "messages"
        ? "Daily AI message limit reached. Try again tomorrow."
        : "Daily quiz limit reached. Try again tomorrow.",
      429
    );
  }
  return remaining;
}

export function errorResponse(error: unknown) {
  if (error instanceof ApiError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  const status = (error as { status?: number })?.status;
  const message = error instanceof Error ? error.message : "";
  // @google/generative-ai errors only carry the HTTP status in the message,
  // e.g. "[403 Forbidden] ... free tier is not available for this project".
  if (status === 403 || /\[403|free tier is not available|billing/i.test(message)) {
    return Response.json(
      {
        error:
          "Gemini rejected the request: this Google Cloud project has no Gemini free tier. Enable billing or use an API key from another project.",
      },
      { status: 502 }
    );
  }
  if (status === 404 || /\[404|is not found|not supported for generateContent/i.test(message)) {
    return Response.json(
      { error: "Gemini model is not available for this API key. Check the model name and key." },
      { status: 502 }
    );
  }
  console.error("[api]", error);
  return Response.json({ error: "An unexpected server error occurred." }, { status: 500 });
}
