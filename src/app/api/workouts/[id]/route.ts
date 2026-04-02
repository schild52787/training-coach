import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { seedIfEmpty } from '@/lib/seed';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  seedIfEmpty();
  const db = getDb();
  const { id } = await params;

  const workout = db.prepare('SELECT * FROM workouts WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!workout) {
    return NextResponse.json({ error: 'Workout not found' }, { status: 404 });
  }

  const exercises = db.prepare(`
    SELECT we.*, e.name, e.category, e.equipment, e.muscle_primary, e.injury_flags, e.injury_safe_notes
    FROM workout_exercises we
    JOIN exercises e ON we.exercise_id = e.id
    WHERE we.workout_id = ?
    ORDER BY we.order_index
  `).all(id) as Array<Record<string, unknown>>;

  // Get sets for each workout exercise
  const exercisesWithSets = exercises.map(we => {
    const sets = db.prepare(`
      SELECT * FROM sets WHERE workout_exercise_id = ? ORDER BY set_number
    `).all(we.id as string);

    // Get previous performance
    const prevPerformance = db.prepare(`
      SELECT s.weight_lbs, s.reps
      FROM sets s
      JOIN workout_exercises we2 ON s.workout_exercise_id = we2.id
      JOIN workouts w ON we2.workout_id = w.id
      WHERE we2.exercise_id = ? AND w.date < ? AND w.status = 'completed'
      ORDER BY w.date DESC, s.set_number ASC
      LIMIT 5
    `).all(we.exercise_id as string, workout.date as string);

    return { ...we, sets, prevPerformance };
  });

  return NextResponse.json({ ...workout, exercises: exercisesWithSets });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  seedIfEmpty();
  const db = getDb();
  const { id } = await params;
  const body = await req.json();

  const updates: string[] = [];
  const values: unknown[] = [];

  if (body.status !== undefined) { updates.push('status = ?'); values.push(body.status); }
  if (body.notes !== undefined) { updates.push('notes = ?'); values.push(body.notes); }
  if (body.duration_minutes !== undefined) { updates.push('duration_minutes = ?'); values.push(body.duration_minutes); }
  if (body.title !== undefined) { updates.push('title = ?'); values.push(body.title); }

  if (updates.length > 0) {
    values.push(id);
    db.prepare(`UPDATE workouts SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  }

  const workout = db.prepare('SELECT * FROM workouts WHERE id = ?').get(id);
  return NextResponse.json(workout);
}
