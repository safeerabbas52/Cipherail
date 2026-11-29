/**
 * Seeds the `projects` Firestore collection from scripts/projects-seed.json.
 * Usage: node scripts/seed-projects.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

function readEnv() {
  const file = path.join(root, ".env.local");
  const env = {};
  if (fs.existsSync(file)) {
    for (const line of fs.readFileSync(file, "utf8").split("\n")) {
      const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (!match) continue;
      let value = match[2].trim();
      if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
      env[match[1]] = value.replace(/\\n/g, "\n");
    }
  }
  return env;
}

const env = readEnv();
const projectId = process.env.FIREBASE_PROJECT_ID ?? env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL ?? env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY ?? env.FIREBASE_PRIVATE_KEY;

if (!projectId || !clientEmail || !privateKey) {
  console.error("Missing FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY");
  process.exit(1);
}

const app = initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
const db = getFirestore(app);
const projects = JSON.parse(fs.readFileSync(path.join(here, "projects-seed.json"), "utf8"));

let written = 0;
for (const project of projects) {
  const { id, ...data } = project;
  await db.collection("projects").doc(id).set(data, { merge: true });
  written++;
}
console.log(`Seeded ${written} projects into Firestore.`);
process.exit(0);
