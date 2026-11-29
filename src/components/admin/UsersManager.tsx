"use client";

import { Loader2, RefreshCw, Search, Shield, ShieldCheck, UserX } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { authedPost } from "@/lib/api-client";
import { auth } from "@/lib/firebase/client";
import type { UserProfile, UserRole } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
import { Notice, SectionHeader } from "./ui";

type AdminUser = UserProfile & { disabled: boolean };

export function UsersManager() {
  const { user: admin } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch("/api/admin/users", { headers: { Authorization: `Bearer ${token}` } });
      const data = (await res.json()) as { users?: AdminUser[]; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not load users.");
      setUsers(data.users ?? []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const changeRole = async (uid: string, role: UserRole) => {
    setBusyUid(uid);
    setNotice("");
    try {
      await authedPost("/api/admin/users", { uid, role });
      setNotice("Role updated. The user's access changes immediately.");
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyUid(null);
    }
  };

  const filtered = users.filter((u) =>
    `${u.displayName} ${u.email} ${u.role}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <SectionHeader
        title="User & Role Management"
        description="View all Firebase users, inspect progress, and promote, demote or suspend accounts."
        action={<button onClick={load} className="btn-outline"><RefreshCw className="h-4 w-4" /> Refresh</button>}
      />
      {error && <Notice kind="error">{error}</Notice>}
      {notice && <Notice kind="success">{notice}</Notice>}

      <div className="mb-4 flex items-center gap-2">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Search users..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <span className="chip bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{users.length} users</span>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-sky-500" /></div>
      ) : (
        <div className="space-y-2">
          {filtered.map((u) => (
            <div key={u.uid} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 text-sm font-bold text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                {(u.displayName || u.email || "?")[0].toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {u.displayName} {u.uid === admin?.uid && <span className="text-[10px] text-slate-400">(you)</span>}
                </p>
                <p className="truncate text-[11px] text-slate-500">{u.email}</p>
                <p className="mt-1 flex flex-wrap gap-2 text-[10px] text-slate-400">
                  <span>{u.rank}</span><span>·</span><span>{u.totalPoints} pts</span><span>·</span><span>🔥 {u.streak}d</span><span>·</span><span>joined {formatDate(u.createdAt)}</span>
                </p>
              </div>
              <span className={cn(
                "chip",
                u.role === "admin" ? "bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300"
                  : u.role === "suspended" ? "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              )}>
                {u.role === "admin" ? <ShieldCheck className="mr-1 h-3 w-3" /> : u.role === "suspended" ? <UserX className="mr-1 h-3 w-3" /> : <Shield className="mr-1 h-3 w-3" />}
                {u.role}
              </span>
              {busyUid === u.uid ? <Loader2 className="h-4 w-4 animate-spin text-slate-400" /> : (
                <div className="flex gap-1">
                  {u.role !== "admin" ? (
                    <button onClick={() => changeRole(u.uid, "admin")} disabled={u.uid === admin?.uid} className="btn-outline h-8 text-xs" title="Promote to admin">Promote</button>
                  ) : (
                    <button onClick={() => changeRole(u.uid, "user")} disabled={u.uid === admin?.uid} className="btn-outline h-8 text-xs" title="Demote to user">Demote</button>
                  )}
                  {u.role === "suspended" ? (
                    <button onClick={() => changeRole(u.uid, "user")} className="btn-outline h-8 text-xs">Restore</button>
                  ) : (
                    <button onClick={() => confirm(`Suspend ${u.displayName}? They will lose access immediately.`) && changeRole(u.uid, "suspended")} className="btn-ghost h-8 text-xs text-red-500">Suspend</button>
                  )}
                </div>
              )}
            </div>
          ))}
          {filtered.length === 0 && <p className="py-10 text-center text-sm text-slate-400">No users found.</p>}
        </div>
      )}
    </div>
  );
}
