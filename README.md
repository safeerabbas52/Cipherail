# CyberPath — Cyber Security Interactive Roadmap

An all-in-one, production-ready cyber security career roadmap inspired by roadmap.sh/cyber-security. Built with Next.js 15 (App Router), TypeScript, Tailwind CSS, Firebase (Auth + Firestore), React Flow and the Google Gemini API.

> **Ethical use only.** All offensive material is framed for authorized labs and exams. The built-in AI tutor is strictly guardrailed to security topics.

## Features

- **Official roadmap.sh curriculum** — the complete 2026 Cyber Security Expert graph (8 tracks, 338 topics, 345 connections) imported from roadmap.sh and its per-topic markdown notes, with a one-click loader.
- **Interactive roadmap canvas** — pan/zoom hierarchical flowchart with core, sub-topic and optional nodes, career-role overlays, status indicators and a mobile collapsible tree.
- **Topic drawers** — study guides with markdown, real-world context, key concepts, copyable CLI examples, curated resources, linked CTFs, and private autosaving notes.
- **Gemini AI Tutor** — collapsible sidebar with markdown/code rendering, topic-aware context, suggested questions and admin-configured daily quotas. Hard guardrails restrict it to cybersecurity.
- **AI knowledge checks** — `/api/quiz` generates 3–5 multiple-choice questions with explanations, grounded in the selected topic.
- **CTF challenges** — filterable labs with task checklists, staged hints, and server-side flag verification (`/api/flag`); flags never leave the admin-only collection.
- **Cheatsheets** — searchable Nmap, Linux PrivEsc, Burp/web payloads, Wireshark, Metasploit and PowerShell references with one-click copy.
- **Gamification** — streaks, GitHub-style activity heatmap, ranks, badges, points and a CVE briefing widget.
- **Global command palette** — `Ctrl/Cmd + K` fuzzy search across topics, commands, challenges and pages.
- **Super Admin Control Center** (`/admin`) — full CRUD for phases, nodes, tiers, role tags, edges, study guides, challenges, cheatsheets, briefings, reports, announcements, settings, users/roles, Gemini config, plus one-click seed and JSON backup/restore.
- **Light/dark mode** — system-aware initial theme, persisted in localStorage.
- **Guest access** — browse the roadmap, guides, cheatsheets and briefings; sign-in is prompted for progress, quizzes, flags, notes and AI.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 15 App Router, React 19, TypeScript |
| Styling | Tailwind CSS 3 (`darkMode: 'class'`), Lucide icons |
| Canvas | React Flow (`@xyflow/react`) |
| Backend | Firebase Auth (email/password + Google), Cloud Firestore |
| Server | Firebase Admin SDK, Next.js API routes |
| AI | `@google/generative-ai` with `gemini-2.5-flash` |
| Markdown | `react-markdown` + `remark-gfm` |

## Quick start

See **[SETUP.md](./SETUP.md)** for the full walkthrough. Short version:

```bash
cd /home/safeer/Desktop/cybersecurity-roadmap
npm install
cp .env.example .env.local      # fill in Firebase + Gemini credentials
npm run dev                     # http://localhost:3000
```

Then, in Firebase Console:

1. Enable **Email/Password** and **Google** sign-in providers.
2. Create a Firestore database and deploy rules: `npx firebase deploy --only firestore:rules` (after `firebase login` + `firebase use <project-id>`).
3. Sign up in the app, then set `users/<your-uid>.role` to `"admin"` in Firestore.
4. Open `/admin` → **Overview** → **Seed default roadmap data**.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | TypeScript check |
| `npm run deploy:rules` | Deploy Firestore security rules |

## Project structure

```
src/
├── app/
│   ├── api/
│   │   ├── chat/route.ts          # Guardrailed Gemini tutor (quotas)
│   │   ├── quiz/route.ts          # Topic-grounded quiz generation
│   │   ├── flag/route.ts          # Authoritative CTF flag verification
│   │   └── admin/users/route.ts   # User listing + role management
│   ├── admin/page.tsx
│   ├── challenges/page.tsx
│   ├── cheatsheets/page.tsx
│   ├── dashboard/page.tsx
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── admin/                     # Admin Control Center modules
│   ├── ai/                        # Tutor panel + quiz UI
│   ├── challenges/                # CTF UI
│   ├── cheatsheets/               # Command reference UI
│   ├── dashboard/                 # Gamification UI
│   ├── layout/                    # Navbar, palette, modals, shell
│   ├── providers/                 # Theme, Auth, Data contexts
│   ├── roadmap/                   # Canvas, node card, drawer
│   └── ui/                        # Shared primitives
└── lib/
    ├── api-auth.ts                # ID-token verification + quota helpers
    ├── api-client.ts
    ├── firebase/                  # Client + Admin SDK setup
    ├── firestore.ts               # Typed data-access layer
    ├── gemini.ts                  # Gemini SDK calls (server-only)
    ├── gemini-shared.ts           # Client-safe default system prompt
    ├── seed.ts                    # 2026 curriculum, labs, cheatsheets
    ├── types.ts
    └── utils.ts
firestore.rules                    # Role-based security rules
firebase.json
.env.example
```

## Security notes

- Regular users can only read/write their own progress, notes, activity and solved challenges. Curriculum writes are admin-only.
- CTF flags live in `challengeFlags/{id}`, readable only by admins. Submission is verified server-side with the Admin SDK and the solve is recorded authoritatively, so clients cannot award themselves points.
- AI routes verify Firebase ID tokens on every request; daily quotas are consumed inside a Firestore transaction. Suspended accounts are rejected.
- The tutor's system instruction enforces domain restriction, out-of-scope refusal and authorized-lab-only explanations. It is editable in `/admin` → Gemini AI Controls.
- No payment gateway, PDF/image export, public profile pages or unrelated career tracks are included.
