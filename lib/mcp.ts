import { cleanMeal, kcalGap, localNow, MEAL_ID, mealTotals, realDay, sum, type Meal, type Totals } from './meals';
import * as store from './store';
import { foodTargets } from './sync';

/** Serveur MCP sans état : JSON-RPC sur HTTP, une requête, une réponse. Trois outils : lire une journée, noter un repas, en retirer un. */
const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26'];

const INSTRUCTIONS = `Holo is the user's personal health app. Use it as her nutrition log.
When she sends a photo of a meal, a screenshot of a food order (Uber Eats, Deliveroo) or a short description, estimate every food with its weight and nutrients, then call save_meal straight away, without asking first. She can correct it afterwards.
If the message does not say she ate it (for example she asks for advice), do not save it.
After saving, answer in her language, in a few short lines: what you recognised with the weights, the meal totals, what is left for the day, and what you were least sure about. If protein or fiber is short, offer 3 concrete options that take into account what she already ate.
When she corrects a meal, call save_meal again with its id and the full corrected list of foods. Never save the same meal twice.
Nutrition labels here are European: carbs_g excludes fiber. Estimates come from photos, so give round numbers and do not present them as measurements. Do not push her to eat under her calorie target, above all on training days.`;

const date = { type: 'string', description: 'Day, YYYY-MM-DD. Defaults to today in her time zone.' };
const n = (description: string) => ({ type: 'number', minimum: 0, description });
const TOOLS = [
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

const out = (t: Totals) => ({ kcal: t.kcal, protein_g: t.prot, carbs_g: t.carbs, fat_g: t.fat, fiber_g: t.fib });
const SHAKE = { kcal: 171, prot: 22 };

async function day(d: string) {
  const [meals, days, sport, manual] = await Promise.all([store.getMeals(d), store.getDays(), store.getSport(), store.getManual()]);
  const shakes = manual[d]?.checks?.shake ?? 0;
  const eaten = sum([...meals.map(mealTotals), ...(shakes ? [{ kcal: SHAKE.kcal * shakes, prot: SHAKE.prot * shakes, carbs: 0, fat: 0, fib: 0 }] : [])]);
  const t = foodTargets();
  const left = (k: keyof Totals) => Math.max(0, Math.round(t[k] - eaten[k]));
  return {
    date: d,
    meals: meals.map((m) => ({ id: m.id, time: m.time, name: m.name, items: m.items.map((i) => ({ name: i.name, grams: i.g, ...out(i) })), totals: out(mealTotals(m)), ...(m.note ? { note: m.note } : {}) })),
    ...(shakes ? { shakes_ticked_in_holo: { count: shakes, note: 'Whey shake ticked in her checklist. Already counted in totals (calories and protein): do not log it as a meal.' } } : {}),
    totals: out(eaten), targets: out(t),
    left: out({ kcal: left('kcal'), prot: left('prot'), carbs: left('carbs'), fat: left('fat'), fib: left('fib') }),
    workouts: [
      ...(days.find((x) => x.day === d)?.workouts ?? []).map((w) => ({ time: w.time, label: w.name ?? w.label, minutes: w.minutes })),
      ...sport.sessions.filter((s) => s.day === d).map((s) => ({ time: s.time, label: [s.type, ...s.zones].join(' '), minutes: s.min, logged_by_hand: true })),
    ],
  };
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
      return ok({ protocolVersion: VERSIONS.includes(v) ? v : VERSIONS[0], capabilities: { tools: {} }, serverInfo: { name: 'holo', title: 'Holo', version: '1.0.0' }, instructions: INSTRUCTIONS });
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
