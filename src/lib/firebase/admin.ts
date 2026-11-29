import "server-only";

import { cert, getApp, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { safeJson } from "@/lib/utils";

type AdminServiceAccount = Parameters<typeof cert>[0];

interface InlineServiceAccount {
  project_id?: string;
  private_key?: string;
  client_email?: string;
  projectId?: string;
  privateKey?: string;
  clientEmail?: string;
}

function toAdminServiceAccount(
  account: InlineServiceAccount
): AdminServiceAccount | undefined {
  const projectId = account.projectId ?? account.project_id;
  const clientEmail = account.clientEmail ?? account.client_email;
  const rawPrivateKey = account.privateKey ?? account.private_key;
  const privateKey = rawPrivateKey?.replace(/\\n/g, "\n");
  if (!projectId || !clientEmail || !privateKey) return undefined;
  return { projectId, clientEmail, privateKey };
}

function credentials(): AdminServiceAccount | undefined {
  const inline = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (inline && !inline.includes("...")) {
    const fromInline = toAdminServiceAccount(
      safeJson<InlineServiceAccount>(inline, {})
    );
    if (fromInline) return fromInline;
  }
  // Fall back to the individual variables (and ignore placeholder values).
  return toAdminServiceAccount({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.includes("...")
      ? undefined
      : process.env.FIREBASE_PRIVATE_KEY,
  });
}

const account = credentials();

export const adminApp: App = getApps().length
  ? getApp()
  : initializeApp(account ? { credential: cert(account) } : undefined);

export const adminConfigured = Boolean(account);

export const adminAuth: Auth = getAuth(adminApp);
export const adminDb: Firestore = getFirestore(adminApp);
