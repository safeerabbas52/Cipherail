import type { Metadata } from "next";
import { DashboardPage } from "@/components/dashboard/DashboardPage";

export const metadata: Metadata = {
  title: "Dashboard — CIPHERAIL",
  description:
    "Track your points, streaks, rank progress, badges, activity and daily cyber briefings.",
};

export default function Dashboard() {
  return <DashboardPage />;
}
