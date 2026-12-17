import type { WorkoutKind } from '../types';

/** Classe un libellé d'activité (Oura ou Garmin) dans les familles que le moteur d'impact connaît. */
export function workoutKind(label: string): WorkoutKind {
  const l = label.toLowerCase();
  if (/hiit|interval|bootcamp|tabata|circuit/.test(l)) return 'hiit';
  if (/strength|weight|functional|crossfit|resistance|musculation|pilates/.test(l)) return 'muscu';
  if (/run|jog|trail|track/.test(l)) return 'course';
  if (/cycl|bik|swim|row|ellip|ski|hik|stair|cardio|dance|box|tennis|padel|climb/.test(l)) return 'cardio';
  return 'other';
}
