import { NextRequest } from "next/server";
import { errorResponse, requireAdmin } from "@/lib/api-auth";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import type { UserProfile, UserRole } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin(req);
    const result: Array<UserProfile & { disabled: boolean }> = [];
    let pageToken: string | undefined;
    do {
      const list = await adminAuth.listUsers(1000, pageToken);
      const uids = list.users.map((u) => u.uid);
      const snapshots = await Promise.all(
        uids.map((id) => adminDb.collection("users").doc(id).get())
      );
      list.users.forEach((u, i) => {
        const snap = snapshots[i];
        const fallback: UserProfile = {
          uid: u.uid,
          email: u.email ?? "",
          displayName: u.displayName ?? u.email?.split("@")[0] ?? "Unknown",
          photoURL: u.photoURL ?? null,
          role: "user",
          createdAt: new Date(u.metadata.creationTime).toISOString(),
          lastActiveAt: new Date(u.metadata.lastSignInTime ?? u.metadata.creationTime).toISOString(),
          streak: 0,
          longestStreak: 0,
          lastStudyDate: null,
          rank: "Script Kiddie",
          badges: [],
          totalPoints: 0,
          onboarding: { completed: false, background: null, goal: null },
          aiUsage: { date: "", messages: 0, quizzes: 0 },
        };
        result.push({
          ...fallback,
          ...(snap.exists ? (snap.data() as UserProfile) : {}),
          disabled: u.disabled,
        });
      });
      pageToken = list.pageToken;
    } while (pageToken);

    return Response.json({ users: result });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const adminUid = await requireAdmin(req);
    const body = (await req.json()) as { uid?: string; role?: UserRole };
    if (!body.uid || !body.role || !["user", "admin", "suspended"].includes(body.role)) {
      return Response.json({ error: "Invalid request." }, { status: 400 });
    }
    if (body.uid === adminUid && body.role !== "admin") {
      return Response.json({ error: "You cannot change your own admin role." }, { status: 400 });
    }

    const ref = adminDb.collection("users").doc(body.uid);
    const snap = await ref.get();
    if (!snap.exists) return Response.json({ error: "User not found." }, { status: 404 });

    await ref.update({ role: body.role });
    await adminAuth.setCustomUserClaims(body.uid, {
      role: body.role === "admin" ? "admin" : "user",
    });
    await adminAuth.updateUser(body.uid, { disabled: body.role === "suspended" });

    return Response.json({ success: true, role: body.role });
  } catch (error) {
    return errorResponse(error);
  }
}
