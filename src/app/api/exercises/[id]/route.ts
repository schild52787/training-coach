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
  const exercise = db.prepare('SELECT * FROM exercises WHERE id = ?').get(id);
  if (!exercise) {
    return NextResponse.json({ error: 'Exercise not found' }, { status: 404 });
  }

  // Get PR for this exercise
  const pr = db.prepare('SELECT * FROM personal_records WHERE exercise_id = ? ORDER BY weight_lbs DESC LIMIT 1').get(id);

  // Get last 5 performances
  const history = db.prepare(`
    SELECT s.weight_lbs, s.reps, s.rpe, w.date
    FROM sets s
    JOIN workout_exercises we ON s.workout_exercise_id = we.id
    JOIN workouts w ON we.workout_id = w.id
    WHERE we.exercise_id = ?
    ORDER BY s.completed_at DESC
    LIMIT 20
  `).all(id);

  return NextResponse.json({ exercise, pr, history });
}
