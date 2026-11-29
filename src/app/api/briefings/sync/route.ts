import { NextRequest } from "next/server";
import { errorResponse, requireAdmin } from "@/lib/api-auth";
import { adminConfigured, adminDb } from "@/lib/firebase/admin";
import type { Briefing } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CISA_KEV_URL =
  "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";

interface KevVulnerability {
  cveID: string;
  vendorProject?: string;
  product?: string;
  vulnerabilityName?: string;
  dateAdded?: string;
  shortDescription?: string;
  requiredAction?: string;
  knownRansomwareCampaignUse?: string;
}

const TOPIC_HINTS: Array<[RegExp, string]> = [
  [/\b(vpn|gateway|fortinet|ivanti|palo alto|pulse|citrix)\b/i, "vpn"],
  [/\b(dns|bind|domain name)\b/i, "dns"],
  [/\b(sql|database|postgres|mysql|mssql)\b/i, "sql injection"],
  [/\b(xss|cross-site|browser|chrome|firefox|webkit)\b/i, "xss"],
  [/\b(http|web|apache|nginx|iis|tomcat|php)\b/i, "http / https"],
  [/\b(ssh|openssh)\b/i, "ssh"],
  [/\b(windows|microsoft|active directory|kerberos|exchange)\b/i, "windows"],
  [/\b(linux|kernel|ubuntu|debian|sudo)\b/i, "linux"],
  [/\b(cloud|aws|azure|gcp|kubernetes|docker)\b/i, "cloud"],
  [/\b(buffer overflow|memory corruption|heap)\b/i, "buffer overflow"],
  [/\b(privilege escalation|elevation of privilege)\b/i, "privilege escalation"],
];

function inferSeverity(item: KevVulnerability): Briefing["severity"] {
  const text = `${item.vulnerabilityName ?? ""} ${item.shortDescription ?? ""}`;
  if (
    item.knownRansomwareCampaignUse === "Known" ||
    /\b(remote code execution|unauthenticated|authentication bypass|zero-day)\b/i.test(text)
  ) {
    return "Critical";
  }
  return "High";
}

async function syncBriefings() {
  if (!adminConfigured) {
    return Response.json({ error: "Admin SDK is not configured." }, { status: 500 });
  }

  const res = await fetch(CISA_KEV_URL, {
    headers: { "User-Agent": "CIPHERAIL-Briefing-Sync/1.0" },
    cache: "no-store",
  });
  if (!res.ok) {
    return Response.json(
      { error: `Failed to fetch CISA KEV feed (${res.status}).` },
      { status: 502 }
    );
  }

  const data = (await res.json()) as { vulnerabilities?: KevVulnerability[] };
  const list = Array.isArray(data.vulnerabilities) ? data.vulnerabilities : [];
  const latest = [...list]
    .sort((a, b) => (b.dateAdded ?? "").localeCompare(a.dateAdded ?? ""))
    .slice(0, 6);

  if (latest.length === 0) {
    return Response.json({ synced: 0 });
  }

  const nodesSnap = await adminDb.collection("roadmapNodes").select("title").get();
  const nodeByTitle = new Map<string, string>();
  nodesSnap.docs.forEach((doc) => {
    const title = (doc.data() as { title?: string }).title?.toLowerCase();
    if (title) nodeByTitle.set(title, doc.id);
  });

  const batch = adminDb.batch();
  for (const item of latest) {
    const text = `${item.vendorProject ?? ""} ${item.product ?? ""} ${item.vulnerabilityName ?? ""} ${item.shortDescription ?? ""}`;
    let linkedTopicId: string | null = null;
    for (const [pattern, titleKey] of TOPIC_HINTS) {
      if (pattern.test(text)) {
        linkedTopicId = nodeByTitle.get(titleKey) ?? null;
        if (linkedTopicId) break;
      }
    }

    const id = `brief-kev-${item.cveID}`;
    const briefing: Briefing = {
      id,
      title: item.vulnerabilityName || `${item.vendorProject ?? ""} ${item.product ?? ""} (${item.cveID})`.trim(),
      summary: item.shortDescription || item.requiredAction || "Actively exploited vulnerability listed in CISA KEV.",
      severity: inferSeverity(item),
      cve: item.cveID,
      url: `https://nvd.nist.gov/vuln/detail/${item.cveID}`,
      linkedTopicId,
      date: item.dateAdded ? new Date(`${item.dateAdded}T06:00:00Z`).toISOString() : new Date().toISOString(),
    };
    batch.set(adminDb.collection("briefings").doc(id), briefing, { merge: true });
  }
  await batch.commit();

  return Response.json({ synced: latest.length, source: "CISA KEV" });
}

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${cronSecret}`) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
  }
  try {
    return await syncBriefings();
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin(req);
    return await syncBriefings();
  } catch (error) {
    return errorResponse(error);
  }
}
