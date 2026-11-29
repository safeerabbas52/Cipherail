# CyberPath — Step-by-step setup guide

Follow these steps in order. Everything below targets the folder
`/home/safeer/Desktop/cybersecurity-roadmap/`.

---

## 1. Install dependencies

```bash
cd /home/safeer/Desktop/cybersecurity-roadmap
npm install
npm run typecheck
npm run build
```

The build succeeds without credentials (the app shows a configuration banner). Sign-in, data sync and AI need real keys.

---

## 2. Create a Firebase project

1. Go to <https://console.firebase.google.com/> → **Add project** (or use an existing one).
2. Enable **Google Analytics** if you like (optional; the measurement ID is optional in `.env.local`).
3. In the left sidebar, choose **Build → Authentication** → **Get started**.
4. On the **Sign-in method** tab, enable:
   - **Email/Password** → toggle **Enable** → Save.
   - **Google** → toggle **Enable**, choose a support email → Save.
5. Choose **Build → Firestore Database** → **Create database**.
   - Start in **production mode** (the rules you deploy in step 4 will govern access).
   - Pick a region and click **Enable**.

---

## 3. Get the web app config

1. In Firebase Console, click the **gear icon → Project settings**.
2. Under **Your apps**, click the **Web** icon (`</>`) and register an app (e.g. `CyberPath Web`).
3. Copy the `firebaseConfig` values.
4. Create your local environment file:

```bash
cp .env.example .env.local
```

5. Fill in the `NEXT_PUBLIC_FIREBASE_*` variables from the config object:

| `.env.local` key | `firebaseConfig` field |
| --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | `apiKey` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | `projectId` |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | `storageBucket` |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | `appId` |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | `measurementId` (optional) |

> These are client-side values and are safe to expose. Restart `npm run dev` after editing `.env.local`.

---

## 4. Deploy Firestore security rules

The rules live in `firestore.rules` at the project root. They enforce:

- users read/write only their own `progress`, `notes`, `activity`, `solvedChallenges`;
- users cannot escalate their own `role`;
- curriculum/challenge writes are admin-only;
- CTF flags are admin-only;
- suspended accounts cannot write.

Deploy them with the Firebase CLI:

```bash
npm install -g firebase-tools
firebase login
firebase use --add          # select your project, give it an alias like "default"
npx firebase deploy --only firestore:rules
```

(Alternatively, paste the contents of `firestore.rules` into Console → **Firestore Database → Rules** and click **Publish**.)

---

## 5. Get a Gemini API key

1. Go to <https://aistudio.google.com/app/apikey>.
2. Click **Create API key** (use your Google account / a Google Cloud project with the Generative Language API enabled).
3. Add it to `.env.local`:

```bash
GEMINI_API_KEY=AIzaSy...your_key_here...
```

The model used is `gemini-2.5-flash`. You can change it in `/admin → Gemini AI Controls` (and in `src/lib/gemini.ts` for the raw SDK call).

---

## 6. Set up Firebase Admin SDK (server-side)

The API routes use the Admin SDK to verify ID tokens, enforce AI quotas and verify CTF flags.

1. In Firebase Console → **Project settings → Service accounts**, click **Generate new private key**. A JSON file downloads.
2. Either:
   - **Recommended for local dev:** open the JSON, minify it to one line, and set it in `.env.local`:

     ```bash
     FIREBASE_SERVICE_ACCOUNT_JSON={"type":"service_account","project_id":"...","private_key":"-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n","client_email":"firebase-adminsdk-...","client_id":"...", ...}
     ```

     Keep the JSON on a single line and preserve the `\n` escapes inside `private_key`.

   - **Or** set the three individual variables:

     ```bash
     FIREBASE_PROJECT_ID=your-project
     FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
     FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
     ```

> Never prefix these with `NEXT_PUBLIC_` and never commit `.env.local`. `.gitignore` already excludes it.

---

## 7. Start the app and create your account

```bash
npm run dev
```

Open <http://localhost:3000>, click **Sign in → Create an account**, and register with Email/Password (or use Continue with Google).

---

## 8. Make the first user an admin

1. In Firebase Console → **Firestore Database → Data**, open the `users` collection.
2. Find the document whose ID equals your auth UID (you can see the UID under **Authentication → Users**).
3. Edit the `role` field from `"user"` to `"admin"` and save.
4. Refresh the app (sign out and back in if needed). The **Admin** link appears in the navbar.

> The Admin SDK also sets a matching custom claim (`role: "admin"`) whenever you change a role via `/admin → Users & Roles`, but the Firestore document is the source of truth for the security rules, so always edit it directly for the first admin.

---

## 9. Seed the curriculum

1. Open <http://localhost:3000/admin>.
2. On **Overview**, click **Seed default roadmap data**.
3. Wait for the success message. This writes:
   - The complete official roadmap.sh/cyber-security graph: 8 tracks and 338 topics, with the original study notes and curated links;
   - 345 connections forming the vertical flowchart;
   - 3 published CTF labs (with flags in the private `challengeFlags` collection);
   - 6 command cheatsheets;
   - 2 sample CVE briefings.
4. Go back to the roadmap (`/`) to see the populated canvas. Use **Personalize path** and the role-filter pills to highlight your track.

---

## 10. Verify everything works

| Check | Where |
| --- | --- |
| Sign in / sign out | Navbar profile menu |
| Roadmap nodes, drawers, status changes | `/` |
| Role filter & personalization | `/` controls and hero |
| Command palette | `Ctrl/Cmd + K` |
| AI chat & quiz | Bot button in navbar / drawer **Knowledge Check** tab |
| CTF flag submission | `/challenges` (try `flag{dns_r3c0n_m4st3r}` on DNS Detective) |
| Cheatsheet copy buttons | `/cheatsheets` |
| Streak, heatmap, badges | `/dashboard` |
| Admin CRUD + quotas | `/admin` |
| JSON backup/restore | `/admin → Backup & Restore` |

---

## Troubleshooting

- **`auth/invalid-api-key` at runtime** — `NEXT_PUBLIC_FIREBASE_API_KEY` is missing or wrong in `.env.local`. Restart the dev server after changing env files.
- **"Missing or insufficient permissions"** — deploy `firestore.rules` (step 4), or your account's `role` is not `admin` for admin actions.
- **AI returns 401/403** — `GEMINI_API_KEY` missing/invalid, or Firebase Admin SDK credentials are not set. Check the server console.
- **AI says the free tier is unavailable** — the Gemini API key's Google Cloud project needs billing enabled (or a different key with quota). This is returned clearly from `/api/chat` and `/api/quiz`.
- **AI says it cannot answer** — that is the guardrail working; ask a cybersecurity question.
- **"No roadmap data yet"** — click **Load official curriculum** on the roadmap; any signed-in user can load it when the database is empty, and admins can reseed at any time from `/admin`.
- **Quota reached (429)** — raise the limit in `/admin → Gemini AI Controls`; the counter resets at UTC midnight.
- **No roadmap data** — run the seed button in `/admin → Overview`.
- **Build works but no data** — expected without Firebase credentials; the UI shows a configuration banner.

---

## Production notes

- Set all environment variables in your hosting provider (Vercel/Cloud Run/etc.). `GEMINI_API_KEY` and the Admin SDK variables must remain server-only.
- Add your production domain to **Authentication → Settings → Authorized domains**.
- Deploy rules with `npm run deploy:rules` (requires Firebase CLI login and `firebase use <project>`).
- Take a JSON backup in `/admin → Backup & Restore` before bulk edits.
- Consider enabling Firebase App Check and rate limiting at the edge for the API routes in high-traffic deployments.
