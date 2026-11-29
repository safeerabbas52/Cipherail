"use client";

import { Crown, Flame, Loader2, Medal, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { cn } from "@/lib/utils";

interface Row {
  uid: string;
  displayName: string;
  photoURL: string | null;
  points: number;
  rank: string;
  streak: number;
}

type Range = "week" | "month" | "all";

const ranges: Array<{ value: Range; label: string }> = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "all", label: "All time" },
];

const medalTone = [
  "from-amber-300 to-amber-500 text-amber-950",
  "from-slate-200 to-slate-400 text-slate-800",
  "from-orange-300 to-orange-500 text-orange-950",
];

export function LeaderboardPage() {
  const { user } = useAuth();
  const [range, setRange] = useState<Range>("all");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    fetch(`/api/leaderboard?range=${range}`)
      .then(async (res) => {
        const data = (await res.json()) as { rows?: Row[]; error?: string };
        if (!res.ok) throw new Error(data.error ?? "Could not load the leaderboard.");
        return data.rows ?? [];
      })
      .then((next) => {
        if (alive) setRows(next);
      })
      .catch((err: Error) => {
        if (alive) setError(err.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [range]);

  const podium = rows.slice(0, 3);
  const rest = rows.slice(3);

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6">
      <section className="panel mb-6 overflow-hidden p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="chip mb-3 bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
              <Trophy className="mr-1 h-3 w-3" /> Competition
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Leaderboard
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Points from completed topics, quizzes and captured flags.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {ranges.map((r) => (
              <button
                key={r.value}
                onClick={() => setRange(r.value)}
                className={cn("tab-pill", range === r.value && "tab-pill-active")}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {loading ? (
        <div className="panel flex items-center justify-center gap-2 p-16 text-sm text-slate-500 dark:text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading standings…
        </div>
      ) : error ? (
        <div className="panel p-10 text-center text-sm text-red-500">{error}</div>
      ) : rows.length === 0 ? (
        <div className="panel p-14 text-center">
          <Trophy className="mx-auto mb-3 h-8 w-8 text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-semibold text-slate-900 dark:text-white">No points in this period yet</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Complete a topic or capture a flag to claim the first spot.
          </p>
        </div>
      ) : (
        <>
          <div className="mb-5 grid gap-3 sm:grid-cols-3">
            {podium.map((row, index) => {
              const mine = user?.uid === row.uid;
              return (
                <div
                  key={row.uid}
                  className={cn(
                    "panel relative overflow-hidden p-5 text-center",
                    index === 0 && podium.length > 1 && "sm:-mt-2",
                    mine && "ring-1 ring-sky-400/50"
                  )}
                >
                  <span
                    className={cn(
                      "mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br text-base font-extrabold",
                      medalTone[index]
                    )}
                  >
                    {index === 0 ? <Crown className="h-5 w-5" /> : <Medal className="h-5 w-5" />}
                  </span>
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {row.displayName}
                    {mine && <span className="ml-1.5 text-[10px] font-bold uppercase text-sky-500">you</span>}
                  </p>
                  <p className="mt-0.5 text-[11px] uppercase tracking-wide text-slate-400">{row.rank}</p>
                  <p className="mt-3 text-2xl font-extrabold tabular-nums text-sky-500 dark:text-sky-300">
                    {row.points}
                    <span className="ml-1 text-[11px] font-semibold uppercase text-slate-400">pts</span>
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-400">
                    <Flame className="h-3 w-3 text-amber-500" /> {row.streak}d streak
                  </p>
                </div>
              );
            })}
          </div>

          {rest.length > 0 && (
            <div className="panel overflow-x-auto">
              <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/70 text-[11px] uppercase tracking-wide text-slate-400 dark:border-white/10">
                <tr>
                  <th className="px-4 py-3 font-semibold">#</th>
                  <th className="px-4 py-3 font-semibold">Player</th>
                  <th className="px-4 py-3 font-semibold">Rank</th>
                  <th className="hidden px-4 py-3 font-semibold sm:table-cell">Streak</th>
                  <th className="px-4 py-3 text-right font-semibold">Points</th>
                </tr>
              </thead>
              <tbody>
                {rest.map((row, index) => {
                  const position = index + 4;
                  const mine = user?.uid === row.uid;
                  return (
                    <tr
                      key={row.uid}
                      className={cn(
                        "border-b border-slate-100/80 last:border-0 dark:border-white/5",
                        mine && "bg-sky-500/5"
                      )}
                    >
                      <td className="px-4 py-3 tabular-nums text-slate-400">{position}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {row.photoURL ? (
                            <img src={row.photoURL} alt="" className="h-7 w-7 rounded-full" />
                          ) : (
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sky-500/15 text-[11px] font-bold text-sky-600 dark:text-sky-300">
                              {row.displayName[0]?.toUpperCase()}
                            </span>
                          )}
                          <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
                            {row.displayName}
                            {mine && <span className="ml-1.5 text-[10px] font-bold uppercase text-sky-500">you</span>}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{row.rank}</td>
                      <td className="hidden px-4 py-3 sm:table-cell">
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                          <Flame className="h-3.5 w-3.5 text-amber-500" /> {row.streak}d
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                        {row.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          )}
        </>
      )}
    </div>
  );
}
