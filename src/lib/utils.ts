import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { RANKS } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function todayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function uid(prefix = "id"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

export function rankForPoints(points: number): string {
  let rank: string = RANKS[0].name;
  for (const r of RANKS) {
    if (points >= r.minPoints) rank = r.name;
  }
  return rank;
}

export function pointsForRank(rank: string): number {
  return RANKS.find((r) => r.name === rank)?.minPoints ?? 0;
}

export function safeJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, "")
    .replace(/[#*`>_-]/g, "")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

export function truncate(text: string, max = 120): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** Generate an array of consecutive day keys ending today. */
export function lastNDays(n: number): string[] {
  const days: string[] = [];
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  for (let i = n - 1; i >= 0; i--) {
    const copy = new Date(d);
    copy.setUTCDate(copy.getUTCDate() - i);
    days.push(copy.toISOString().slice(0, 10));
  }
  return days;
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

/** Extract the topic name from a Gemini quiz response blob. */
export function parseGeminiJson<T>(text: string): T {
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(cleaned) as T;
}
