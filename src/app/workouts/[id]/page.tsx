'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';

interface SetData {
  id: string;
  set_number: number;
  weight_lbs: number;
  reps: number;
  rpe: number | null;
}

interface WorkoutExercise {
  id: string;
  name: string;
  category: string;
  muscle_primary: string;
  sets_planned: number;
  sets_completed: number;
  sets: SetData[];
}

interface WorkoutDetail {
  id: string;
  date: string;
  title: string;
  type: string;
  status: string;
  duration_minutes: number | null;
  notes: string | null;
  exercises: WorkoutExercise[];
}

export default function WorkoutDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [workout, setWorkout] = useState<WorkoutDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/workouts/${id}`).then(r => r.json()).then(data => {
      setWorkout(data);
      setLoading(false);
    });
  }, [id]);

  if (loading || !workout) {
    return (
      <div className="px-4 py-6 animate-pulse">
        <div className="h-8 bg-card rounded w-2/3 mb-4" />
        <div className="h-40 bg-card rounded-xl" />
      </div>
    );
  }

  const totalVolume = workout.exercises.reduce((total, we) => {
    return total + we.sets.reduce((s, set) => s + (set.weight_lbs * set.reps), 0);
  }, 0);

  return (
    <div className="px-4 py-6 pb-24">
      <Link href="/workouts" className="text-accent text-sm mb-4 inline-block">← Back to workouts</Link>

      <h1 className="text-2xl font-bold mb-1">{workout.title}</h1>
      <p className="text-secondary mb-4">
        {new Date(workout.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
      </p>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-card rounded-xl border border-border p-3 text-center">
          <p className="text-lg font-bold text-accent">{workout.duration_minutes || '—'}</p>
          <p className="text-xs text-secondary">Minutes</p>
        </div>
        <div className="bg-card rounded-xl border border-border p-3 text-center">
          <p className="text-lg font-bold text-accent">{workout.exercises.length}</p>
          <p className="text-xs text-secondary">Exercises</p>
        </div>
        <div className="bg-card rounded-xl border border-border p-3 text-center">
          <p className="text-lg font-bold text-accent">{totalVolume > 1000 ? `${(totalVolume / 1000).toFixed(1)}k` : totalVolume}</p>
          <p className="text-xs text-secondary">Volume (lbs)</p>
        </div>
      </div>

      {/* Notes */}
      {workout.notes && (
        <div className="bg-card rounded-xl border border-border p-4 mb-4">
          <p className="text-sm text-secondary">{workout.notes}</p>
        </div>
      )}

      {/* Exercises */}
      <div className="space-y-3">
        {workout.exercises.map(we => (
          <div key={we.id} className="bg-card rounded-xl border border-border p-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <p className="font-semibold">{we.name}</p>
                <span className="text-xs text-secondary capitalize">{we.muscle_primary}</span>
              </div>
              <span className="text-xs px-2 py-0.5 rounded-full bg-accent-light text-accent capitalize">{we.category}</span>
            </div>
            {we.sets.length > 0 ? (
              <div className="space-y-1">
                {we.sets.map(s => (
                  <div key={s.id} className="flex items-center gap-4 text-sm">
                    <span className="text-safe">✓</span>
                    <span className="text-secondary w-12">Set {s.set_number}</span>
                    <span className="font-medium">{s.weight_lbs} lbs × {s.reps}</span>
                    {s.rpe && <span className="text-secondary">RPE {s.rpe}</span>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-secondary">Planned: {we.sets_planned} sets</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
