'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

interface Exercise {
  id: string;
  name: string;
  category: string;
  equipment: string;
  muscle_primary: string;
  injury_flags: string;
  injury_safe_notes: string | null;
  is_pt_exercise: number;
}

const CATEGORIES = ['all', 'push', 'pull', 'legs', 'core', 'cardio', 'pt'];
const KYLE_INJURIES = ['bilateral_ac', 'cervical_disc', 'cervical_arthritis', 'right_bicep_tendonitis', 'right_ankle', 'right_knee_meniscus'];

function ExercisesContent() {
  const searchParams = useSearchParams();
  const addToWorkout = searchParams.get('addTo');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [category, setCategory] = useState('all');
  const [safeOnly, setSafeOnly] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== 'all') params.set('category', category);
    fetch(`/api/exercises?${params}`).then(r => r.json()).then(data => {
      setExercises(data);
      setLoading(false);
    });
  }, [category]);

  const filteredExercises = safeOnly
    ? exercises.filter(ex => {
        const flags = JSON.parse(ex.injury_flags || '[]') as string[];
        return !flags.some(f => KYLE_INJURIES.includes(f));
      })
    : exercises;

  async function addExerciseToWorkout(exerciseId: string) {
    if (!addToWorkout) return;
    await fetch(`/api/workouts/${addToWorkout}/exercises`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ exercise_id: exerciseId, sets_planned: 3 }),
    });
    window.history.back();
  }

  function getSafety(flags: string[]): 'safe' | 'caution' | 'avoid' {
    if (flags.length === 0) return 'safe';
    if (flags.some(f => KYLE_INJURIES.includes(f))) return 'avoid';
    return 'caution';
  }

  return (
    <div className="px-4 py-6">
      <h1 className="text-2xl font-bold mb-4">Exercises</h1>

      {/* Filter bar */}
      <div className="flex gap-2 overflow-x-auto pb-3 mb-3 -mx-4 px-4 no-scrollbar">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap capitalize transition-colors min-h-[40px] ${
              category === cat
                ? 'bg-accent text-white'
                : 'bg-card border border-border text-secondary'
            }`}
          >
            {cat === 'all' ? 'All' : cat.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Safe toggle */}
      <div className="flex items-center justify-between mb-4 bg-card rounded-xl border border-border p-3">
        <span className="text-sm font-medium">Kyle-safe only</span>
        <button
          onClick={() => setSafeOnly(!safeOnly)}
          className={`w-12 h-7 rounded-full transition-colors relative ${safeOnly ? 'bg-accent' : 'bg-gray-300'}`}
        >
          <span className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform ${safeOnly ? 'left-[22px]' : 'left-0.5'}`} />
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="bg-card rounded-xl border border-border p-4 animate-pulse">
              <div className="h-5 bg-bg rounded w-2/3 mb-2" />
              <div className="h-4 bg-bg rounded w-1/3" />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {filteredExercises.map(ex => {
            const flags = JSON.parse(ex.injury_flags || '[]') as string[];
            const safety = getSafety(flags);
            return (
              <div key={ex.id} className="bg-card rounded-xl border border-border p-4">
                <div className="flex items-start justify-between">
                  <Link href={`/exercises/${ex.id}`} className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold">{ex.name}</p>
                      {safety === 'safe' && <span className="text-safe text-sm">✅</span>}
                      {safety === 'caution' && <span className="text-caution text-sm">⚠️</span>}
                      {safety === 'avoid' && <span className="text-warning text-sm">❌</span>}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-accent-light text-accent capitalize">{ex.category}</span>
                      <span className="text-xs text-secondary">{ex.muscle_primary}</span>
                      <span className="text-xs text-secondary">· {ex.equipment}</span>
                    </div>
                    {ex.injury_safe_notes && safety !== 'safe' && (
                      <p className="text-xs text-caution mt-1">{ex.injury_safe_notes}</p>
                    )}
                  </Link>
                  {addToWorkout && safety !== 'avoid' && (
                    <button
                      onClick={() => addExerciseToWorkout(ex.id)}
                      className="bg-accent text-white text-sm px-3 py-2 rounded-lg ml-2 min-h-[40px]"
                    >
                      + Add
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {filteredExercises.length === 0 && (
            <p className="text-center text-secondary py-8">No exercises found</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function ExercisesPage() {
  return (
    <Suspense fallback={<div className="px-4 py-6"><div className="animate-pulse h-8 bg-card rounded w-1/3" /></div>}>
      <ExercisesContent />
    </Suspense>
  );
}
