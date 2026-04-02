// Kyle's injury profile — used for exercise filtering and safety badges
export const KYLE_INJURIES = [
  'bilateral_ac',
  'cervical_disc',
  'cervical_arthritis',
  'right_bicep_tendonitis',
  'right_ankle',
  'right_knee_meniscus',
] as const;

export type InjuryFlag = (typeof KYLE_INJURIES)[number];

export const INJURY_LABELS: Record<InjuryFlag, string> = {
  bilateral_ac: 'AC Joint (Bilateral)',
  cervical_disc: 'C5-C7 Herniated Discs',
  cervical_arthritis: 'Cervical Arthritis',
  right_bicep_tendonitis: 'Right Bicep Tendonitis',
  right_ankle: 'Right Ankle (Post-Op)',
  right_knee_meniscus: 'Right Knee Meniscus',
};

export function getExerciseSafety(injuryFlags: string[]): 'safe' | 'caution' | 'avoid' {
  if (injuryFlags.length === 0) return 'safe';
  // If any of Kyle's injuries match, it's avoid
  const kyleConflicts = injuryFlags.filter(f => KYLE_INJURIES.includes(f as InjuryFlag));
  if (kyleConflicts.length > 0) return 'avoid';
  return 'caution';
}

export function getSafetyColor(safety: 'safe' | 'caution' | 'avoid'): string {
  switch (safety) {
    case 'safe': return '#16a34a';
    case 'caution': return '#d97706';
    case 'avoid': return '#dc2626';
  }
}

export function getSafetyLabel(safety: 'safe' | 'caution' | 'avoid'): string {
  switch (safety) {
    case 'safe': return 'Safe for Kyle';
    case 'caution': return 'Use Caution';
    case 'avoid': return 'Avoid — Injury Risk';
  }
}
