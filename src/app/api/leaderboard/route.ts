import { NextRequest } from "next/server";
import { adminConfigured, adminDb } from "@/lib/firebase/admin";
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

  const range = req.nextUrl.searchParams.get("range") ?? "week";
  const since = sinceKey(range);
  const usersSnap = await adminDb.collection("users").limit(500).get();

  const rows: LeaderboardRow[] = await Promise.all(
    usersSnap.docs.map(async (doc) => {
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

      let points = data.totalPoints ?? 0;
      if (since) {
        const activity = await doc.ref.collection("activity").get();
        points = activity.docs.reduce((sum, day) => {
          if (day.id < since) return sum;
          return sum + Number((day.data() as { points?: number }).points ?? 0);
        }, 0);
      }

      return {
        uid: doc.id,
        displayName:
          data.displayName || data.email?.split("@")[0] || "Anonymous",
        photoURL: data.photoURL ?? null,
        points,
        rank: data.rank ?? "Script Kiddie",
        streak: data.streak ?? 0,
      };
    })
  );

  const leaderboard = rows
    .filter((row) => row.points > 0)
    .sort((a, b) => b.points - a.points || a.displayName.localeCompare(b.displayName))
    .slice(0, 50);

  return Response.json({ range, since, rows: leaderboard });
}
