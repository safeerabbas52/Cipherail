import { NextRequest } from "next/server";
import { authenticate, consumeQuota, errorResponse } from "@/lib/api-auth";
import { adminDb } from "@/lib/firebase/admin";
import { generateQuiz } from "@/lib/gemini";
import type { AiConfig, QuizQuestion, RoadmapNode } from "@/lib/types";
import { parseGeminiJson, stripMarkdown } from "@/lib/utils";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { uid } = await authenticate(req);
    const body = (await req.json()) as { topicId?: string; count?: number };
    if (!body.topicId) {
      return Response.json({ error: "topicId is required." }, { status: 400 });
    }

    const configSnap = await adminDb.collection("aiConfig").doc("singleton").get();
    const config = configSnap.exists ? (configSnap.data() as AiConfig) : null;

    const topicSnap = await adminDb.collection("roadmapNodes").doc(body.topicId).get();
    if (!topicSnap.exists) {
      return Response.json({ error: "Topic not found." }, { status: 404 });
    }
    const topic = topicSnap.data() as RoadmapNode;

    const limit = config?.dailyQuizLimit ?? 10;
    const remaining = await consumeQuota(uid, "quizzes", limit);

    const count = Math.min(5, Math.max(3, Number(body.count) || 4));
    const studySummary = [
      topic.summary,
      topic.studyGuide.overview,
      `Key concepts: ${topic.studyGuide.keyConcepts.join("; ")}`,
    ].join("\n");

    const raw = await generateQuiz(topic.title, studySummary, count);
    const parsed = parseGeminiJson<{ questions?: QuizQuestion[] }>(raw);
    const questions = (parsed.questions ?? [])
      .filter(
        (q) =>
          typeof q.question === "string" &&
          Array.isArray(q.options) &&
          q.options.length === 4 &&
          Number.isInteger(q.answer) &&
          q.answer >= 0 &&
          q.answer <= 3
      )
      .slice(0, count);

    if (questions.length === 0) {
      return Response.json(
        { error: "The AI could not generate a quiz for this topic. Please try again." },
        { status: 502 }
      );
    }

    return Response.json({
      questions: questions.map((q) => ({
        question: stripMarkdown(q.question),
        options: q.options.map((o) => stripMarkdown(o)),
        answer: q.answer,
        explanation: q.explanation ?? "Review this topic and try again.",
      })),
      remaining,
      topicTitle: topic.title,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
