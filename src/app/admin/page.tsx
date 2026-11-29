import { Suspense } from "react";
import { AdminPage } from "@/components/admin/AdminPage";

export const metadata = { title: "Admin Control Center — CIPHERAIL" };

export default function AdminRoute() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-slate-400">Loading control center...</div>}>
      <AdminPage />
    </Suspense>
  );
}
