# Wellness Hologram

**See what your day did to your body.**

![Wellness Hologram demo. Cockpit: the Sunday review of the weekly goals, the body hologram reacting to a sauna and a coffee, the plan, the checklist, the calendar, progress over weeks and a blood panel read organ by organ, with its habit plan. Activities: a workout typed as plain text and read as it is typed, the targeted muscles in red, and the calendar with saunas. Nutrition: the day on the hologram with what is still missing and three ideas for dinner, a meal corrected in one tap, the weekly review and the calendar](docs/demo.webp)

<sub>An 80-second tour of Cockpit, Activities and Nutrition, on demo data (the blood panel uses example values) · [watch it in full quality (MP4)](docs/demo.mp4)</sub>

---

## A personal app, and an open recipe

**Wellbeing is hyper-personal.** My sleep, my training week, my supplements, my meals and what I want to improve are mine. An app made for millions of people has to aim at the average user, so it fits no one exactly.

So I went the other way, with three rules:

- **Built for one.** This is the app I use every day, and it is built to fit one person perfectly: me. There is no public instance and no sign-up. My copy runs on my own Vercel account, behind an access code, and reads my own Oura ring and Garmin watch. The engine is tuned to my routine: my supplement stack with real label doses, my training week, my goals and my nutrition targets.
- **Open to all.** All the code is here, with a setup guide, so anyone can run a copy.
- **Explained.** This page documents the choices and the trade-offs along with the features, so you can keep what fits you and change the rest.

I would rather see you build your own than use mine. Take the parts that match your life, drop the others, and end up with something that fits you as closely as this one fits me.

### Make it yours

The personal parts are few, and they are easy to find:

| To change | Look at |
|---|---|
| Supplement stack and doses | `P` in `public/app/core.js` |
| Training week | `PLANW` in `public/app/core.js`, `WZ` in `public/app/sport.js` |
| Weekly and daily goals | `GOAL` in `public/app/goals.js` |
| Weight, birth year, maximum heart rate | environment variables (see `.env.example`) |
| Nutrition targets | in the app: **Nutrition > Targets** |
| Dishes suggested for the next meal | `DISH` in `public/app/nutrition.js` |
| How the nutrition coach behaves | `INSTRUCTIONS` in `lib/mcp.ts` |
| Habits suggested after a blood panel | `HAB` and `RULE` in `public/app/habits.js` |

The fastest route: fork the repository, open it with an AI coding assistant, and describe your own routine.

## Why this exists

My ring knows I slept 6 h 32. My watch knows I ran 30 minutes on a treadmill. My supplement drawer knows I took vitamin D at 8:10. None of them could tell me the one thing I actually wanted to know: **was today good for my body, and what should I do about it tomorrow?**

The numbers were all there, scattered across three apps and a notebook. The meaning was nowhere.

So I built a mirror. Every action of the day (sleep, coffee, training, sauna, a cold plunge, two hours stuck in a chair) lands on a translucent body hologram, on the systems it touches: heart and vessels, brain, muscles, hormones, immunity, and five more. Bright when it helps, amber when it's mixed, red when it costs you. Each affected system gets a label pinned to its organ by a thin line. Tap an action, an organ or a label and you get the mechanism, the strength of the evidence and the study behind it.

Then it does what the dashboards never did: it turns last night and the last seven days into a short, plain-language plan for today or tomorrow.

The app has three views, one tap apart: **Cockpit**, what the day did to your body, **Activities**, what you trained, and **Nutrition**, what you ate.

## Cockpit: a day with it

### Today

![Cockpit today, in three screens: the morning verdict with the readiness score; the body hologram with a sauna selected in the day's timeline and, under them, the detail panel opened on the label tapped, with what the sauna does to the heart and vessels, the level of evidence and the study; the plan for the next day](docs/home-today.webp)

<sub>All screens on demo data</sub>

- **Morning: one sentence.** The app opens on a verdict, not a chart: *"Recovery comes first. Readiness is 73."* Below it, the cards that explain it: readiness, weekly goals, 7-day training load, minutes per heart-rate zone, sleep against a 7 h 30 target, and VO2 max.
- **During the day: the body.** Each action lights up the systems it touches. A 45-minute sauna lights up the heart and vessels; a late espresso reaches the brain and, through your sleep, everything else. Every label says whether the effect is favourable or not, and whether it was measured by your devices or is expected from the literature. Tap a label and the detail panel opens on that system, highlighted: what the action does there, how strong the evidence is and, when there is one, the study behind it.
- **Evening: the plan.** "Plan for tomorrow" weighs your HRV against your 30-day baseline, your sleep debt, your resting heart rate, your temperature and your acute-to-chronic training load, computed from real heart-rate zones (Edwards TRIMP) when your devices record them, plus your weekly minutes in zones 2–3 and 4–5. Then it tells you whether to build, maintain or recover, with timed recommendations: last caffeine before 15:12, daylight within an hour of waking, Zone 2 instead of intervals.

### What you log

![What you log, in three screens: today's goals and the plate, filled by the meals logged with Claude; supplements, coffee times, sauna and cold plunge; the nutrient totals against their limits, then the day's log](docs/home-logging.webp)

- **Every day: the plate.** Calories, protein, carbs, fat and fibre come from the meals logged in Nutrition, and turn into impacts on muscles, gut, heart and metabolism.
- **Every day: the checklist.** Supplements and coffee are logged in two taps, each with the time you actually took them. A running total checks each nutrient against its safe limit: vitamin D, caffeine, magnesium, B6 and protein per kilo.

### Over weeks

![Over weeks, in three screens: the Sunday review of the weekly goals; VO2 max, cardiovascular age and the goals week by week; the zones that strengthened and the personal correlations](docs/home-over-time.webp)

- **Every week: the goals.** Three workouts of at least 15 minutes (walks don't count) and two saunas fill in by themselves. Ten minutes of morning light therapy and a ten-minute walk after lunch are ticked by hand, and count as met from five days out of seven. From Thursday the card says what is left to fit in. On Sunday at 21:35, a review shows what was met, what was missed, and what it means for the body.
- **Over weeks: progress.** Body systems strengthen as habits hold, and personal correlations appear once there is enough data, for example *"HRV −11 % after coffee past 2 pm, across 21 nights"*. After four weeks, days when a goal was met are compared with days when it was missed, on sleep and HRV: a link, not a proof.

### Blood panel

![The blood panel, in three screens: the body map with one label per system, amber where a result is out of range; the heart and vessels results, each value on its lab range; the habit plan, with the result each habit targets, the last 7 days, the level of evidence and the study](docs/home-blood-panel.webp)

<sub>Example values</sub>

- **Once or twice a year: a snapshot.** A blood test is a photo of one moment, so it lives apart from the daily view, at the end of the Progress page. You type each value with the range printed on the lab report.
- **The body map.** One label per system (thyroid, heart and vessels, liver and metabolism, kidneys, blood and iron, bones and muscles), amber where a result is outside the lab's range, and the results to look at first.
- **The guided tour.** It goes organ by organ, with three tabs: Results (each value on its lab range), Meaning (what each test measures, in plain words) and Habits (what can help bring that organ's results back in range).
- **One plan for every out-of-range result.** Each habit appears once, with the results it targets, where you stand over the last 7 days, the level of evidence and the study. Example: 120 minutes of cardio a week for a low HDL, soluble fibre for a high LDL, a walk after meals for high blood sugar.
- **The follow-up.** Track the plan and a card appears in Progress. Your devices, meals and checklist fill in most habits, and the rest are ticked by hand. When the next panel is entered, it shows each result before and after.
- **When a habit is not the answer.** For thyroid, kidneys, blood cells or calcium, or any value far from its range, the app says so and prepares a short summary to show a doctor. It also says when a gap needs no action.

## Activities: what you trained

![Activities, in three screens: a strength session typed as plain text and read into exercises, sets, weights and muscles; the same session on the hologram, front and back, with abs and hip flexors in red; and the calendar, with workouts by label and saunas in orange](docs/activities.webp)

<sub>Example data</sub>

**Write the session the way you would in a notebook.** No form, no exercise picker:

```text
Warm-up 5 min stair master
Cable crunch
3x10 at 15.9kg

Hanging knee raise
2x10 at 3kg
3x5 left, right and middle (each)

Double crunch on the cable
1x6.8kg
```

- **It reads exercises, sets, reps, weights, times and distances**, in English or French, and shows what it understood as you type. When something is missing, it asks: here, how many reps at 6.8 kg. It knows over fifty families of exercises; for any other, you pick the muscles once and it remembers.
- **The targeted muscles turn red** on the hologram, front and back: bright for main, dark for secondary. View the last session, or the last seven days to spot what you neglect.
- **Nothing counts twice.** A logged session merges with the workout your ring or watch recorded at the same time, and takes its length and heart rate. If no device saw it, it still counts.
- **Labels combine** a type (strength training, cardio, run, Hyrox, HIIT, mobility) with one or more areas (glutes, abs, legs, upper body, full body). The app suggests one from the text, and you can add your own.
- **After saving:** sets per muscle, your weights against last time, and a target for next time: more reps up to 12, then slightly heavier.
- **Next session:** the plan for the week, adjusted to your recovery, leaving 48 hours between two strength sessions on the same muscles, with your own exercises and target weights.
- **Saunas and cold plunges are activities too.** They appear in the same calendar with their own goal, separate from sport, and a link to their effect on the body.

## Nutrition: what you ate, and what is missing

![Nutrition, the day, in three screens: the hologram with protein and fibre in amber and calories against the target; what is still missing with three ideas for dinner and the quality of the day; the link with training on one timeline, the blood panel habit and the advice for tomorrow](docs/nutrition-day.webp)

<sub>Example data</sub>

**Log a meal from your own Claude.** Send a photo, a screenshot of a food order or a few words to the Claude app, connected to your copy of the app. Claude estimates each food and its weight, rates the quality of the meal, saves it here, and writes the advice for what comes next.

- **The day at a glance.** Protein, fibre, carbs and fat on the body, calories against your target, and what is still missing, in grams.
- **Three ideas for the next meal** that fill the gap and take into account what you already ate: one to cook, one quick, one to order. If Claude has not written any since your last meal, the app works them out itself from a list of dishes.
- **Linked to training.** Meals and sessions share one timeline, carbs go up on cardio days, and tomorrow's advice follows the next planned session.
- **Linked to your blood panel.** The food habits of your plan, such as oily fish or fibre, show here with where you stand.

### Was it a good meal?

![Meal quality, in three screens: a chicken avocado bowl rated very good, with five markers and vegetables in amber; the quality of a day and the rating of each meal; the quality of a week day by day, what is missing most often, and the number of different plants eaten](docs/nutrition-quality.webp)

Numbers say how much I ate, not whether it was good. So each meal also gets a rating, on five markers, each with the reason behind it:

| Marker | What it looks at |
|---|---|
| Good fats | Oily fish, olive oil, avocado and nuts, against saturated or fried fats |
| Protein | Enough of it, and from a good source |
| Carbs | Whole grains, pulses and whole fruit, against added sugar and refined starch |
| Minimally processed | Raw or simply cooked foods, against ultra-processed ones |
| Vegetables | Enough on the plate, potatoes excluded |

- **Calories do not count in the rating.** A large meal can be excellent, above all on a training day.
- **Always a next step.** One small change for the next time, such as a handful of spinach in the bowl.
- **The same five markers for a meal, a day and a week,** so progress is visible. The week also shows what is missing most often, and when.
- **Variety.** The number of different plants eaten in the week, out of 30. In [the American Gut study](https://pmc.ncbi.nlm.nih.gov/articles/PMC5954204/), people eating more than 30 a week had a more diverse gut microbiome than those eating 10 or fewer.
- **Who rates.** Claude sets the level of each marker, following written criteria (`QUALITY` in `lib/mcp.ts`). The app computes the overall word, the day and the week. It is an estimate from a photo, not a nutritional score.

### One meal

![One meal, in three screens: adding a meal, by opening Claude or by picking a meal eaten before; the chicken avocado bowl with its nutrients and the foods Claude recognised, each with a weight to correct; what the meal does for muscles, gut and energy](docs/nutrition-meal.webp)

- **What Claude recognised.** Each food with its weight, plus what Claude is least sure about. A photo cannot show the oil in a sauce.
- **Correct a weight in one tap.** The totals follow. To swap a food, tell Claude.
- **What it does in your body.** Muscles, gut and energy, with the session it came before or after.
- **Eaten before, in one tap.** Your usual meals are listed with how often you ate them. A shake is ticked in the checklist and counted once.

### Weeks and months

![Weeks and months, in three screens: the calendar with a dot per target reached and a mark on training days, then what the coach said that day; the weekly review with protein per day, what the coach noticed, the previous trial and the next one; the daily targets with their reference](docs/nutrition-weeks.webp)

- **A calendar** to go back to any day: what you ate, the numbers, and the advice given that evening.
- **A weekly review.** What the numbers show, how the last trial went, and one single small trial for the week ahead. Ask Claude for it, or have it written every Sunday.
- **Targets you set yourself,** one per nutrient, with the reference for protein and an option to add carbs on cardio days.

### Why it works this way

**The problem.** I logged my meals in Foodvisor, and I liked it: a photo is enough, and it even reads a screenshot of a food order. But I found no way to send the data out automatically. So every evening I imported a screenshot of the day's totals here. Three things followed: the app knew my totals but not my meals, the advice arrived when the day was over, and no suggestion could take into account what I had already eaten.

**The options.**

| Option | What it solves | Why I passed |
|---|---|---|
| Keep the food app and read it through Apple Health | No more screenshots | I could not confirm that it writes meals there, and Health carries numbers, not dishes |
| Switch to a tracker that exports its data | Automatic totals | Still totals without meals, a new subscription, and no guarantee on food-order screenshots |
| Put an AI inside the app, with an API key | Photo, meals and advice in one place | The API is billed per use, separately from a Claude subscription: a second AI bill |
| **Let my own Claude log the meals, through a connector** | Photo, screenshots, meal details and advice | **Chosen** |

**The constraint that decided it.** I already pay for Claude Pro, and I did not want to pay for AI twice. A Claude subscription does not cover calls made by an app, but the Claude app itself can use tools you connect to it. So I turned the direction around: the app does not call an AI. My AI calls the app. The app holds no AI key and has no AI bill.

**What it costs in return.**

- The photo is taken in Claude, and the result is read here. Two apps instead of one.
- Every meal counts toward my Claude plan's usage.
- The app cannot wake Claude up. Buttons such as "More ideas with Claude" open Claude with the message already written.
- If Claude's advice is older than my last meal, the app shows its own suggestions, computed from the numbers.

### How the connector is built

The connector uses **MCP** (Model Context Protocol), the standard way to give an AI assistant tools. Here it is one address on my server, `/api/mcp`, answering JSON-RPC over HTTPS. It keeps no session, uses no SDK, and fits in about 250 lines (`lib/mcp.ts`).

```mermaid
sequenceDiagram
    actor Me
    participant C as Claude app (my plan)
    participant H as My copy of the app
    Me->>C: Photo of my lunch
    Note over C: Recognises the foods, estimates the weights
    C->>H: save_meal (foods, grams, nutrients, quality)
    H-->>C: Totals, what is left today, workouts
    C->>H: save_advice (headline, 3 ideas, tomorrow)
    C-->>Me: A few lines on what it saw and what is left
    Me->>H: Opens Nutrition, the meal and the advice are there
```

**Seven tools, and nothing else.**

| Tool | What it does |
|---|---|
| `get_day` | Reads a day: meals, totals, targets, what is left, workouts |
| `save_meal` | Logs a meal with its quality, or corrects one without creating a duplicate |
| `rate_meal` | Rates the quality of a meal already logged, without changing its foods |
| `delete_meal` | Removes a meal, only when asked |
| `save_advice` | Writes the day's advice: a headline, up to 3 ideas, a word for tomorrow |
| `get_week` | Reads a week, with the past reviews and their trials |
| `save_week_review` | Writes the weekly review and one trial for the week ahead |

**Who does what.** Claude sees and estimates. The app counts and checks: it adds up the totals itself from the foods, refuses impossible values and future dates, and warns Claude when the calories do not match the macros. Instructions sent with the tools tell Claude how to behave: log straight away, correct without duplicating, give round numbers, never push me under my calorie target, and never play doctor.

**Who gets in.** The connector signs in with OAuth and PKCE, which is what Claude expects from a custom connector (`lib/oauth.ts`).

- The consent page asks for the app's access code, with the same lock after three wrong attempts.
- Only Claude's own return addresses are accepted, so no other app can connect.
- Tokens are random, stored hashed, valid for one hour and renewed by rotation.
- **Disconnect**, in Connections, cuts access at once.

**What Claude can see.** My meals, my targets, the day's workouts, the shake ticked in the checklist and its own past reviews. Not my sleep, my supplements or my blood panel.

## Principles

- **Your devices are the source of truth.** Oura leads for everything it measures. Garmin only adds the workouts Oura missed. Anything you log by hand overrides a tag from the same day.
- **A blood result out of range is a question for a doctor.** The panel explains what each test measures and suggests studied habits; it does not diagnose or prescribe, and it hands over to a doctor when a habit is not the answer.
- **Targeted is not measured.** Red muscles show what an exercise is meant to work. For a run or a Hyrox with no detail, they show a typical split. The app says so.
- **Evidence, graded.** Every claim carries a level (A, B or C) and a reference, plus a link to the matching meta-analyses on PubMed.
- **Deterministic, private.** The impact engine is plain code, and so is the reading of your workout notes. The app itself sends no health data to an AI model. If you connect Claude (optional), your Claude can read and log your meals, write its advice in the app, and read your targets and workouts, but not your blood panel or sleep; disconnecting it takes one tap. It is a single-user app behind your own access code.
- **Bilingual.** English and French, one tap apart.

> Not medical advice. The app summarises research for personal reflection, and its references should be checked before you rely on them.

## Data sources

| Source | What is read | Rule |
|---|---|---|
| **Oura** (OAuth) | Sleep (duration, deep sleep, bedtime), HRV, resting HR, temperature deviation, respiratory rate, readiness, steps, sedentary time (longest inactive stretch, from 5-minute activity classes), workouts (intensity, calories, and heart rate during each session: average, peak, minutes per zone), VO2 max, cardiovascular age, tags (coffee, alcohol, sauna, cold) | Primary source: wins for everything it measures. Oura has no sauna activity, so an activity saved as "Other" counts as a sauna, unless you renamed it to something else; "Sauna and cold plunge" also adds a cold plunge, with an estimated length |
| **Garmin** (Personal API key) | Activities with average and max heart rate, time in each heart-rate zone, Training Effect, training load, calories | Adds the workouts Oura missed; when both saw a session, Oura keeps it and the watch supplies the heart-rate data |
| **Claude** (connector, optional) | Meals with each food, its weight, its nutrients and its quality; the day's advice; the weekly review | Claude estimates, the app adds up the totals. Feeds Nutrition and Cockpit. The shake ticked in the checklist is added once |
| **Blood panel** (manual entry) | Up to 22 common tests with their value and the laboratory's own reference range, per sample date | A dated snapshot, kept apart from daily data; values are judged against the range typed from the report, never against an "optimal" range. Reading the lab's PDF is not built yet |
| **Workout notes** (plain text) | Exercises, sets, reps, weights, times, distances, label | The text you typed is what is stored, and it is read again each time, so a better reader improves past sessions too. Merged with an Oura or Garmin workout at the same time (within 45 minutes) |
| **In-app logging** | Supplement checklist (with times), coffees (with times), daily goals, sauna, cold plunge, alcohol | Stored server-side; overrides Oura tags for the same day |

A sync runs every morning (Vercel cron, 05:30 UTC) even if you never open the app, and again on open if the last one is older than two hours. Each sync re-reads the last 14 days, which catches the sleep Oura only publishes once its own app has been opened.

## Get it running

### 1. Deploy (Vercel)

1. On vercel.com: **Add New > Project**, then import this repository.
2. In the project: **Storage**, then add **Upstash for Redis** and connect it to the project. Vercel adds `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
3. **Settings > Environments > Production > Environment Variables** (see `.env.example`):
   - `APP_PASSWORD`: your access code (use a long passphrase; it guards health data, and three wrong attempts lock sign-in for 15 minutes);
   - `SESSION_SECRET` and `CRON_SECRET`: two different random strings (`openssl rand -hex 32`);
   - `PROFILE_WEIGHT_KG`, `PROFILE_BIRTH_YEAR`, and optionally your maximum heart rate (`PROFILE_HR_MAX`, otherwise estimated from your age) and your starting nutrition targets (`TARGET_KCAL`, `TARGET_PROTEIN_G`, `TARGET_CARBS_G`, `TARGET_FAT_G`, `TARGET_FIBER_G`), which you can change later in the app.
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

### 4. Connect Claude (optional)

Custom connectors are available on Claude plans, Pro included. Nothing to set in Vercel.

1. In the app: **Cockpit > Connections > Claude > Copy address**.
2. On claude.ai, open the connectors page, then **Add > Add custom connector**, and paste the address. If asked, choose OAuth with automatic registration.
3. A page asks whether to connect Claude to the app. Enter your access code.
4. In a new conversation, turn the connector on, then send a photo of a meal.

Two things to know:
- After an update that adds tools, refresh the connector's tool list in Claude, or remove it and add it again. Your meals stay.
- For a review that writes itself, ask Claude once: "Every Sunday at 8 pm, write my nutrition review in Holo."

## Develop

```bash
npm install
cp .env.example .env.local   # at least APP_PASSWORD and SESSION_SECRET
npm run dev                  # http://localhost:3000; without Redis: in-memory storage and demo mode
npm test                     # Oura and Garmin normalisation, source merging, heart-rate zones, Foodvisor reading, workout notes, goals,
                             # blood panels, nutrition, the Claude connector, sign-in limit, input validation
npm run typecheck
```

## How it's built

- **Next.js 16** (App Router) on Vercel, **Upstash Redis** for storage, a Vercel cron for the morning sync, and a password session cookie.
- `app/api/`: sign-in, Oura OAuth, manual sync (`/api/sync`), morning sync (`/api/cron`), Garmin test (`/api/garmin/test`), state (`/api/state`), logging (`/api/log`), workouts (`/api/sport`), blood panels and the tracked habit plan (`/api/labs`), meals and targets (`/api/nutrition`), the Claude connector (`/api/mcp`, with its sign-in under `/api/oauth` and `/oauth/authorize`), deployed version (`/api/version`, so the app reloads itself after an update).
- `lib/sources/`: Oura and Garmin clients, activity classification, source merging.
- `lib/mcp.ts` and `lib/oauth.ts`: the optional Claude connector (MCP over HTTP, OAuth with PKCE). `lib/meals.ts` and `lib/nutrition.ts`: validation of meals, targets, advice and reviews.
- `lib/manual.ts`: validation of logged entries. `lib/sport.ts` and `lib/labs.ts`: validation and storage rules for workouts and blood panels.
- `public/app/`: the interface, plain JavaScript with Three.js for the holograms. With no server reachable, it runs on 60 simulated days.
  - `core.js`: data, impact engine and daily plan.
  - `ui.js`: Cockpit rendering, the organ hologram and sync.
  - `body.js`: the body's shape (signed distance fields turned into meshes), shared by both holograms.
  - `sport.js`: reads workout notes, maps exercises to muscles, merges with detected workouts, works out progression and the next session. `sport-ui.js`: the Activities view and the muscle hologram.
  - `goals.js`: weekly and daily goals, the Sunday review.
  - `bilan.js`: the blood panel (test catalogue, body map, guided tour, entry form). `habits.js`: the habit plan (one rule per test, sources, follow-up, doctor summary).
  - `nutrition.js`: totals, targets, next-meal ideas and weekly facts. `nutrition-ui.js`: the Nutrition view.
  - `foodvisor.js`: reads the Foodvisor screenshot.

## What's next

- Make it easier to adapt: move the personal settings (supplements, training week, goals) out of the code and into the app.
- Blood panel: read the laboratory's PDF.
- Oura webhooks, so data arrives without waiting for the morning.
- On-demand literature search when a pattern shows up in the data.
