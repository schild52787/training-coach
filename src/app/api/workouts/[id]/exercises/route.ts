import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';
import { seedIfEmpty } from '@/lib/seed';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  seedIfEmpty();
  const db = getDb();
  const { id: workoutId } = await params;
  const body = await req.json();

  // Get current max order_index
  const maxOrder = db.prepare(
    'SELECT COALESCE(MAX(order_index), -1) as max_idx FROM workout_exercises WHERE workout_id = ?'
  ).get(workoutId) as { max_idx: number };

  const weId = generateId();
  db.prepare(`
    INSERT INTO workout_exercises (id, workout_id, exercise_id, sets_planned, sets_completed, order_index)
    VALUES (?, ?, ?, ?, 0, ?)
  `).run(weId, workoutId, body.exercise_id, body.sets_planned || 3, maxOrder.max_idx + 1);

  const result = db.prepare(`
    SELECT we.*, e.name, e.category, e.equipment, e.muscle_primary, e.injury_flags, e.injury_safe_notes
    FROM workout_exercises we
    JOIN exercises e ON we.exercise_id = e.id
    WHERE we.id = ?
  `).get(weId);

  return NextResponse.json(result, { status: 201 });
}
