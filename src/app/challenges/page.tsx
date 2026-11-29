import { Suspense } from "react";
import { ChallengesPage } from "@/components/challenges/ChallengesPage";

export default function ChallengesRoute() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1600px] px-4 py-8 text-sm text-slate-500 dark:text-slate-400">
          Loading CTF labs…
        </div>
      }
    >
      <ChallengesPage />
    </Suspense>
  );
}
