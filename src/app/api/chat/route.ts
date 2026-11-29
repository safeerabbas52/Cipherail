import { NextRequest } from "next/server";
import { authenticate, consumeQuota, errorResponse } from "@/lib/api-auth";
import { adminDb } from "@/lib/firebase/admin";
import { DEFAULT_SYSTEM_INSTRUCTION, generateChat } from "@/lib/gemini";
import type { AiConfig } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { uid } = await authenticate(req);
    const body = (await req.json()) as {
      message?: string;
      history?: Array<{ role: "user" | "model"; text: string }>;
      topicTitle?: string;
      topicContext?: string;
    };
    const message = body.message?.trim();
    if (!message) return Response.json({ error: "Message is required." }, { status: 400 });

    const configSnap = await adminDb.collection("aiConfig").doc("singleton").get();
    const config = (configSnap.exists
      ? configSnap.data()
      : null) as AiConfig | null;
    const limit = config?.dailyMessageLimit ?? 30;
    const remaining = await consumeQuota(uid, "messages", limit);

    const text = await generateChat(
      config?.systemInstruction || DEFAULT_SYSTEM_INSTRUCTION,
      Array.isArray(body.history) ? body.history : [],
      message,
      body.topicTitle && body.topicContext
        ? `${body.topicTitle}: ${body.topicContext}`
        : body.topicTitle
    );

    return Response.json({ text, remaining });
  } catch (error) {
    return errorResponse(error);
  }
}
