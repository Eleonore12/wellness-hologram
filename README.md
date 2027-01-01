# Wellness Hologram

**See what your day did to your body.**

![Wellness Hologram demo: the morning verdict and readiness, the body hologram reacting to a sauna and a coffee, the plan for today and tomorrow, the supplement and coffee checklist, the calendar and log, progress over weeks, and a blood panel read organ by organ](docs/demo.webp)

<sub>A 40-second tour of the whole app, on demo data (the blood panel uses example values) · [watch it in full quality (MP4)](docs/demo.mp4)</sub>

---

## Status: a personal app, for now

This is the app I use every day, built for one person: me. There is no public instance and no sign-up. My copy runs on my own Vercel account, behind an access code, and reads my own Oura ring and Garmin watch. The engine is tuned to my routine: my supplement stack with real label doses, my training week, and protein targets set from my weight.

The code is public to show how it's built. If the experiment holds up, the next version will be general: accounts, onboarding, and anyone able to connect their own Oura or Garmin.

## Why this exists

My ring knows I slept 6 h 32. My watch knows I ran 30 minutes on a treadmill. My supplement drawer knows I took vitamin D at 8:10. None of them could tell me the one thing I actually wanted to know: **was today good for my body, and what should I do about it tomorrow?**

The numbers were all there, scattered across three apps and a notebook. The meaning was nowhere.

So I built a mirror. Every action of the day (sleep, coffee, training, sauna, a cold plunge, two hours stuck in a chair) lands on a translucent body hologram, on the systems it touches: heart and vessels, brain, muscles, hormones, immunity, and five more. Bright when it helps, amber when it's mixed, red when it costs you. Each affected system gets a label pinned to its organ by a thin line. Tap an action, an organ or a label and you get the mechanism, the strength of the evidence and the study behind it.

Then it does what the dashboards never did: it turns last night and the last seven days into a short, plain-language plan for today or tomorrow.

## A day with it

- **Morning: one sentence.** The app opens on a verdict, not a chart: *"Recovery comes first. Readiness is 73."* Below it are the four numbers that explain it: readiness, 7-day training load, sleep against a 7 h 30 target, and VO2 max.
- **During the day: the body.** Each logged action lights up the systems it touches. A 45-minute sauna lights up the heart and vessels; a late espresso reaches the brain and, through your sleep, everything else. Every label says whether the effect is favourable or not, and whether it was measured by your devices or is expected from the literature. Tap a label and the detail panel opens on that system, highlighted.
- **Evening: the plan.** "Plan for tomorrow" weighs your HRV against your 30-day baseline, your sleep debt, your resting heart rate, your temperature and your acute-to-chronic training load, computed from real heart-rate zones (Edwards TRIMP) when your devices record them, plus your weekly minutes in zones 2–3 and 4–5. Then it tells you whether to build, maintain or recover, with timed recommendations: last caffeine before 15:12, daylight within an hour of waking, Zone 2 instead of intervals.
- **Every day: the plate.** One screenshot of Foodvisor's daily summary, read on the phone, turns calories, protein, carbs, fat and fibre into impacts on muscles, gut, heart and metabolism, and into tonight's "still to go" (28 g of protein, 10 g of fibre) and next week's fibre and fuelling advice.
- **Every day: the checklist.** Supplements and coffee are logged in two taps, each with the time you actually took them. A running total checks each nutrient against its safe limit: vitamin D, caffeine, magnesium, B6 and protein per kilo.
- **After each workout: the heart.** Average and peak heart rate, minutes per zone and cardio effort from the ring or the watch feed the session's impact and the weekly zone balance.
- **Over weeks: progress.** Body systems strengthen as habits hold, and personal correlations appear once there is enough data, for example *"HRV −11 % after coffee past 2 pm, across 21 nights"*.
- **After a workout: the Activities tab.** Type the session the way you would in a notebook ("Crunch, 3x10 at 15.9 kg") and the app reads the exercises, sets and weights, then lights up the targeted muscles in red on the hologram, front and back. It merges with the workout your ring or watch detected, so nothing counts twice. Saunas and cold plunges show up in the same calendar, with their own weekly goal. Sessions carry a type and areas ("Strength training: glutes"), or your own labels, and fill a calendar. The next-session card builds on your plan, your recovery, the muscles that need 48 hours, and your last weights. The red shows what an exercise targets; it is not a measurement.
- **Every week: the goals.** Three workouts of at least 15 minutes (walks don't count) and two saunas fill in by themselves from the ring and the watch; morning light and a walk after lunch are ticked by hand. From Thursday the card says what is left to fit in, and on Sunday evening a review shows what was met, what was missed, and what it means for the body. After four weeks, days met and days missed are compared on sleep and HRV, as a link and not as proof.
- **Once or twice a year: the blood panel.** A blood test is a snapshot, so it lives apart from the daily view, behind a block on the Progress page. It opens on a body map with one label per system (thyroid, heart and vessels, liver and metabolism, kidneys, blood and iron, bones and muscles), amber where a result is outside the lab's range. A guided tour then goes organ by organ, with three tabs: Results (each value on its lab range), Meaning, and Habits.

## Principles

- **Your devices are the source of truth.** Oura leads for everything it measures. Garmin only adds the workouts Oura missed. Anything you log by hand overrides a tag from the same day.
- **A blood result out of range is a question for a doctor.** The panel explains what each test measures; it does not prescribe.
- **Evidence, graded.** Every claim carries a level (A, B or C) and a reference, plus a link to the matching meta-analyses on PubMed.
- **Deterministic, private.** The impact engine is plain code. No health data is sent to an AI model. It is a single-user app behind your own access code.
- **Bilingual.** English and French, one tap apart.

> Not medical advice. The app summarises research for personal reflection, and its references should be checked before you rely on them.

## Data sources

| Source | What is read | Rule |
|---|---|---|
| **Oura** (OAuth) | Sleep (duration, deep sleep, bedtime), HRV, resting HR, temperature deviation, respiratory rate, readiness, steps, sedentary time (longest inactive stretch, from 5-minute activity classes), workouts (intensity, calories, and heart rate during each session: average, peak, minutes per zone), VO2 max, cardiovascular age, tags (coffee, alcohol, sauna, cold) | Primary source: wins for everything it measures |
| **Garmin** (Personal API key) | Activities with average and max heart rate, time in each heart-rate zone, Training Effect, training load, calories | Adds the workouts Oura missed; when both saw a session, Oura keeps it and the watch supplies the heart-rate data |
| **Foodvisor** (screenshot) | Calories, protein, carbs, fat and fibre for the day, read from a screenshot of the Journal screen, on the device (Tesseract OCR, self-hosted); manual entry as a fallback | Stands for the whole day (shake included, as it is logged in Foodvisor) and replaces the meal-protein estimate; a newer screenshot of the same day replaces the older one |
| **Blood panel** (manual entry) | Up to 22 common tests with their value and the laboratory's own reference range, per sample date | A dated snapshot, kept apart from daily data; values are judged against the range typed from the report, never against an "optimal" range. Reading the lab's PDF is not built yet |
| **In-app logging** | Supplement checklist (with times), coffees (with times), sauna, cold plunge, alcohol | Stored server-side; overrides Oura tags for the same day |

A sync runs every morning (Vercel cron, 05:30 UTC) even if you never open the app, and again on open if the last one is older than two hours. Each sync re-reads the last 14 days, which catches the sleep Oura only publishes once its own app has been opened.

## Get it running

### 1. Deploy (Vercel)

1. On vercel.com: **Add New > Project**, then import this repository.
2. In the project: **Storage**, then add **Upstash for Redis** and connect it to the project. Vercel adds `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
3. **Settings > Environments > Production > Environment Variables** (see `.env.example`):
   - `APP_PASSWORD`: your access code (use a long passphrase; it guards health data);
   - `SESSION_SECRET` and `CRON_SECRET`: two different random strings (`openssl rand -hex 32`);
   - `PROFILE_WEIGHT_KG`, `PROFILE_BIRTH_YEAR`, and optionally your Foodvisor goals (`TARGET_KCAL`, `TARGET_PROTEIN_G`, `TARGET_CARBS_G`, `TARGET_FAT_G`, `TARGET_FIBER_G`).
4. Redeploy so the variables are picked up. On iPhone, open the address in Safari, then **Share > Add to Home Screen**.

### 2. Connect Oura

1. On developer.ouraring.com, create an application.
2. Redirect URI: `https://<your-vercel-domain>/api/oura/callback`.
3. In Vercel, set `OURA_CLIENT_ID`, `OURA_CLIENT_SECRET` and `OURA_REDIRECT_URI` (the same URL), then redeploy.
4. In the app: **Connections > Connect**. The first sync pulls 90 days.

Two things to know:
- An active Oura membership is required for API access.
- **Authorize with the account your ring is on.** Oura authorizes whichever account the browser is signed into, which may be the developer account you created the application with. If your ring lives on another address, sign out of developer.ouraring.com first. The sync log shows the connected account's email, so you can check.

### 3. Connect Garmin (optional)

The Garmin Connect Personal API works with a key you create yourself, which the server exchanges for a 24-hour token (cached in Redis).

1. On connect.garmin.com (the website, not the app): **Settings > Personal API Key > Create Key**. Accept the terms and pick a duration (30, 90, 180 days or one year). Copy the key: Garmin shows it only once.
2. In Vercel, set `GARMIN_API_KEY` and, for an in-app expiry reminder, `GARMIN_KEY_EXPIRES` (YYYY-MM-DD). Then redeploy.
3. In the app: **Connections > Test** (reads 30 days, writes nothing), then **Sync**.

Error messages: 401/403/404 mean the key has expired, been deleted or been mis-copied. 5xx means the problem is on Garmin's side, and the next sync retries on its own. When the key expires, create a new one and replace the variable.

## Develop

```bash
npm install
cp .env.example .env.local   # at least APP_PASSWORD and SESSION_SECRET
npm run dev                  # http://localhost:3000; without Redis: in-memory storage and demo mode
npm test                     # Oura and Garmin normalisation, source merging, heart-rate zones, Foodvisor reading, blood panels, sign-in limit, input validation
```

## How it's built

- **Next.js 16** (App Router) on Vercel, **Upstash Redis** for storage, a Vercel cron for the morning sync, and a password session cookie.
- `app/api/`: sign-in, Oura OAuth, manual sync (`/api/sync`), morning sync (`/api/cron`), Garmin test (`/api/garmin/test`), state (`/api/state`), logging (`/api/log`), blood panels (`/api/labs`).
- `lib/sources/`: Oura and Garmin clients, activity classification, source merging.
- `lib/manual.ts`: validation of logged entries. `lib/labs.ts`: validation and storage rules for blood panels.
- `public/app/`: the interface, plain JavaScript with Three.js for the hologram. `core.js` holds the data, the impact engine and the plan; `ui.js` holds rendering, the 3D scene and sync; `bilan.js` holds the blood panel (test catalogue, body map, guided tour, entry form); `foodvisor.js` reads the Foodvisor screenshot. With no server reachable, it runs on 60 simulated days.

## What's next

- Open it up: accounts, onboarding, per-user supplement stacks and training plans, so anyone can connect their own Oura or Garmin.
- Blood panel: read the laboratory's PDF, add habit and supplement advice per test with evidence grades, and compare panels over time.
- Import Foodvisor exports for protein and fibre.
- Oura webhooks, so data arrives without waiting for the morning.
- On-demand literature search when a pattern shows up in the data.
