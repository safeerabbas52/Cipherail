/**
 * Deploys firestore.rules to the Firebase project using the service account
 * credentials in .env.local (no Firebase CLI required).
 *
 * Usage: node scripts/deploy-rules.mjs
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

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
  console.error("Missing Firebase service account credentials in .env.local");
  process.exit(1);
}

function base64url(input) {
  return Buffer.from(input).toString("base64url");
}

async function accessToken() {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64url(
    JSON.stringify({
      iss: clientEmail,
      scope: "https://www.googleapis.com/auth/cloud-platform https://www.googleapis.com/auth/firebase",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })
  );
  const signature = crypto
    .createSign("RSA-SHA256")
    .update(`${header}.${payload}`)
    .sign(privateKey)
    .toString("base64url");
  const assertion = `${header}.${payload}.${signature}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`Token exchange failed: ${JSON.stringify(json)}`);
  return json.access_token;
}

async function main() {
  const token = await accessToken();
  const auth = { authorization: `Bearer ${token}`, "content-type": "application/json" };
  const base = `https://firebaserules.googleapis.com/v1/projects/${projectId}`;
  const content = fs.readFileSync(path.join(root, "firestore.rules"), "utf8");

  const createRes = await fetch(`${base}/rulesets`, {
    method: "POST",
    headers: auth,
    body: JSON.stringify({
      source: { files: [{ name: "firestore.rules", content }] },
    }),
  });
  const ruleset = await createRes.json();
  if (!createRes.ok) throw new Error(`Create ruleset failed: ${JSON.stringify(ruleset)}`);
  console.log("Created ruleset", ruleset.name);

  const releaseRes = await fetch(`${base}/releases/cloud.firestore`, {
    method: "PATCH",
    headers: auth,
    body: JSON.stringify({
      release: { name: `projects/${projectId}/releases/cloud.firestore`, rulesetName: ruleset.name },
    }),
  });
  const release = await releaseRes.json();
  if (!releaseRes.ok) throw new Error(`Update release failed: ${JSON.stringify(release)}`);
  console.log("Released ruleset to cloud.firestore:", release.rulesetName);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
