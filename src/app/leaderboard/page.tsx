import { Suspense } from "react";
import { LeaderboardPage } from "@/components/leaderboard/LeaderboardPage";

export const metadata = {
  title: "Leaderboard — CIPHERAIL",
  description: "Weekly and monthly standings for CIPHERAIL players, ranked by points earned.",
};

export default function LeaderboardRoute() {
  return (
    <Suspense
      fallback={<div className="mx-auto max-w-[1100px] px-4 py-16 text-sm text-slate-500">Loading leaderboard…</div>}
    >
      <LeaderboardPage />
    </Suspense>
  );
}
