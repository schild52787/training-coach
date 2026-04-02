import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { seedIfEmpty } from '@/lib/seed';

export async function GET() {
  seedIfEmpty();
  const db = getDb();
  const today = new Date();
  const dayOfWeek = today.getDay();

  // Start of this week (Sunday)
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - dayOfWeek);
  const startOfWeekStr = startOfWeek.toISOString().split('T')[0];

  // Start of this month
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const startOfMonthStr = startOfMonth.toISOString().split('T')[0];

  const workoutsThisWeek = db.prepare(
    "SELECT COUNT(*) as c FROM workouts WHERE date >= ? AND status = 'completed'"
  ).get(startOfWeekStr) as { c: number };

  const workoutsThisMonth = db.prepare(
    "SELECT COUNT(*) as c FROM workouts WHERE date >= ? AND status = 'completed'"
  ).get(startOfMonthStr) as { c: number };

  // Total volume this week
  const volumeThisWeek = db.prepare(`
    SELECT COALESCE(SUM(s.weight_lbs * s.reps), 0) as total
    FROM sets s
    JOIN workout_exercises we ON s.workout_exercise_id = we.id
    JOIN workouts w ON we.workout_id = w.id
    WHERE w.date >= ? AND w.status = 'completed'
  `).get(startOfWeekStr) as { total: number };

  // Streak: consecutive days with completed workouts going backwards
  const allDates = db.prepare(
    "SELECT DISTINCT date FROM workouts WHERE status = 'completed' ORDER BY date DESC"
  ).all() as Array<{ date: string }>;

  let streakDays = 0;
  const checkDate = new Date(today);
  for (let i = 0; i < 365; i++) {
    const dateStr = checkDate.toISOString().split('T')[0];
    if (allDates.some(d => d.date === dateStr)) {
      streakDays++;
    } else if (i > 0) {
      break; // Allow today to not have a workout yet
    }
    checkDate.setDate(checkDate.getDate() - 1);
  }

  return NextResponse.json({
    workoutsThisWeek: workoutsThisWeek.c,
    workoutsThisMonth: workoutsThisMonth.c,
    totalVolumeLbs: Math.round(volumeThisWeek.total),
    streakDays,
  });
}
