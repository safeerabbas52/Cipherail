import { NextRequest } from "next/server";
import { authenticate, errorResponse } from "@/lib/api-auth";
import { adminDb } from "@/lib/firebase/admin";
import {
  buildSeedBriefings,
  buildSeedChallenges,
  buildSeedCheatsheets,
  buildSeedEdges,
  buildSeedFlags,
  buildSeedNodes,
  buildSeedPhases,
} from "@/lib/seed";

export const runtime = "nodejs";

type Operation = {
  path: string[];
  data: Record<string, unknown>;
};

async function commitInChunks(operations: Operation[]) {
  for (let i = 0; i < operations.length; i += 400) {
    const batch = adminDb.batch();
    for (const op of operations.slice(i, i + 400)) {
      batch.set(adminDb.doc(op.path.join("/")), op.data);
    }
    await batch.commit();
  }
}

export async function POST(req: NextRequest) {
  try {
    const { profile } = await authenticate(req);
    const isAdmin = profile.role === "admin";

    if (!isAdmin) {
      const [phases, nodes] = await Promise.all([
        adminDb.collection("phases").limit(1).get(),
        adminDb.collection("roadmapNodes").limit(1).get(),
      ]);
      if (!phases.empty || !nodes.empty) {
        return Response.json(
          { error: "Curriculum already exists. Ask an admin to reseed it." },
          { status: 403 }
        );
      }
    }

    const phases = buildSeedPhases();
    const nodes = buildSeedNodes();
    const edges = buildSeedEdges();
    const cheatsheets = buildSeedCheatsheets();
    const challenges = buildSeedChallenges();
    const flags = buildSeedFlags();
    const briefings = buildSeedBriefings();

    const operations: Operation[] = [
      ...phases.map((item) => ({ path: ["phases", item.id], data: { ...item } })),
      ...nodes.map((item) => ({ path: ["roadmapNodes", item.id], data: { ...item } })),
      ...edges.map((item) => ({ path: ["roadmapEdges", item.id], data: { ...item } })),
      ...cheatsheets.map((item) => ({ path: ["cheatsheets", item.id], data: { ...item } })),
      ...challenges.map((item) => {
        const { flag: _flag, ...publicChallenge } = item;
        return { path: ["challenges", item.id], data: { ...publicChallenge } };
      }),
      ...challenges
        .filter((c) => flags[c.id])
        .map((c) => ({
          path: ["challengeFlags", c.id],
          data: { id: c.id, flag: flags[c.id] },
        })),
      ...briefings.map((item) => ({ path: ["briefings", item.id], data: { ...item } })),
    ];

    await commitInChunks(operations);

    return Response.json({
      success: true,
      source: "https://roadmap.sh/cyber-security",
      phases: phases.length,
      nodes: nodes.length,
      edges: edges.length,
      cheatsheets: cheatsheets.length,
      challenges: challenges.length,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
