'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface GeneratedExercise {
  exercise_id: string;
  name: string;
  category: string;
  equipment: string;
  muscle_primary: string;
  sets: number;
  reps: string;
  notes: string | null;
  injury_safe_notes: string | null;
}

interface GeneratedWorkout {
  id: string;
  title: string;
  type: string;
  date: string;
  exercises: GeneratedExercise[];
  checkinNote: string | null;
}

export default function GeneratePage() {
  const router = useRouter();
  const [sessionType, setSessionType] = useState('upper');
  const [duration, setDuration] = useState(45);
  const [intensity, setIntensity] = useState('moderate');
  const [generating, setGenerating] = useState(false);
  const [workout, setWorkout] = useState<GeneratedWorkout | null>(null);
  const [saving, setSaving] = useState(false);

  async function generate() {
    setGenerating(true);
    const params = new URLSearchParams({ type: sessionType, duration: String(duration), intensity });
    const res = await fetch(`/api/generate-workout?${params}`);
    const data = await res.json();
    setWorkout(data);
    setGenerating(false);
  }

  async function saveAndStart() {
    if (!workout) return;
    setSaving(true);
    await fetch('/api/workouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: workout.date,
        title: workout.title,
        type: workout.type,
        status: 'planned',
        exercises: workout.exercises.map(e => ({
          exercise_id: e.exercise_id,
          sets_planned: e.sets,
        })),
      }),
    });
    router.push('/today');
  }

  return (
    <div className="px-4 py-6 pb-24">
      <h1 className="text-2xl font-bold mb-4">Generate Workout</h1>

      {!workout ? (
        <div className="space-y-4">
          {/* Session type */}
          <div className="bg-card rounded-xl border border-border p-4">
            <label className="text-sm font-medium block mb-3">Session Type</label>
            <div className="grid grid-cols-2 gap-2">
              {['upper', 'lower', 'full', 'pt'].map(type => (
                <button
                  key={type}
                  onClick={() => setSessionType(type)}
                  className={`py-3 rounded-xl text-sm font-medium capitalize min-h-[48px] transition-colors ${
                    sessionType === type ? 'bg-accent text-white' : 'bg-bg border border-border text-secondary'
                  }`}
                >
                  {type === 'upper' ? 'Upper Body' : type === 'lower' ? 'Lower Body' : type === 'full' ? 'Full Body' : 'PT Only'}
                </button>
              ))}
            </div>
          </div>

          {/* Duration */}
          <div className="bg-card rounded-xl border border-border p-4">
            <label className="text-sm font-medium block mb-3">Duration</label>
            <div className="flex gap-2">
              {[30, 45, 60, 90].map(d => (
                <button
                  key={d}
                  onClick={() => setDuration(d)}
                  className={`flex-1 py-3 rounded-xl text-sm font-medium min-h-[48px] transition-colors ${
                    duration === d ? 'bg-accent text-white' : 'bg-bg border border-border text-secondary'
                  }`}
                >
                  {d}min
                </button>
              ))}
            </div>
          </div>

          {/* Intensity */}
          <div className="bg-card rounded-xl border border-border p-4">
            <label className="text-sm font-medium block mb-3">Intensity</label>
            <div className="flex gap-2">
              {['light', 'moderate', 'heavy'].map(i => (
                <button
                  key={i}
                  onClick={() => setIntensity(i)}
                  className={`flex-1 py-3 rounded-xl text-sm font-medium capitalize min-h-[48px] transition-colors ${
                    intensity === i ? 'bg-accent text-white' : 'bg-bg border border-border text-secondary'
                  }`}
                >
                  {i}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={generate}
            disabled={generating}
            className="w-full bg-accent text-white font-semibold py-3 rounded-xl text-base min-h-[48px] disabled:opacity-50"
          >
            {generating ? 'Generating...' : 'Generate'}
          </button>
        </div>
      ) : (
        <div>
          {/* Generated workout */}
          {workout.checkinNote && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-4">
              <p className="text-sm text-caution">{workout.checkinNote}</p>
            </div>
          )}

          <div className="bg-card rounded-xl border border-border p-4 mb-4">
            <h2 className="text-xl font-bold">{workout.title}</h2>
            <p className="text-secondary text-sm capitalize">{workout.type} · {workout.exercises.length} exercises</p>
          </div>

          <div className="space-y-2 mb-6">
            {workout.exercises.map((ex, i) => (
              <div key={i} className="bg-card rounded-xl border border-border p-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="font-semibold">{ex.name}</p>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-accent-light text-accent capitalize">{ex.category}</span>
                </div>
                <p className="text-sm text-secondary">{ex.sets} sets × {ex.reps} · {ex.equipment}</p>
                {ex.injury_safe_notes && (
                  <p className="text-xs text-caution mt-1">⚠️ {ex.injury_safe_notes}</p>
                )}
              </div>
            ))}
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setWorkout(null)}
              className="flex-1 border border-border py-3 rounded-xl font-medium min-h-[48px]"
            >
              Regenerate
            </button>
            <button
              onClick={saveAndStart}
              disabled={saving}
              className="flex-1 bg-accent text-white py-3 rounded-xl font-semibold min-h-[48px] disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save & Start'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
