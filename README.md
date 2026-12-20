<p align="center">
  <img src="public/logo.png" alt="WorkoutNow logo" width="96" />
</p>

<h1 align="center">WorkoutNow</h1>

<p align="center">
  <strong>Build today's workout in three steps.</strong><br/>
  A free, open-source training app backed by published sports science. No account required.
</p>

<p align="center">
  <a href="https://workoutnow.vercel.app"><strong>Open the app</strong></a> ·
  <a href="#getting-started">Run it locally</a> ·
  <a href="#accounts-and-sync-optional">Accounts</a> ·
  <a href="#the-science">The science</a> ·
  <a href="#deployment">Deploy</a>
</p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-c4f032?style=flat-square" />
  <img alt="Next.js 14" src="https://img.shields.io/badge/Next.js-14-000?style=flat-square&logo=next.js" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white" />
  <img alt="Supabase (optional)" src="https://img.shields.io/badge/Supabase-optional-3ecf8e?style=flat-square&logo=supabase&logoColor=white" />
  <img alt="PWA" src="https://img.shields.io/badge/PWA-installable-5a0fc8?style=flat-square" />
</p>

<p align="center">
  <img src="docs/screenshots/desktop.jpg" alt="WorkoutNow on desktop: choosing equipment" width="880" />
</p>

<p align="center">
  <img src="docs/screenshots/equipment.jpg" alt="Step 1: equipment" width="160" />
  <img src="docs/screenshots/muscles.png" alt="Step 2: muscles on the body map" width="160" />
  <img src="docs/screenshots/workout.png" alt="Step 3: the generated workout" width="160" />
  <img src="docs/screenshots/cardio.png" alt="Zone 2 treadmill settings" width="160" />
  <img src="docs/screenshots/me.png" alt="Daily targets on the Me tab" width="160" />
</p>

---

## Contents

- [Why WorkoutNow](#why-workoutnow)
- [Features](#features)
- [Getting started](#getting-started)
- [Languages](#languages)
- [Accounts and sync (optional)](#accounts-and-sync-optional)
- [Deployment](#deployment)
- [The science](#the-science)
- [Architecture](#architecture)
- [Privacy](#privacy)
- [Contributing](#contributing)
- [License and credits](#license-and-credits)

## Why WorkoutNow

Most workout apps start with a sign-up wall, a subscription and a dashboard. WorkoutNow starts with your gym:

1. **Equipment.** Tell it what you have today.
2. **Muscles.** Tap what you want to train on the body map.
3. **Workout.** Get a balanced session you can start right away.

Everything else (cardio, splits, goals, logging) is there when you want it, and out of the way when you don't. Every number the app gives you, from rep ranges to treadmill incline, comes from a cited, published source.

## Features

### Train: three steps
- **10 equipment types:** bodyweight, dumbbells, barbell, kettlebell, cable, machines, bands, EZ bar, stability ball, bars and rings. Each tile shows how many exercises it unlocks. Presets: *No equipment*, *Home gym* and *Full gym*.
- **Interactive body map**, front and back, with a muscle list, live exercise counts and quick picks (Push, Pull, Legs, Upper, Lower, Full body).
- **Workout builder:** compound lifts first, large muscles before small, one movement per pattern. You can:
  - Switch the goal: Strength, Muscle or Endurance.
  - Change the number of exercises.
  - Shuffle the whole workout, swap any exercise, or pick from a list of alternatives.
- **654 exercises** with photos and step-by-step instructions.

### Workout session
- **Logging:** weight and reps for each set, with what you lifted last time shown alongside.
- **Rest timer:** starts automatically, with sound and vibration.
- **Live stats:** a kg/lb switch and a running volume total.
- **Survives a refresh.** An unfinished session is still there when you reload the page.
- **Finish summary:** new personal records and an energy estimate.

### Cardio by heart rate
- **Five heart-rate zones** from your age. Add your resting or measured max heart rate for more accurate zones.
- **Structured sessions:** Zone 2 base, Norwegian 4×4, threshold, tempo, sprint intervals, 20/10 and recovery. Each has a full-screen interval timer.
- **Machine settings for every block:**
  - Treadmill speed and incline, bike watts, rower stroke rate and damper.
  - Calculated from ACSM metabolic equations for your fitness level and body weight.
- **"To stay in this zone" cues** based on the talk test, plus a weekly minutes target.

### Plans and progress
- **Splits:** Full Body, Upper/Lower, Push/Pull/Legs, PPL + Upper/Lower, Chest-Back / Shoulders-Arms / Legs, and a body-part split. Follow one, and the Train tab shows **today's session** (or a rest day) with a one-tap build.
- **Me:**
  - Your goal (lose weight, build muscle, get stronger, endurance, health) and body stats.
  - Daily calorie and protein targets, and a weekly cardio target.
  - A recommended split.
  - A body-weight log with a 7-day trend, weekly rate and a pace check.
  - Personal bests (estimated 1RM).
- **Log:** 13 weeks of consistency, weekly volume, cardio minutes, full history and saved exercises.
- **PDF report:** your profile, targets, weight log, personal bests and every workout, generated on your device.

### App experience
- **Installable PWA** with a native-style tab bar, safe-area support and home-screen icons.
- **Light and dark themes**, a responsive layout from phones to wide screens, and accessible controls.
- **Optional accounts** (email and password, with password reset) that back up and sync your data across devices.

## Getting started

**Requirements:** Node.js 18.17 or newer, and npm.

```bash
git clone https://github.com/youssefsina/WorkoutNow.git
cd WorkoutNow
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No API keys, database or account are needed: without configuration the app runs fully in the browser.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server on port 3000 |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint (the build also type-checks) |
| `npm run data:exercises -- path/to/exercises.json` | Rebuild `src/data/exercises.json` from a free-exercise-db export |

## Languages

WorkoutNow ships in **English, French (Français) and Arabic (العربية)**. Pick a language from the globe menu in the header or on the *Me* page. The choice is stored in a cookie (`wn-lang`); first visits follow the browser's `Accept-Language`.

- Everything is translated: the interface, cardio zones and sessions, machine settings, splits, profile targets, error messages, and the exported PDF report.
- All 654 exercises have French and Arabic names and step-by-step instructions (`src/data/i18n/`), loaded only when that language is active. Logged workouts keep the English name and are shown translated by exercise id.
- Arabic is fully right-to-left (logical CSS properties, mirrored arrows, IBM Plex Sans Arabic and Noto Kufi Arabic fonts). Numbers stay in Western digits (0–9) next to units.
- The Arabic PDF embeds IBM Plex Sans Arabic (`public/fonts`) and shapes the text with jsPDF's Arabic support.

To add a language: copy `src/i18n/dict/en/` to a new folder, translate, register it in `src/i18n/config.ts` and `src/i18n/index.ts`, and add `names.xx.json` / `exercises.xx.json` under `src/data/i18n/`.

## Accounts and sync (optional)

Accounts let people back up their log and use it on several devices. They are entirely optional: the sign-in form only appears when the two environment variables below are set.

### What is synced

| Data | Synced | Where |
| --- | --- | --- |
| Strength and cardio sessions (every set, zone minutes) | Yes | `workout_sessions` and `session_exercises` |
| Saved exercises | Yes | `favorite_exercises` |
| Goal, weight and height | Yes | `users` |
| Body-weight log, other profile fields, settings | No, stays on the device | Browser storage |

Sessions recorded while signed out are uploaded the next time you sign in. Uploads are idempotent, so a retry never creates a duplicate.

### Setup

1. **Create a project** at [supabase.com](https://supabase.com). The free tier is enough.
2. **Create the schema.** Open *SQL Editor* and run [`supabase/schema.sql`](supabase/schema.sql). It creates:
   - the tables and indexes;
   - row-level security policies, so each user can only read and write their own rows;
   - a trigger that creates a profile row on sign-up.
3. **Add the keys.** Copy `.env.example` to `.env.local` and fill in:

   | Variable | Where to find it |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | *Project Settings → API* → Project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | *Project Settings → API Keys* → publishable key (`sb_publishable_…`) |

   The legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` works in place of the publishable key.

4. **Configure redirects.** In *Authentication → URL Configuration*:
   - Set the **Site URL** to your app's address, e.g. `https://your-app.vercel.app`.
   - Add `https://your-app.vercel.app/**` and `http://localhost:3000/**` to **Redirect URLs**.

   This sends confirmation and password-reset links back to the app.

5. Restart `npm run dev`. *Sign in* now appears in the header and on the *Me* tab.

**No server secrets are involved.** The browser talks to Supabase directly with the public key, and row-level security enforces access. Never add a `service_role` key or a database password to this app.

### Recommended for production
- Turn on **leaked-password protection** in Supabase's *Authentication* settings, if your plan offers it.
- Free Supabase projects pause after a week of inactivity. The included workflow, [`.github/workflows/keep-supabase-alive.yml`](.github/workflows/keep-supabase-alive.yml), pings the API daily. To use it, add the repository secrets `SUPABASE_URL` and `SUPABASE_ANON_KEY` under *GitHub → Settings → Secrets and variables → Actions*.

## Deployment

WorkoutNow is a standard Next.js app and deploys to any Node host. On **Vercel**:

1. Import the GitHub repository at [vercel.com/new](https://vercel.com/new). The framework preset is detected automatically.
2. *(Optional, for accounts)* Under *Settings → Environment Variables*, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `…_ANON_KEY`).
3. Deploy. Then add the production URL to Supabase's Site URL and Redirect URLs, as in step 4 above.

Every push to `main` triggers a new production deployment. Changing an environment variable needs a redeploy before it takes effect.

## The science

Every recommendation in the app comes from published guidance. The sources are cited in the code and in the interface.

| Area | Rule | Source |
| --- | --- | --- |
| Sets, reps and rest | Strength 4 × 4–6, 3 min rest · Muscle 3 × 8–15, 75–120 s · Endurance 2–3 × 15–20, 45–60 s | ACSM position stand on progression models (Ratamess et al., 2009); rest for hypertrophy (Schoenfeld et al., 2016) |
| Exercise order | Multi-joint before single-joint, large muscles before small | ACSM / NSCA |
| Split frequency and volume | ≥ 2× per muscle per week, ≥ 10 weekly sets per muscle | Schoenfeld et al., 2016 and 2017 |
| Max heart rate | 208 − 0.7 × age | Tanaka, Monahan & Seals, 2001 |
| Zones with resting HR | Heart-rate reserve | Karvonen et al., 1957 |
| Zone boundaries | 50–60 / 60–70 / 70–80 / 80–90 / 90–100 % | Edwards five-zone model |
| How a zone feels | Talk test | CDC; Persinger et al., 2004 |
| Weekly activity | 150–300 min moderate or 75–150 min vigorous, plus 2 strength days | WHO guidelines, Bull et al., 2020 |
| 4×4 intervals | 4 × 4 min at 90–95 % HRmax, 3 min active recovery | Helgerud et al., 2007 |
| Sprint intervals | 30 s all-out, 4 min recovery | Burgomaster et al., 2005 |
| 20/10 intervals | 8 × 20 s at ~170 % VO₂max, 10 s rest | Tabata et al., 1996 |
| Treadmill speed and incline, bike watts | Zone → %HR reserve ≈ %VO₂ reserve → ACSM walking, running and cycling equations, solved for speed, grade or power | ACSM's Guidelines, 11th ed., 2021; Swain & Leutholtz, 1997 |
| Treadmill running grade | 1 % matches the energy cost of running outdoors | Jones & Doust, 1996 |
| Heart-rate drift | HR rises at a fixed pace after ~20 min | Coyle & González-Alonso, 2001 |
| Daily calories | Mifflin–St Jeor × activity factor; −500 kcal to lose, +300 to gain, with 1,200 / 1,500 kcal floors | Mifflin et al., 1990; Donnelly et al., 2009; Iraki et al., 2019 |
| Weight-loss pace | 0.5–1 % of body weight per week | Helms et al., 2014 |
| Protein | 1.6–2.2 g/kg when building or keeping muscle, 1.2–1.6 g/kg otherwise | Morton et al., 2018; ACSM/AND/DC, 2016 |
| Estimated 1RM | Epley: weight × (1 + reps / 30) | Epley, 1985 |
| Strength-session energy | 3.5 MET | Compendium of Physical Activities |

> **Disclaimer.** WorkoutNow gives population-level estimates for healthy adults. It is not medical advice. Talk to a doctor before starting a new exercise or diet programme, especially if you are pregnant, have a medical condition, or have a history of disordered eating.

## Architecture

| Layer | Technology |
| --- | --- |
| Framework | Next.js 14 (App Router), React 18, TypeScript |
| Styling and motion | Tailwind CSS with CSS-variable design tokens, Framer Motion, Lucide icons, Inter / Inter Tight |
| State | Zustand, persisted to `localStorage` (local-first) |
| Accounts (optional) | Supabase Auth and Postgres, with row-level security |
| Reports | jsPDF, loaded on demand and run in the browser |
| Exercise data | [free-exercise-db](https://github.com/yuhonas/free-exercise-db), bundled as JSON; images served from jsDelivr |

### Project structure

```
src/
├─ app/                 Routes: / (Train), /cardio, /splits, /log, /me, /session
│  ├─ api/v1/           Public JSON API (catalog, generate, swap, health)
│  ├─ pwa/[size]/       Generated app icons; manifest.ts and apple-icon.tsx sit beside it
├─ components/          Body map, train steps, cardio runner, sheets, account and report UI
├─ lib/
│  ├─ generator.ts      Workout builder: slot allocation, movement de-duplication, push/pull balance
│  ├─ training.ts       Sets, reps and rest by goal
│  ├─ cardio.ts         Zones and structured sessions
│  ├─ machines.ts       ACSM equations → treadmill, bike and rower settings
│  ├─ profile.ts        Calories, protein, pace, BMI, split recommendation
│  ├─ progress.ts       Estimated 1RM and personal records
│  ├─ splits.ts         Weekly split templates
│  ├─ cloud.ts          Optional Supabase sync (browser → Postgres under RLS)
│  └─ report.ts         PDF report
├─ store/               Zustand stores: train, session, log (local-first + sync), auth
└─ data/exercises.json  654 exercises
supabase/schema.sql     Tables, policies and trigger for optional accounts
scripts/                Exercise data build script
```

### Public API

The app's own pages use these routes; they need no authentication.

| Route | Purpose |
| --- | --- |
| `GET /api/v1/catalog` | Equipment × muscle matrix used for the live counts |
| `POST /api/v1/workouts/generate` | Build a workout. Body: `{ "equipment": ["dumbbell"], "muscles": ["chest"], "goal": "muscle", "count": 6 }` |
| `POST /api/v1/workouts/swap` | Get one replacement exercise or a list of alternatives |
| `GET /api/v1/health` | Health check |

Account data never passes through these routes; see [`src/lib/cloud.ts`](src/lib/cloud.ts).

## Privacy

- **No account (default):** everything stays in your browser's storage. Nothing is sent to a server.
- **With an account:** synced data (see [What is synced](#what-is-synced)) is stored in the deployment's Supabase project. Only you can read it, as enforced by row-level security.
- **PDF reports** are generated on your device and never uploaded.
- **No analytics, ads or trackers** are included.

## Contributing

Contributions are welcome: bug reports, new exercises or splits, translations, accessibility fixes, and better science.

1. Fork the repository and create a branch: `git checkout -b feature/my-change`.
2. Make your change, then check it with `npm run lint` and `npm run build`.
3. Open a pull request that describes what changed and why. For anything that changes a recommendation, cite the source.

Please keep the core promise intact: the three-step flow stays front and centre, and nothing requires an account.

## License and credits

- **Code:** [MIT](LICENSE) © WorkoutNow contributors.
- **Exercise data and images:** [free-exercise-db](https://github.com/yuhonas/free-exercise-db) by yuhonas, released under the Unlicense (public domain).
- **Fonts:** Inter and Inter Tight by Rasmus Andersson, SIL Open Font License.
