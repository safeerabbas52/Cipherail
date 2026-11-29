/**
 * Promotes an existing CyberPath account to admin.
 *
 *   node scripts/make-admin.mjs you@example.com
 *
 * The account must have signed in at least once (so its users/{uid} document
 * exists). Uses the Firebase Admin credentials from .env.local.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(path.resolve("package.json"));
const { initializeApp, cert } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");

const envPath = path.resolve(".env.local");
const env = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "";
const get = (key) => {
  const match = env.match(new RegExp(`^${key}=(.*)$`, "m"));
  let value = match ? match[1].trim() : process.env[key] ?? "";
  if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
  return value.replace(/\\n/g, "\n");
};

const email = process.argv[2];
if (!email) {
  console.error("Usage: node scripts/make-admin.mjs you@example.com");
  process.exit(1);
}

const app = initializeApp({
  credential: cert({
    projectId: get("FIREBASE_PROJECT_ID"),
    clientEmail: get("FIREBASE_CLIENT_EMAIL"),
    privateKey: get("FIREBASE_PRIVATE_KEY"),
  }),
});

const auth = getAuth(app);
const db = getFirestore(app);

const user = await auth.getUserByEmail(email);
const ref = db.collection("users").doc(user.uid);
const snap = await ref.get();

if (!snap.exists) {
  console.error(
    `No profile document for ${email} (uid ${user.uid}). Sign in on the site once, then run this again.`
  );
  process.exit(1);
}

await ref.update({ role: "admin" });
console.log(`✅ ${email} (${user.uid}) is now an admin. Reload /admin.`);
process.exit(0);
