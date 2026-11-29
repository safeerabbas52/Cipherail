import { NextRequest } from "next/server";
import { authenticate, errorResponse } from "@/lib/api-auth";
import { adminDb } from "@/lib/firebase/admin";
import { rankForPoints, todayKey } from "@/lib/utils";

export const runtime = "nodejs";

const normalize = (value: string) => value.trim().toLowerCase();

export async function POST(req: NextRequest) {
  try {
    const { uid, profile } = await authenticate(req);
    const body = (await req.json()) as { challengeId?: string; flag?: string };
    if (!body.challengeId || !body.flag) {
      return Response.json({ error: "Challenge and flag are required." }, { status: 400 });
    }

    const [challengeSnap, flagSnap, alreadySolved] = await Promise.all([
      adminDb.collection("challenges").doc(body.challengeId).get(),
      adminDb.collection("challengeFlags").doc(body.challengeId).get(),
      adminDb.collection("users").doc(uid).collection("solvedChallenges").doc(body.challengeId).get(),
    ]);

    if (!challengeSnap.exists) {
      return Response.json({ error: "Challenge not found." }, { status: 404 });
    }
    if (alreadySolved.exists) {
      return Response.json({ alreadySolved: true, correct: true, points: 0 });
    }

    const expected = (flagSnap.data() as { flag?: string } | undefined)?.flag ?? "";
    const correct = Boolean(expected) && normalize(body.flag) === normalize(expected);
    if (!correct) {
      return Response.json({ correct: false });
    }

    const challenge = challengeSnap.data() as { points?: number };
    const points = Number(challenge.points ?? 0);
    const today = todayKey();
    const batch = adminDb.batch();
    batch.set(
      adminDb.collection("users").doc(uid).collection("solvedChallenges").doc(body.challengeId),
      { id: body.challengeId, points, solvedAt: new Date().toISOString() }
    );
    batch.set(
      adminDb.collection("users").doc(uid).collection("activity").doc(today),
      {
        id: today,
        topicsDone: 0,
        quizzesTaken: 0,
        challengesSolved: 1,
        points,
      },
      { merge: true }
    );
    const totalPoints = (profile.totalPoints ?? 0) + points;
    const badges = new Set(profile.badges ?? []);
    badges.add("flag-hunter");
    batch.update(adminDb.collection("users").doc(uid), {
      totalPoints,
      rank: rankForPoints(totalPoints),
      badges: [...badges],
    });
    await batch.commit();

    return Response.json({ correct: true, points });
  } catch (error) {
    return errorResponse(error);
  }
}
