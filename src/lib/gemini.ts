import "server-only";

import { GoogleGenerativeAI, type Content } from "@google/generative-ai";
import { DEFAULT_SYSTEM_INSTRUCTION } from "./gemini-shared";

export { DEFAULT_SYSTEM_INSTRUCTION };

/** Override with GEMINI_MODEL in .env.local if Google renames a model. */
export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3-flash-preview";

export const QUIZ_SYSTEM_INSTRUCTION = `You are a quiz generator for a cybersecurity learning platform. You ONLY output valid JSON — no markdown fences, no commentary, no prose before or after the JSON.

Generate a multiple-choice knowledge check that is strictly about the given cybersecurity topic. Return a JSON object with this exact shape:
{
  "questions": [
    {
      "question": "string",
      "options": ["4 option strings"],
      "answer": 0,
      "explanation": "One or two sentences explaining why the answer is correct"
    }
  ]
}

Rules:
- Generate exactly the requested number of questions (3-5).
- Exactly 4 options per question. The answer index must be 0-3.
- Each explanation must teach something, not just restate the answer.
- If the topic is not a cybersecurity topic, return {"questions":[]}.
- Do not include markdown code fences.`;

function client(): GoogleGenerativeAI {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not configured.");
  return new GoogleGenerativeAI(key);
}

export async function generateChat(
  systemInstruction: string,
  history: Array<{ role: "user" | "model"; text: string }>,
  message: string,
  topicContext?: string
): Promise<string> {
  const model = client().getGenerativeModel({
    model: GEMINI_MODEL,
    systemInstruction,
    generationConfig: { temperature: 0.4, maxOutputTokens: 2048 },
  });

  const contents: Content[] = history
    .filter((h) => h.text?.trim())
    .slice(-16)
    .map((h) => ({ role: h.role, parts: [{ text: h.text }] }));

  const contextualMessage = topicContext
    ? `Current topic context: ${topicContext}\n\nStudent question: ${message}`
    : message;

  const result = await model.generateContent({
    contents: [...contents, { role: "user", parts: [{ text: contextualMessage }] }],
  });
  const text = result.response.text();
  if (!text) throw new Error("The AI returned an empty response.");
  return text;
}

export async function generateQuiz(
  topicTitle: string,
  studyGuideSummary: string,
  count = 4
): Promise<string> {
  const model = client().getGenerativeModel({
    model: GEMINI_MODEL,
    systemInstruction: QUIZ_SYSTEM_INSTRUCTION,
    generationConfig: { temperature: 0.2, maxOutputTokens: 4096, responseMimeType: "application/json" },
  });

  const prompt = `Topic: ${topicTitle}
Study notes (use as grounding material): ${studyGuideSummary.slice(0, 4000)}
Number of questions: ${count}`;

  const result = await model.generateContent(prompt);
  return result.response.text();
}
