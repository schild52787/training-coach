import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';
import { seedIfEmpty } from '@/lib/seed';

export async function POST(req: NextRequest) {
  seedIfEmpty();
  const db = getDb();
  const body = await req.json();
  const id = generateId();
  const now = Date.now();

  // Get current max set_number for this workout exercise
  const maxSet = db.prepare(
    'SELECT COALESCE(MAX(set_number), 0) as max_num FROM sets WHERE workout_exercise_id = ?'
  ).get(body.workout_exercise_id) as { max_num: number };

  const setNumber = body.set_number || maxSet.max_num + 1;

  db.prepare(`
    INSERT INTO sets (id, workout_exercise_id, set_number, weight_lbs, reps, rpe, notes, completed_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, body.workout_exercise_id, setNumber, body.weight_lbs, body.reps, body.rpe || null, body.notes || null, now);

  // Update sets_completed count
  const completedCount = db.prepare(
    'SELECT COUNT(*) as c FROM sets WHERE workout_exercise_id = ?'
  ).get(body.workout_exercise_id) as { c: number };

  db.prepare('UPDATE workout_exercises SET sets_completed = ? WHERE id = ?')
    .run(completedCount.c, body.workout_exercise_id);

  const set = db.prepare('SELECT * FROM sets WHERE id = ?').get(id);

  // Check if this is a PR
  const we = db.prepare('SELECT exercise_id FROM workout_exercises WHERE id = ?')
    .get(body.workout_exercise_id) as { exercise_id: string } | undefined;

  let isPR = false;
  if (we) {
    const existingPR = db.prepare(
      'SELECT * FROM personal_records WHERE exercise_id = ? ORDER BY weight_lbs DESC LIMIT 1'
    ).get(we.exercise_id) as { weight_lbs: number } | undefined;

    if (!existingPR || body.weight_lbs > existingPR.weight_lbs) {
      isPR = true;
    }
  }

  return NextResponse.json({ set, isPR }, { status: 201 });
}
