import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';
import { seedIfEmpty } from '@/lib/seed';
import { KYLE_INJURIES } from '@/lib/injuries';

interface Exercise {
  id: string;
  name: string;
  category: string;
  equipment: string;
  muscle_primary: string;
  muscle_secondary: string | null;
  injury_flags: string;
  injury_safe_notes: string | null;
  is_pt_exercise: number;
}

export async function GET(req: NextRequest) {
  seedIfEmpty();
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const sessionType = searchParams.get('type') || 'upper';
  const duration = parseInt(searchParams.get('duration') || '45', 10);
  const intensity = searchParams.get('intensity') || 'moderate';

  // Check today's check-in
  const today = new Date().toISOString().split('T')[0];
  const checkin = db.prepare('SELECT * FROM checkins WHERE date = ?').get(today) as {
    neck_pain: number; energy: number;
  } | undefined;

  // If neck pain > 7, PT-only day
  let effectiveType = sessionType;
  let effectiveIntensity = intensity;

  if (checkin) {
    if (checkin.neck_pain > 7) {
      effectiveType = 'pt';
    }
    if (checkin.energy < 4) {
      effectiveIntensity = 'light';
    }
  }

  // Get recent workout history (last 3 days)
  const recentWorkouts = db.prepare(`
    SELECT w.type, we.exercise_id
    FROM workouts w
    JOIN workout_exercises we ON w.id = we.workout_id
    WHERE w.date >= date(?, '-3 days') AND w.date < ?
    AND w.status = 'completed'
  `).all(today, today) as Array<{ type: string; exercise_id: string }>;

  const recentExerciseIds = new Set(recentWorkouts.map(r => r.exercise_id));

  // Get all safe exercises
  const allExercises = db.prepare('SELECT * FROM exercises').all() as Exercise[];
  const safeExercises = allExercises.filter(ex => {
    const flags = JSON.parse(ex.injury_flags || '[]') as string[];
    return !flags.some(f => KYLE_INJURIES.includes(f as typeof KYLE_INJURIES[number]));
  });

  let selectedExercises: Array<{ exercise: Exercise; sets: number; reps: string; notes: string | null }> = [];

  if (effectiveType === 'pt') {
    // PT-only day
    const ptExercises = safeExercises.filter(e => e.is_pt_exercise === 1);
    selectedExercises = ptExercises.map(e => ({
      exercise: e,
      sets: 3,
      reps: '10-15',
      notes: e.injury_safe_notes,
    }));
  } else {
    // Determine categories based on type
    let categories: string[];
    if (effectiveType === 'upper') {
      categories = ['push', 'pull'];
    } else if (effectiveType === 'lower') {
      categories = ['legs'];
    } else {
      categories = ['push', 'pull', 'legs'];
    }

    // Target exercise count based on duration
    const targetCount = Math.min(Math.floor(duration / 8), 8);
    const exercisesPerCategory = Math.ceil(targetCount / categories.length);

    for (const cat of categories) {
      const catExercises = safeExercises.filter(e => e.category === cat && e.is_pt_exercise === 0);

      // Prefer exercises not done recently
      const fresh = catExercises.filter(e => !recentExerciseIds.has(e.id));
      const pool = fresh.length >= exercisesPerCategory ? fresh : catExercises;

      // Shuffle and pick
      const shuffled = pool.sort(() => Math.random() - 0.5);
      const picked = shuffled.slice(0, exercisesPerCategory);

      for (const ex of picked) {
        const setsCount = effectiveIntensity === 'light' ? 2 : effectiveIntensity === 'heavy' ? 4 : 3;
        const repsRange = effectiveIntensity === 'heavy' ? '6-8' : effectiveIntensity === 'light' ? '12-15' : '8-12';

        selectedExercises.push({
          exercise: ex,
          sets: setsCount,
          reps: repsRange,
          notes: ex.injury_safe_notes,
        });
      }
    }

    // Always add core
    const coreExercises = safeExercises.filter(e => e.category === 'core' && e.is_pt_exercise === 0);
    const coreShuffled = coreExercises.sort(() => Math.random() - 0.5);
    if (coreShuffled.length > 0) {
      selectedExercises.push({
        exercise: coreShuffled[0],
        sets: 3,
        reps: '10-12',
        notes: null,
      });
    }

    // Add 2 PT exercises as warmup/cooldown
    const ptExercises = safeExercises.filter(e => e.is_pt_exercise === 1);
    const ptShuffled = ptExercises.sort(() => Math.random() - 0.5).slice(0, 2);
    for (const pt of ptShuffled) {
      selectedExercises.unshift({
        exercise: pt,
        sets: 2,
        reps: '10-15',
        notes: pt.injury_safe_notes,
      });
    }
  }

  // Build title
  const typeLabel = effectiveType === 'pt' ? 'PT Protocol' :
    effectiveType === 'upper' ? 'Upper Body' :
    effectiveType === 'lower' ? 'Lower Body' : 'Full Body';

  const intensityLabel = effectiveIntensity === 'light' ? 'Light' :
    effectiveIntensity === 'heavy' ? 'Heavy' : '';

  const title = [intensityLabel, typeLabel].filter(Boolean).join(' ');
  const workoutId = generateId();

  return NextResponse.json({
    id: workoutId,
    title,
    type: effectiveType,
    date: today,
    exercises: selectedExercises.map(e => ({
      exercise_id: e.exercise.id,
      name: e.exercise.name,
      category: e.exercise.category,
      equipment: e.exercise.equipment,
      muscle_primary: e.exercise.muscle_primary,
      sets: e.sets,
      reps: e.reps,
      notes: e.notes,
      injury_flags: e.exercise.injury_flags,
      injury_safe_notes: e.exercise.injury_safe_notes,
    })),
    checkinNote: checkin && checkin.neck_pain > 7
      ? 'Neck pain is elevated — PT-only session recommended today.'
      : checkin && checkin.energy < 4
        ? 'Energy is low — lighter session generated.'
        : null,
  });
}
