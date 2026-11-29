import { NextRequest } from "next/server";
import { adminAuth, adminConfigured, adminDb } from "@/lib/firebase/admin";
import { todayKey } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface LeaderboardRow {
  uid: string;
  displayName: string;
  photoURL: string | null;
  points: number;
  rank: string;
  streak: number;
}

function sinceKey(range: string): string | null {
  const now = new Date();
  if (range === "week") {
    const start = new Date(now);
    start.setUTCDate(start.getUTCDate() - 6);
    return todayKey(start);
  }
  if (range === "month") {
    return todayKey(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)));
  }
  return null;
}

export async function GET(req: NextRequest) {
  if (!adminConfigured) {
    return Response.json({ error: "Admin SDK is not configured." }, { status: 500 });
  }

  try {
    const range = req.nextUrl.searchParams.get("range") ?? "all";
    const since = sinceKey(range);

    const [usersSnap, authList, activitySnap] = await Promise.all([
      adminDb.collection("users").limit(500).get(),
      adminAuth.listUsers(500).catch(() => null),
      since ? adminDb.collectionGroup("activity").get().catch(() => null) : Promise.resolve(null),
    ]);

    const periodPoints = new Map<string, number>();
    if (since && activitySnap) {
      for (const dayDoc of activitySnap.docs) {
        if (dayDoc.id < since) continue;
        const userId = dayDoc.ref.parent.parent?.id;
        if (!userId) continue;
        const pts = Number((dayDoc.data() as { points?: number }).points ?? 0);
        periodPoints.set(userId, (periodPoints.get(userId) ?? 0) + pts);
      }
    }

    const rowMap = new Map<string, LeaderboardRow>();

    for (const doc of usersSnap.docs) {
      const data = doc.data() as {
        uid?: string;
        displayName?: string;
        email?: string;
        photoURL?: string | null;
        totalPoints?: number;
        rank?: string;
        streak?: number;
        role?: string;
      };
      if (data.role === "suspended") continue;

      const points = since
        ? periodPoints.get(doc.id) ?? 0
        : Number(data.totalPoints ?? 0);

      rowMap.set(doc.id, {
        uid: doc.id,
        displayName:
          data.displayName?.trim() || data.email?.split("@")[0] || "Anonymous",
        photoURL: data.photoURL ?? null,
        points,
        rank: data.rank ?? "Script Kiddie",
        streak: Number(data.streak ?? 0),
      });
    }

    if (authList) {
      for (const u of authList.users) {
        if (u.disabled || rowMap.has(u.uid)) continue;
        rowMap.set(u.uid, {
          uid: u.uid,
          displayName: u.displayName?.trim() || u.email?.split("@")[0] || "Anonymous",
          photoURL: u.photoURL ?? null,
          points: since ? periodPoints.get(u.uid) ?? 0 : 0,
          rank: "Script Kiddie",
          streak: 0,
        });
      }
    }

    const leaderboard = [...rowMap.values()]
      .sort((a, b) => b.points - a.points || a.displayName.localeCompare(b.displayName))
      .slice(0, 50);

    return Response.json(
      { range, since, rows: leaderboard },
      {
        headers: {
          "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30",
        },
      }
    );
  } catch (error) {
    console.error("[api/leaderboard]", error);
    return Response.json(
      { error: "Could not load leaderboard standings." },
      { status: 500 }
    );
  }
}
