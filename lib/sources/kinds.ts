import type { WorkoutKind } from '../types';

/** Classe un libellé d'activité (Oura ou Garmin) dans les familles que le moteur d'impact connaît. */
export function workoutKind(label: string): WorkoutKind {
  const l = label.toLowerCase();
  if (/sauna|hammam|bain froid|cold plunge/.test(l)) return 'other';
  if (/hiit|hyrox|interval|bootcamp|tabata|circuit/.test(l)) return 'hiit';
  if (/strength|weight|functional|crossfit|resistance|musculation|pilates|glute|fessier|abdo/.test(l)) return 'muscu';
  if (/run|jog|trail|track|course|footing/.test(l)) return 'course';
  if (/cycl|bik|swim|row|ellip|ski|hik|stair|cardio|dance|box|tennis|padel|climb|v[eé]lo|natation|rameur/.test(l)) return 'cardio';
  return 'other';
}
