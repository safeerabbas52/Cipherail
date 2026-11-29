"use client";

import { Megaphone, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { getSiteSettings, removeDoc, upsertDoc } from "@/lib/firestore";
import type { Announcement, Resource, ResourceType, SiteSettings } from "@/lib/types";
import { uid } from "@/lib/utils";
import { Notice, SectionHeader } from "./ui";

export function SettingsManager() {
  const { announcements, refreshAi } = useData();
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [text, setText] = useState("");
  const [notice, setNotice] = useState("");
  const flash = (m: string) => { setNotice(m); setTimeout(() => setNotice(""), 3500); };

  useEffect(() => {
    getSiteSettings().then(setSettings).catch(console.error);
  }, []);

  const saveSettings = async (next: SiteSettings) => {
    await upsertDoc("settings", { ...next, updatedAt: new Date().toISOString() });
    setSettings(next);
    refreshAi();
    flash("Site settings saved.");
  };

  const addAnnouncement = async () => {
    if (!text.trim()) return;
    const item: Announcement = {
      id: uid("ann"),
      text: text.trim(),
      active: true,
      createdAt: new Date().toISOString(),
    };
    await upsertDoc("announcements", item);
    setText("");
    flash("Announcement posted.");
  };

  if (!settings) return <p className="text-sm text-slate-400">Loading settings...</p>;

  return (
    <div>
      <SectionHeader title="Site Announcements & Minor Settings" description="Control the top banner, maintenance mode, header copy and community links." />
      {notice && <Notice kind="success">{notice}</Notice>}

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="panel space-y-4 p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">General settings</h3>
          <label className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-700">
            <span className="text-sm text-slate-700 dark:text-slate-200">
              <strong className="block">Maintenance mode</strong>
              <span className="text-xs text-slate-500">Show a warning banner to all visitors.</span>
            </span>
            <input type="checkbox" checked={settings.maintenanceMode} onChange={(e) => saveSettings({ ...settings, maintenanceMode: e.target.checked })} className="h-4 w-4" />
          </label>
          <label className="block">
            <span className="label">Roadmap header text</span>
            <textarea rows={3} className="input" value={settings.headerText} onChange={(e) => setSettings({ ...settings, headerText: e.target.value })} />
          </label>
          <label className="block">
            <span className="label">Header badge</span>
            <input className="input" value={settings.headerBadge} onChange={(e) => setSettings({ ...settings, headerBadge: e.target.value })} />
          </label>
          <button onClick={() => saveSettings(settings)} className="btn-primary">Save settings</button>
        </div>

        <div className="panel p-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Megaphone className="h-4 w-4 text-sky-500" /> Announcements
          </h3>
          <div className="mb-3 flex gap-2">
            <input className="input" placeholder="Announcement text..." value={text} onChange={(e) => setText(e.target.value)} />
            <button onClick={addAnnouncement} className="btn-primary shrink-0"><Plus className="h-4 w-4" /> Post</button>
          </div>
          <div className="space-y-2">
            {announcements.map((a) => (
              <div key={a.id} className="flex items-center gap-2 rounded-lg border border-slate-200 p-2.5 dark:border-slate-700">
                <input type="checkbox" checked={a.active} onChange={() => upsertDoc("announcements", { ...a, active: !a.active })} title="Active" />
                <span className="min-w-0 flex-1 truncate text-xs text-slate-700 dark:text-slate-200">{a.text}</span>
                <button onClick={() => removeDoc("announcements", a.id)} className="btn-ghost h-7 w-7 p-0 text-red-500"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            ))}
            {announcements.length === 0 && <p className="text-xs text-slate-400">No announcements posted.</p>}
          </div>
        </div>

        <div className="panel p-5 lg:col-span-2">
          <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">Community links</h3>
          <div className="space-y-2">
            {settings.communityLinks.map((link, i) => (
              <div key={link.id} className="grid gap-2 sm:grid-cols-[120px_1fr_1fr_auto]">
                <select className="input" value={link.type} onChange={(e) => {
                  const links = [...settings.communityLinks];
                  links[i] = { ...link, type: e.target.value as ResourceType };
                  setSettings({ ...settings, communityLinks: links });
                }}>
                  {(["article", "video", "docs", "lab"] as ResourceType[]).map((t) => <option key={t}>{t}</option>)}
                </select>
                <input className="input" value={link.title} onChange={(e) => {
                  const links = [...settings.communityLinks];
                  links[i] = { ...link, title: e.target.value };
                  setSettings({ ...settings, communityLinks: links });
                }} />
                <input className="input" value={link.url} onChange={(e) => {
                  const links = [...settings.communityLinks];
                  links[i] = { ...link, url: e.target.value };
                  setSettings({ ...settings, communityLinks: links });
                }} />
                <button onClick={() => setSettings({ ...settings, communityLinks: settings.communityLinks.filter((_, j) => j !== i) })} className="btn-ghost text-red-500"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <button onClick={() => setSettings({ ...settings, communityLinks: [...settings.communityLinks, { id: uid("link"), type: "article", title: "", url: "" } as Resource] })} className="btn-outline"><Plus className="h-4 w-4" /> Add link</button>
            <button onClick={() => saveSettings(settings)} className="btn-primary">Save community links</button>
          </div>
        </div>
      </div>
    </div>
  );
}
