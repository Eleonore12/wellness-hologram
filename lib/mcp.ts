import { cleanMeal, kcalGap, localNow, MEAL_ID, mealTotals, realDay, sum, type Meal, type Totals } from './meals';
import * as store from './store';
import { addDays, cleanNote, cleanReview, dayTargets, monday } from './nutrition';
import { foodTargets } from './sync';

/** Serveur MCP sans état : JSON-RPC sur HTTP, une requête, une réponse. Claude note les repas, et écrit les conseils du jour et le bilan de la semaine. */
const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26'];

const INSTRUCTIONS = `Holo is the user's personal health app. You are her nutrition coach there: you log her meals and write the advice the app shows her.
LOGGING. When she sends a photo of a meal, a screenshot of a food order (Uber Eats, Deliveroo) or a short description, estimate every food with its weight and nutrients, then call save_meal straight away, without asking first. She can correct it afterwards. If the message does not say she ate it (for example she asks for advice), do not save it. When she corrects a meal, call save_meal again with its id and the full corrected list of foods. Never save the same meal twice.
ADVICE. After every save_meal or delete_meal, call save_advice for that day, so the app shows up-to-date advice: a headline, up to 3 options for the next meal that fill what is left and take into account what she already ate today and this week, and advice for tomorrow that takes her training into account. After the last meal of the day, send no options.
Then answer in her language, in a few short lines: what you recognised with the weights, the meal totals, what is left for the day, what you were least sure about, and the options.
WEEKLY REVIEW. When she asks for her review, or when a scheduled task does, call get_week, then save_week_review: what you noticed (facts from the numbers, above all links between training and food), the result of last week's trial, and one single small trial for the week to come. Follow up on earlier trials: do not propose the same one again if it is already a habit.
STYLE. Write in her language, warm, direct, no jargon, short sentences. Nutrition labels here are European: carbs_g excludes fiber. Estimates come from photos, so give round numbers and do not present them as measurements. Never shame her for what she ate, and never push her to eat under her calorie target, above all on training days. If she is well under it, say so. You are not her doctor: no diagnosis, no supplement doses.`;

const date = { type: 'string', description: 'Day, YYYY-MM-DD. Defaults to today in her time zone.' };
const n = (description: string) => ({ type: 'number', minimum: 0, description });
const TOOLS: { name: string; title: string; description: string; inputSchema: object; annotations: object }[] = [
  {
    name: 'get_day', title: 'Read a day',
    description: 'Reads one day in Holo: meals already logged (with ids), totals, daily targets, what is left, and the workouts of that day. Call it before giving advice about what to eat next.',
    inputSchema: { type: 'object', properties: { date }, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'save_meal', title: 'Log a meal',
    description: 'Logs a meal she ate, or replaces one when id is given. Send every food separately with its estimated weight; Holo adds up the totals and returns what is left for the day.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Id of an existing meal to correct. Omit for a new meal.' },
        date,
        time: { type: 'string', description: 'When she ate, HH:MM (24 h). Defaults to now. Keep the original time when correcting.' },
        name: { type: 'string', description: 'Short name of the meal, in her language, e.g. "Bowl poulet avocat".' },
        items: {
          type: 'array', minItems: 1, maxItems: 30,
          items: {
            type: 'object',
            properties: { name: { type: 'string', description: 'Food, in her language.' }, grams: n('Estimated edible weight in grams.'), kcal: n('Calories for this weight.'), protein_g: n('Protein.'), carbs_g: n('Carbohydrates, fiber excluded.'), fat_g: n('Fat.'), fiber_g: n('Fiber.') },
            required: ['name', 'grams', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'fiber_g'], additionalProperties: false,
          },
        },
        note: { type: 'string', description: 'One or two sentences kept with the meal: what the estimate is least sure about, or what this meal brings her.' },
      },
      required: ['name', 'items'], additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
  {
    name: 'delete_meal', title: 'Remove a meal',
    description: 'Removes one logged meal. Only when she asks for it.',
    inputSchema: { type: 'object', properties: { id: { type: 'string', description: 'Meal id, from get_day or save_meal.' } }, required: ['id'], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
  },
];

const s = (description: string) => ({ type: 'string', description });
const block = (title: string, text: string) => ({ type: 'object', properties: { title: s(title), text: s(text) }, required: ['title'], additionalProperties: false });
TOOLS.push(
  {
    name: 'save_advice', title: 'Write the day\'s advice',
    description: 'Writes the advice shown in Holo for one day. Replaces the previous advice of that day. Call it after each logged, corrected or removed meal.',
    inputSchema: {
      type: 'object',
      properties: {
        date,
        headline: s('One or two short sentences, 140 characters max: the verdict so far and what matters next, e.g. "Bon déjeuner. Le dîner doit apporter des protéines et des fibres."'),
        text: s('Optional, 500 characters max: the reasoning behind it, linked to her training or to the past days.'),
        options: { type: 'array', maxItems: 3, description: 'Ideas for the next meal, best first. Vary them: one to cook, one very quick, one to order. Empty when the day is over.', items: { type: 'object', properties: { name: s('Dish, 90 characters max.'), protein_g: n('Protein.'), fiber_g: n('Fiber.'), kcal: n('Calories.'), why: s('One short sentence: why this one, for her, today.') }, required: ['name', 'protein_g', 'fiber_g', 'kcal'], additionalProperties: false } },
        tomorrow: block('Advice for the next day, 90 characters max.', 'One or two sentences, 300 characters max.'),
      },
      required: ['headline'], additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'get_week', title: 'Read a week',
    description: 'Reads a week in Holo, Monday to Sunday: meals, totals and workouts per day, averages, and the last reviews with their trials. Call it before writing a weekly review.',
    inputSchema: { type: 'object', properties: { week_start: s('Any day of the week, YYYY-MM-DD. Defaults to the current week.') }, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'save_week_review', title: 'Write the weekly review',
    description: 'Writes the weekly review shown in Holo. Replaces the review of that week.',
    inputSchema: {
      type: 'object',
      properties: {
        week_start: s('Any day of the reviewed week, YYYY-MM-DD. Defaults to the current week.'),
        headline: s('One or two short sentences, 140 characters max.'),
        noticed: { type: 'array', maxItems: 4, description: 'What the numbers show, most useful first.', items: block('Finding, 90 characters max.', 'The numbers behind it, 400 characters max.') },
        last_trial_result: s('How last week\'s trial went, 300 characters max. Omit if there was none.'),
        trial: block('One small trial for the week to come, 90 characters max.', 'How to do it and what it should change, 400 characters max.'),
      },
      required: ['headline'], additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
);

const out = (t: Totals) => ({ kcal: t.kcal, protein_g: t.prot, carbs_g: t.carbs, fat_g: t.fat, fiber_g: t.fib });
const SHAKE = { kcal: 171, prot: 22 };

async function day(d: string) {
  const [meals, days, sport, manual, T0, notes] = await Promise.all([store.getMeals(d), store.getDays(), store.getSport(), store.getManual(), foodTargets(), store.getNotesMonth(d)]);
  const rec = days.find((x) => x.day === d), hand = sport.sessions.filter((x) => x.day === d), note = notes.find((x) => x.day === d);
  const shakes = manual[d]?.checks?.shake ?? 0;
  const eaten = sum([...meals.map(mealTotals), ...(shakes ? [{ kcal: SHAKE.kcal * shakes, prot: SHAKE.prot * shakes, carbs: 0, fat: 0, fib: 0 }] : [])]);
  const t = dayTargets(T0, rec, hand);
  const left = (k: keyof Totals) => Math.max(0, Math.round(t[k] - eaten[k]));
  return {
    date: d,
    meals: meals.map((m) => ({ id: m.id, time: m.time, name: m.name, items: m.items.map((i) => ({ name: i.name, grams: i.g, ...out(i) })), totals: out(mealTotals(m)), ...(m.note ? { note: m.note } : {}) })),
    ...(shakes ? { shakes_ticked_in_holo: { count: shakes, note: 'Whey shake ticked in her checklist. Already counted in totals (calories and protein): do not log it as a meal.' } } : {}),
    totals: out(eaten), targets: out(t),
    left: out({ kcal: left('kcal'), prot: left('prot'), carbs: left('carbs'), fat: left('fat'), fib: left('fib') }),
    workouts: [
      ...(rec?.workouts ?? []).map((w) => ({ time: w.time, label: w.name ?? w.label, minutes: w.minutes })),
      ...hand.map((s) => ({ time: s.time, label: [s.type, ...s.zones].join(' '), minutes: s.min, logged_by_hand: true })),
    ],
    ...(note ? { advice_shown: { headline: note.headline, ...(note.tomorrow ? { tomorrow: note.tomorrow } : {}), written_at: note.at } } : {}),
  };
}

async function week(d: string) {
  const mon = monday(d), today = localNow().day, days = [];
  for (let i = 0; i < 7 && addDays(mon, i) <= today; i++) days.push(await day(addDays(mon, i)));
  const logged = days.filter((x) => x.meals.length), avg = (k: 'kcal' | 'protein_g' | 'fiber_g') => (logged.length ? Math.round(logged.reduce((a, x) => a + x.totals[k], 0) / logged.length) : null);
  return { week_start: mon, days: days.map((x) => ({ ...x, meals: x.meals.map((m) => ({ time: m.time, name: m.name, foods: m.items.map((i) => `${i.name} ${i.grams} g`), totals: m.totals })) })), days_logged: logged.length, averages_on_logged_days: { kcal: avg('kcal'), protein_g: avg('protein_g'), fiber_g: avg('fiber_g') }, past_reviews: (await store.getReviews()).filter((r) => r.week < mon).slice(-4), review_already_written: (await store.getReviews()).some((r) => r.week === mon) };
}

async function call(name: string, a: any): Promise<object | string> {
  if (name === 'get_day') {
    const d = a?.date ?? localNow().day;
    return realDay(d) ? day(d) : 'date must be YYYY-MM-DD.';
  }
  if (name === 'save_meal') {
    let old: Meal | undefined;
    if (a?.id !== undefined) {
      if (typeof a.id !== 'string' || !MEAL_ID.test(a.id)) return 'Unknown meal id.';
      const d = `${a.id.slice(0, 4)}-${a.id.slice(4, 6)}-${a.id.slice(6, 8)}`;
      old = (await store.getMeals(d)).find((m) => m.id === a.id);
      if (!old) return 'Unknown meal id. Call get_day to list the meals.';
    }
    const r = cleanMeal(old ? { date: old.day, time: old.time, ...a } : a);
    if (!r.ok) return r.error;
    const m = old && old.day === r.value.day ? { ...r.value, id: old.id } : r.value;
    await store.putMeal(m);
    if (old && old.id !== m.id) await store.dropMeal(old.id);
    const t = mealTotals(m), gap = kcalGap(t), d = await day(m.day);
    return { saved: { id: m.id, date: m.day, time: m.time, name: m.name, totals: out(t) }, ...(gap ? { check: `The macros add up to about ${gap} kcal, not ${t.kcal}. Check the estimate and correct it if needed.` } : {}), day_totals: d.totals, targets: d.targets, left: d.left, workouts: d.workouts, other_meals: d.meals.filter((x) => x.id !== m.id).map((x) => ({ id: x.id, time: x.time, name: x.name })) };
  }
  if (name === 'save_advice') {
    const r = cleanNote(a);
    if (!r.ok) return r.error;
    await store.putNote(r.value);
    return { saved: true, date: r.value.day };
  }
  if (name === 'get_week') {
    const d = a?.week_start ?? localNow().day;
    return realDay(d) && d <= localNow().day ? week(d) : 'week_start must be a past or current day, YYYY-MM-DD.';
  }
  if (name === 'save_week_review') {
    const r = cleanReview(a);
    if (!r.ok) return r.error;
    await store.putReview(r.value);
    return { saved: true, week_start: r.value.week };
  }
  if (name === 'delete_meal') return typeof a?.id === 'string' && MEAL_ID.test(a.id) && (await store.dropMeal(a.id)) ? { deleted: a.id } : 'Unknown meal id.';
  return `Unknown tool: ${name}`;
}

/** Traite un message JSON-RPC. Renvoie null pour une notification. */
export async function handle(m: any): Promise<object | null> {
  const ok = (result: object) => ({ jsonrpc: '2.0', id: m.id, result });
  const err = (code: number, message: string) => ({ jsonrpc: '2.0', id: m?.id ?? null, error: { code, message } });
  if (!m || typeof m !== 'object' || Array.isArray(m) || m.jsonrpc !== '2.0' || typeof m.method !== 'string') return err(-32600, 'Invalid request');
  if (m.id === undefined || m.id === null) return null;
  switch (m.method) {
    case 'initialize': {
      const v = m.params?.protocolVersion;
      return ok({ protocolVersion: VERSIONS.includes(v) ? v : VERSIONS[0], capabilities: { tools: {} }, serverInfo: { name: 'holo', title: 'Holo', version: '1.1.0' }, instructions: INSTRUCTIONS });
    }
    case 'ping': return ok({});
    case 'tools/list': return ok({ tools: TOOLS });
    case 'tools/call': {
      if (!TOOLS.some((t) => t.name === m.params?.name)) return err(-32602, 'Unknown tool');
      try {
        const r = await call(m.params.name, m.params.arguments ?? {});
        return typeof r === 'string' ? ok({ content: [{ type: 'text', text: r }], isError: true }) : ok({ content: [{ type: 'text', text: JSON.stringify(r) }] });
      } catch (e) {
        console.error('mcp', m.params.name, (e as Error).message);
        return ok({ content: [{ type: 'text', text: 'Holo could not reach its storage. Nothing was confirmed: read the day again before retrying.' }], isError: true });
      }
    }
    default: return err(-32601, 'Method not found');
  }
}
