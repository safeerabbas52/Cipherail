import { Suspense } from "react";
import { CheatsheetsPage } from "@/components/cheatsheets/CheatsheetsPage";

export const metadata = {
  title: "Command & Payload Cheatsheets | CIPHERAIL",
  description: "Browse free command, payload and filter cheatsheets for every phase of a security engagement.",
};

export default function Cheatsheets() {
  return (
    <Suspense fallback={<CheatsheetsFallback />}>
      <CheatsheetsPage />
    </Suspense>
  );
}

function CheatsheetsFallback() {
  return (
    <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6" aria-busy="true">
      <div className="mb-6 h-40 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]" />
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div className="hidden h-72 animate-pulse rounded-xl border border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-[#111827]" />
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]" />
      </div>
    </div>
  );
}
