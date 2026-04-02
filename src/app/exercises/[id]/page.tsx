'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';

interface Exercise {
  id: string;
  name: string;
  category: string;
  equipment: string;
  muscle_primary: string;
  muscle_secondary: string | null;
  injury_flags: string;
  injury_safe_notes: string | null;
  instructions: string | null;
  is_pt_exercise: number;
}

interface PR {
  id: string;
  weight_lbs: number;
  reps: number;
  achieved_date: string;
  notes: string | null;
}

interface HistoryEntry {
  weight_lbs: number;
  reps: number;
  rpe: number | null;
  date: string;
}

const KYLE_INJURIES = ['bilateral_ac', 'cervical_disc', 'cervical_arthritis', 'right_bicep_tendonitis', 'right_ankle', 'right_knee_meniscus'];

export default function ExerciseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [pr, setPr] = useState<PR | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/exercises/${id}`).then(r => r.json()).then(data => {
      setExercise(data.exercise);
      setPr(data.pr);
      setHistory(data.history || []);
      setLoading(false);
    });
  }, [id]);

  if (loading || !exercise) {
    return (
      <div className="px-4 py-6 animate-pulse">
        <div className="h-8 bg-card rounded w-2/3 mb-4" />
        <div className="h-20 bg-card rounded-xl mb-4" />
      </div>
    );
  }

  const flags = JSON.parse(exercise.injury_flags || '[]') as string[];
  const hasConflict = flags.some(f => KYLE_INJURIES.includes(f));
  const safety = flags.length === 0 ? 'safe' : hasConflict ? 'avoid' : 'caution';

  const instructions = exercise.instructions?.split('\n').filter(Boolean) || [];

  // Group history by date for chart
  const historyByDate = history.reduce((acc, h) => {
    if (!acc[h.date]) acc[h.date] = [];
    acc[h.date].push(h);
    return acc;
  }, {} as Record<string, HistoryEntry[]>);
  const dates = Object.keys(historyByDate).slice(0, 5);
  const maxWeight = Math.max(...history.map(h => h.weight_lbs), 1);

  return (
    <div className="px-4 py-6 pb-24">
      <Link href="/exercises" className="text-accent text-sm mb-4 inline-block">← Back to exercises</Link>

      <h1 className="text-2xl font-bold mb-3">{exercise.name}</h1>

      {/* Safety banner */}
      <div className={`rounded-xl p-4 mb-4 ${
        safety === 'safe' ? 'bg-green-50 border border-green-200' :
        safety === 'avoid' ? 'bg-red-50 border border-red-200' :
        'bg-amber-50 border border-amber-200'
      }`}>
        <div className="flex items-center gap-2">
          <span className="text-lg">{safety === 'safe' ? '✅' : safety === 'avoid' ? '❌' : '⚠️'}</span>
          <span className={`font-semibold ${
            safety === 'safe' ? 'text-safe' : safety === 'avoid' ? 'text-warning' : 'text-caution'
          }`}>
            {safety === 'safe' ? 'Safe for Kyle' : safety === 'avoid' ? 'Avoid — Injury Risk' : 'Use Caution'}
          </span>
        </div>
        {exercise.injury_safe_notes && (
          <p className="text-sm mt-2 text-primary">{exercise.injury_safe_notes}</p>
        )}
      </div>

      {/* Details */}
      <div className="bg-card rounded-xl border border-border p-4 mb-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs text-secondary uppercase">Category</p>
            <p className="font-medium capitalize">{exercise.category}</p>
          </div>
          <div>
            <p className="text-xs text-secondary uppercase">Equipment</p>
            <p className="font-medium capitalize">{exercise.equipment}</p>
          </div>
          <div>
            <p className="text-xs text-secondary uppercase">Primary</p>
            <p className="font-medium">{exercise.muscle_primary}</p>
          </div>
          {exercise.muscle_secondary && (
            <div>
              <p className="text-xs text-secondary uppercase">Secondary</p>
              <p className="font-medium">{exercise.muscle_secondary}</p>
            </div>
          )}
        </div>
      </div>

      {/* Instructions */}
      {instructions.length > 0 && (
        <div className="bg-card rounded-xl border border-border p-4 mb-4">
          <h3 className="font-semibold mb-3">Instructions</h3>
          <ol className="space-y-2">
            {instructions.map((step, i) => (
              <li key={i} className="text-sm text-secondary flex gap-2">
                <span className="text-accent font-bold">{i + 1}.</span>
                {step.replace(/^\d+\.\s*/, '')}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* PR */}
      {pr && (
        <div className="bg-amber-50 rounded-xl border border-amber-200 p-4 mb-4">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xl">🏆</span>
            <h3 className="font-semibold">Personal Record</h3>
          </div>
          <p className="text-lg font-bold">{pr.weight_lbs} lbs × {pr.reps} reps</p>
          <p className="text-sm text-secondary">
            {new Date(pr.achieved_date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            {pr.notes && ` · ${pr.notes}`}
          </p>
        </div>
      )}

      {/* History chart */}
      {dates.length > 0 && (
        <div className="bg-card rounded-xl border border-border p-4">
          <h3 className="font-semibold mb-3">Recent Performance</h3>
          <div className="flex items-end gap-2 h-32">
            {dates.reverse().map(date => {
              const entries = historyByDate[date];
              const avgWeight = entries.reduce((s, e) => s + e.weight_lbs, 0) / entries.length;
              const height = (avgWeight / maxWeight) * 100;
              return (
                <div key={date} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs font-bold text-accent">{Math.round(avgWeight)}</span>
                  <div
                    className="w-full bg-accent rounded-t-md"
                    style={{ height: `${Math.max(height, 8)}%` }}
                  />
                  <span className="text-[10px] text-secondary">
                    {new Date(date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
