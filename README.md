# Deja — Actionable Screenshot Organizer

**Deja** is an AI-powered iOS screenshot companion that turns passive, forgotten screenshots into active, organized plans. Leveraging on-device media ingestion, AI-driven visual intelligence, and autonomous web-browsing agents, Deja automatically indexes your screenshots, makes them semantically searchable, and performs real-world research on them—generating ticket links, calendar events, and curated itineraries directly from your images.

### The Problem It Solves
Screenshots are where modern digital intentions go to die. We snap screenshots of concert posters, restaurant recommendations, travel destinations, or flight bookings, only for them to get buried forever under thousands of photos and memes. 

Traditional photo libraries treat screenshots as static, flat images with no context, making them impossible to search by meaning or act upon. **Deja solves this by unlocking the utility inside your screenshots:** it makes them instantly searchable via natural language and automatically does the manual work—like searching Google, checking ticket availability, or finding directions—on your behalf.

---

## Getting Started: Run iOS Locally

A short guide to building and running the Deja iOS app on your own machine.

## Built With (Hackathon Sponsors)

### InsForge — backend everything

InsForge is the entire backend. We use it agent-natively through `@insforge/sdk` (client) and `@insforge/cli` (provisioning + deploys):

- **Auth** — Google OAuth (`insforge.auth.signInWithOAuth('google', ...)`). The 15-min JWT it issues is verified inside every edge function via `client.auth.getCurrentUser()`.
- **Postgres + pgvector** — every screenshot's text embedding lands in a `vector(768)` column on the `screenshots` table. Semantic search is a Postgres RPC (`search_screenshots`) using the `<=>` cosine distance operator with a similarity threshold of 0.60. Plans + cached research results live in their own tables.
- **Storage** — public `thumbnails` bucket. The `analyze` edge function uploads each screenshot's JPEG there and writes the resulting public URL onto the row.
- **Edge Functions (Deno)** — `analyze`, `search`, `research`, `cluster`. Deployed with `npx @insforge/cli functions deploy <slug> --file functions/<slug>/index.ts`. All four call the InsForge admin SDK with the auto-provisioned `API_KEY` secret.
- **Model Gateway (OpenRouter)** — bootstrapped with `npx @insforge/cli ai setup`, which writes `OPENROUTER_API_KEY` to `.env.local`. The `analyze` and `research` functions call OpenRouter directly so model spend is billed against InsForge credits instead of the developer's own provider keys. Vision = `google/gemini-2.5-flash`, embeddings = Gemini `gemini-embedding-001` at 768 dims.
- **Secrets** — `OPENROUTER_API_KEY`, `GEMINI_KEY`, `REPLICAS_API_KEY`, and the reserved `API_KEY`/`ANON_KEY`/`JWT_SECRET`/`INSFORGE_BASE_URL` are all stored as InsForge secrets and read inside the Deno functions via `Deno.env.get(...)`.
- **CLI-driven diagnosis** — `npx @insforge/cli logs function.logs` and `npx @insforge/cli db query "..."` were how we tuned the similarity threshold, hunted RPC overloads, and verified the analyze pipeline end-to-end without leaving the terminal.

### Replicas — autonomous research agent

Replicas powers the **research pipeline** that turns a saved screenshot into structured action cards. The deployed `functions/research/index.ts` calls Replicas first:

```ts
POST https://api.replicas.run/v1/agents/run
  Authorization: Bearer ${REPLICAS_API_KEY}
  body: { prompt, tools: ['browser', 'web_search'], timeout: 30000 }
```

The agent runs in its own browser VM with web access, so for an event screenshot it can actually visit Eventbrite / StubHub / Gametime and surface ticket URLs + venues; for a place screenshot it can pull named attractions and addresses. The animated "AGENT_RUN: ACTIVE_SESSION" terminal log in the UI (`app/(app)/research/[id].tsx`) — DISPATCH → CONNECT → NAVIGATE → SCRAPE → COMPILE → RESOLVED — reflects the real Replicas execution stages.

OpenRouter (Gemini 2.5 Flash) is wired as a **fallback** so the demo degrades gracefully if Replicas is rate-limited or unreachable. Card output schema is identical either way — the UI never needs to know which path produced the cards. `REPLICAS_API_KEY` is stored as an InsForge secret.

### lim.run — remote iOS build & demo

We use **Limrun** for the entire iOS build + preview surface so this project can be developed and demoed without an Xcode-equipped Mac:

- **Remote simulator + Xcode** via `lim ios create --xcode --reuse-if-exists` — spins up an iOS sim with Xcode attached in the cloud.
- **Native Debug builds** via `lim xcode build . --configuration Debug --upload "com.anonymous.deja/<branch>-debug.zip"` — the dev-client app gets compiled in the cloud, uploaded as a reusable asset, and installed on the remote sim.
- **Metro tunnel + dev-client URL** via `npx expo start --dev-client --tunnel` paired with `lim ios open-url "deja://expo-development-client/?url=<encoded-tunnel-url>"` — JS/TS edits hot-reload through the tunnel without rebuilding native code.
- **Shareable preview URLs** via `lim xcode build . --configuration Release --upload "..."` → `https://console.limrun.com/preview?asset=<name>&platform=ios` — anyone with the link gets a fresh simulator with the app pre-installed, no Mac required.

This is why the project can be reviewed end-to-end (sign-in, search, capture, research, calendar) from any device with a browser.

---

## Prerequisites

- **macOS** with Xcode installed (Xcode 26+ recommended)
- **Node.js 20+** (`node -v`)
- **CocoaPods** (installed automatically by `expo run:ios` if missing)
- **iOS Simulator** — any iPhone running iOS 18+ works; the project is set up for "iPhone 17 Pro"
- An InsForge project linked locally (see Backend section)

## 1. Install dependencies

```bash
cd deja
npm install
```

## 2. Environment variables

Create `.env` in the `deja/` directory with your InsForge URL and anon key:

```bash
EXPO_PUBLIC_INSFORGE_URL=https://<your-project>.us-east.insforge.app
EXPO_PUBLIC_INSFORGE_ANON_KEY=<your-anon-key>
```

Get these values from the InsForge dashboard or via the CLI:

```bash
npx @insforge/cli secrets get ANON_KEY      # anon key
cat .insforge/project.json | grep oss_host  # URL
```

## 3. Backend setup (one-time)

These InsForge resources need to exist for the app to work:

| Resource | Type | Required |
|----------|------|----------|
| `screenshots` table | Postgres | yes — stores analyzed screenshots + embeddings |
| `plans` table | Postgres | yes — clustered plans |
| `research_results` table | Postgres | yes — cached action cards |
| `search_screenshots` Postgres RPC | function | yes — vector search |
| `thumbnails` storage bucket | Storage (public) | yes — screenshot thumbnails |
| `analyze`, `search`, `research`, `cluster` edge functions | Functions | yes — deployed from `functions/` |
| `GEMINI_KEY` secret | Secret | yes (or `OPENROUTER_API_KEY` — see below) |
| `OPENROUTER_API_KEY` secret | Secret | yes — vision + research |

Deploy the edge functions from this repo:

```bash
npx @insforge/cli functions deploy analyze --file functions/analyze/index.ts
npx @insforge/cli functions deploy search   --file functions/search/index.ts
npx @insforge/cli functions deploy research --file functions/research/index.ts
npx @insforge/cli functions deploy cluster  --file functions/cluster/index.ts
```

Create the storage bucket if it doesn't exist:

```bash
npx @insforge/cli storage create-bucket thumbnails --public
```

## 4. Run on the iOS Simulator

First-time build (downloads pods, compiles native code — takes a few minutes):

```bash
npx expo run:ios --simulator "iPhone 17 Pro"
```

Substitute any other booted simulator name in place of `iPhone 17 Pro`. List available simulators with:

```bash
xcrun simctl list devices available | grep iPhone
```

Once the build finishes, the app installs and launches automatically. Metro starts in the same terminal.

## 5. Day-to-day development

After the first build, **JS/TS edits hot-reload through Metro** — no rebuild needed.

- **Reload JS:** press `r` in the Metro terminal (or `Cmd+R` in the simulator)
- **Dev menu:** `Cmd+D` in the simulator
- **DevTools (Network, Console):** press `j` in the Metro terminal

You only need to re-run `expo run:ios` when:

- You add or remove a **native module** (`expo-calendar`, `expo-linear-gradient`, etc.)
- You change `app.json` plugins, permissions, or the URL scheme
- You edit `Info.plist` or anything under `ios/`

## 6. Add seed photos to the simulator

The simulator starts with an empty Photos library. To test the screenshot pipeline, drag a few images from Finder onto the simulator window — iOS imports them into Photos automatically. Or:

```bash
xcrun simctl addmedia booted ~/Downloads/some-image.png
```

Open the app, type a query, press Enter — the app reads new photos, analyzes them via the `analyze` function, and shows matching results.

## 7. Sign in

Tap **CONTINUE_WITH_GOOGLE**, complete Google OAuth in Safari, get redirected back to the app via the `deja://` URL scheme.

The access token is valid for **15 minutes**; if you see `Request failed: unauthorized` after a while, sign out and sign back in.

## Troubleshooting

**"No such file or directory: …Info.plist"** — the iOS native folder is missing. Regenerate with `npx expo prebuild --clean` and try again.

**OAuth callback hangs in the browser** — make sure `deja` is registered in `ios/deja/Info.plist` under `CFBundleURLSchemes`. If you change `scheme` in `app.json`, rebuild with `expo run:ios`.

**`thumbnails` bucket not found** — run `npx @insforge/cli storage create-bucket thumbnails --public`.

**Gemini 429 / quota** — your Google AI Studio project may not be on the free tier. Either enable billing on the Google Cloud project, or switch to an OpenRouter model (already wired in `functions/analyze/index.ts`).

**"Unimplemented component: ExpoLinearGradient" (or similar)** — a native module was installed via npm but not linked into the binary. Run `npx expo run:ios --simulator "iPhone 17 Pro"` to rebuild.

**App stuck on a blank screen after sign-in** — the access token expired. Stop the app, kill Metro, restart with `r`, then sign in again.

## Project layout

```
deja/
├── app/                # Expo Router screens
│   ├── (auth)/login.tsx
│   ├── (app)/index.tsx          # home (search)
│   ├── (app)/screenshot/[id].tsx
│   ├── (app)/research/[id].tsx
│   └── (app)/plan/[id].tsx
├── components/         # ScreenshotGrid, ActionCard, etc.
├── functions/          # InsForge edge functions (Deno)
│   ├── analyze/        # vision + embedding pipeline
│   ├── search/         # vector search RPC wrapper
│   ├── research/       # action-card generation
│   └── cluster/        # plan clustering
├── hooks/              # useAuth, useSearch, useResearch, usePlans
├── lib/                # SDK client, types, screenshot helpers
└── ios/                # Generated native iOS project
```
