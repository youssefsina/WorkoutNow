<p align="center">
  <img src="logo.png" alt="WorkoutNow" width="88" />
</p>

<h1 align="center">WorkoutNow</h1>

<p align="center">
  <strong>Build today's workout in three steps.</strong><br/>
  Free, open source, no account needed. Pick your equipment, tap muscles on the body, train.
</p>

<p align="center">
  <a href="https://workout-now-rho.vercel.app">Live app</a> ·
  <a href="#run-it-locally">Run it locally</a> ·
  <a href="#the-science">The science</a>
</p>

---

## What it does

**Train: the three steps**
1. **Equipment.** Bodyweight, dumbbells, barbell, kettlebell, cable, machines, bands, EZ bar, stability ball, bars & rings. Each tile shows how many exercises it unlocks.
2. **Muscles.** An interactive front and back body map, a muscle list with live exercise counts, and quick picks (Push, Pull, Legs, Upper, Lower, Full body).
3. **Workout.** A balanced session: compound lifts first, big muscles before small ones, one movement per pattern. Switch goal (Strength / Muscle / Endurance), change length, swap or remove anything, or pick from a list of alternatives.

**Session.** Log weight and reps per set, see what you lifted last time, auto rest timer with sound and vibration, kg/lb switch, running volume. It survives a page refresh. Finishing shows new personal records and an energy estimate.

**Cardio.** Five heart-rate zones from your age (and optionally resting and max HR), structured sessions (Zone 2, Norwegian 4×4, threshold, tempo, sprint intervals, 20/10, recovery) with a full-screen interval timer, and a weekly target. Every session shows starting machine settings block by block: treadmill speed and incline, bike watts, rower stroke rate. A calorie estimate is shown when your weight is known.

**Me.** Optional profile: goal (lose weight, build muscle, get stronger, endurance, health), body stats, experience and training days. It gives daily calorie and protein targets, a weekly cardio target, a recommended split, a body-weight log with a 7-day trend and pace check, personal records (estimated 1RM), and a PDF report of everything (profile, targets, weight log, bests and full workout history), built on your device.

**Today.** Follow a split and the Train tab shows today's session (or a rest day) with one tap to build it.

**Splits.** Full Body, Upper/Lower, Push/Pull/Legs, PPL + Upper/Lower, Chest-Back/Shoulders-Arms/Legs and a body-part split. Tap any day and it becomes today's workout.

**Log.** Three months of consistency dots, weekly volume, cardio minutes, full history and saved exercises.

**Accounts are optional.** Everything is saved in your browser. If accounts are enabled, you can create an account (email and password, with password reset) on the Me tab. Signing in backs up your workouts, cardio, saved exercises and goal, and syncs them across devices. Sessions recorded while signed out are uploaded when you sign in.

## Run it locally

```bash
git clone https://github.com/youssefsina/WorkoutNow.git
cd WorkoutNow
npm install
npm run dev
```

Open http://localhost:3000. No API keys, no database, no account.

### Optional: accounts and sync

1. Create a free [Supabase](https://supabase.com) project.
2. Open its SQL editor and run [`supabase/schema.sql`](supabase/schema.sql). It creates the tables, row-level security policies and the sign-up trigger.
3. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key.
4. In Supabase → Authentication → URL Configuration, set the Site URL to your app's address and add it to the Redirect URLs, so confirmation and password-reset links come back to the app.

That's all: no server key and no database password. The browser talks to Supabase directly, and row-level security lets each user read and write only their own rows. Without these variables the sign-in form is hidden and the app runs fully local.

## The science

Every number in the app comes from published guidance. The sources are cited in the code and in the UI.

| Area | Rule | Source |
| --- | --- | --- |
| Sets, reps and rest | Strength 4 × 4–6, 3 min rest · Muscle 3 × 8–15, 75–120 s · Endurance 2–3 × 15–20, 45–60 s | ACSM position stand on progression models (Ratamess et al., 2009); longer rest for hypertrophy (Schoenfeld et al., 2016) |
| Exercise order | Multi-joint before single-joint, large muscles before small | ACSM / NSCA |
| Max heart rate | 208 − 0.7 × age | Tanaka, Monahan & Seals, 2001 |
| Zones with resting HR | Heart-rate reserve | Karvonen et al., 1957 |
| Zones | 50–60 / 60–70 / 70–80 / 80–90 / 90–100 % | Edwards five-zone model |
| Weekly cardio | 150–300 min moderate or 75–150 min vigorous, plus 2 strength days | WHO, Bull et al., 2020 |
| 4×4 intervals | 4 × 4 min at 90–95 % HRmax, 3 min active recovery | Helgerud et al., 2007 |
| Sprint intervals | 30 s all-out, 4 min recovery | Burgomaster et al., 2005 |
| Treadmill speed and incline, bike watts | Zone → %HR reserve ≈ %VO₂ reserve → ACSM walking, running and cycling equations, solved for speed, grade or power | ACSM's Guidelines, 11th ed. 2021; Swain & Leutholtz, 1997 |
| Treadmill running grade | 1 % to match outdoor energy cost | Jones & Doust, 1996 |
| How a zone feels | Talk test | CDC; Persinger et al., 2004 |
| Daily calories | Mifflin–St Jeor × activity factor; −500 kcal to lose, +300 to gain, with 1,200/1,500 kcal floors | Mifflin et al., 1990; Donnelly et al., 2009; Iraki et al., 2019 |
| Weight-loss pace | 0.5–1 % of body weight per week | Helms et al., 2014 |
| Protein | 1.6–2.2 g/kg when building or keeping muscle, 1.2–1.6 otherwise | Morton et al., 2018; ACSM/AND/DC 2016 |
| Estimated 1RM | Epley: w × (1 + reps/30) | Epley, 1985 |
| Strength-session energy | 3.5 MET | Compendium of Physical Activities |
| Heart-rate drift on long sessions | HR rises at a fixed pace after ~20 min | Coyle & González-Alonso, 2001 |
| Split frequency | ≥ 2× per muscle per week, ≥ 10 sets per muscle per week | Schoenfeld et al., 2016 and 2017 |

Not medical advice.

## How it's built

- **Next.js 14** (App Router), **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Zustand** (persisted to localStorage)
- **Exercises:** [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain), 654 strength exercises bundled in `src/data/exercises.json`, with images served from jsDelivr. Rebuild with `npm run data:exercises -- path/to/exercises.json`.
- **Generator:** `src/lib/generator.ts`. Slot allocation by muscle size, movement-family de-duplication, push/pull awareness, and a preference for loaded lifts when you have the equipment.
- **Optional sync:** Supabase Auth and Postgres, called from the browser (`src/lib/cloud.ts`) and protected by row-level security. Session details live in `workout_sessions.notes` as JSON; each exercise also gets a readable row in `session_exercises`. Uploads are idempotent (the app's session id is the row id).

```
src/
  app/            Train (/), session, cardio, splits, log, me, API routes
  components/     body map, exercise media and sheet, train steps, cardio runner
  lib/            muscles, training, cardio, machines, profile, progress, splits, generator, cloud, report (PDF)
supabase/
  schema.sql      tables and row-level security for optional accounts
  store/          train, session, log (local-first + sync), auth
  data/           exercises.json
```

### API

| Route | Auth | Purpose |
| --- | --- | --- |
| `GET /api/v1/catalog` | – | Equipment × muscle matrix for counts |
| `POST /api/v1/workouts/generate` | – | Build a workout |
| `POST /api/v1/workouts/swap` | – | One replacement or a list of alternatives |

Account data does not go through these routes; see `src/lib/cloud.ts`.

## License

MIT. Exercise data and images: [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (Unlicense).
