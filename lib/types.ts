export type Source = 'oura' | 'garmin';
export type WorkoutKind = 'muscu' | 'hiit' | 'course' | 'cardio' | 'other';

export interface Workout {
  source: Source;
  kind: WorkoutKind;
  /** Libellé brut de la source (ex. « strength_training », « cycling »). */
  label: string;
  /** Nom donné à la main dans Oura. Une activité « Other » est renommée « Sauna » ou « Sauna et bain froid », car Oura n'a pas ce type. */
  name?: string;
  /** Heure locale de début, HH:MM. */
  time: string;
  minutes: number;
  /** Données cardio de la séance, quand la source les fournit. */
  avgHr?: number;
  maxHr?: number;
  /** Minutes en zones 1 à 5 (% de la FC max). */
  zones?: number[];
  kcal?: number;
  /** Training Effect Garmin, aérobie et anaérobie (0 à 5). */
  te?: number;
  teAn?: number;
  /** Charge d'entraînement Garmin. */
  load?: number;
  /** Intensité Oura : easy, moderate, hard. */
  intensity?: string;
  /** Source des données cardio (la montre est préférée quand les deux ont la séance). */
  hrSrc?: Source;
}

/** Ce que la source a observé à propos d'un moment ponctuel (tag Oura). */
export interface TagEvent {
  kind: 'coffee' | 'alcohol' | 'sauna' | 'cold';
  time: string;
}

/** Une journée normalisée. `day` est la date locale ; le sommeil est celui de la nuit qui se termine ce jour-là. */
export interface DailyRecord {
  day: string;
  sleepMin?: number;
  deepMin?: number;
  /** Heure locale du coucher de la nuit précédente, HH:MM. */
  bedtime?: string;
  hrvMs?: number;
  restingHr?: number;
  tempDev?: number;
  respRate?: number;
  readiness?: number;
  steps?: number;
  sedentaryMin?: number;
  /** Plus longue période inactive d'affilée (minutes), calculée sur les tranches de 5 min d'Oura. */
  sitMaxMin?: number;
  inactivityAlerts?: number;
  vo2max?: number;
  vascularAge?: number;
  tags: TagEvent[];
  workouts: Workout[];
}

/** Ce que l'utilisatrice saisit elle-même pour une journée. */
export interface ManualDay {
  checks?: Record<string, number>;
  times?: Record<string, string>;
  coffees?: string[];
  sauna?: { n: number; min: number; temp: number; time: string } | null;
  /** Tags Oura retirés à la main, à ne plus afficher. */
  off?: { sauna?: boolean; cold?: boolean; coffees?: boolean; alcohol?: boolean };
  cold?: { min: number; temp: number; time: string } | null;
  alcohol?: number;
  prot?: number | null;
  /** Totaux de la journée lus sur une capture Foodvisor ou saisis à la main. */
  food?: FoodDay | null;
  /** Objectifs quotidiens cochés ; `read` : bilan de la semaine lu (posé sur le dimanche). */
  goals?: { light?: boolean; walk?: boolean; read?: boolean };
}

export interface FoodDay { kcal: number; prot: number; carbs: number; fat: number; fib: number; src: 'capture' | 'manuel'; at: string }

export interface OuraTokens {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  scope?: string;
}
