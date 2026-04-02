'use client';

import { useState, useEffect } from 'react';

interface PTExercise {
  id: string;
  name: string;
  instructions: string | null;
  injury_safe_notes: string | null;
  muscle_primary: string;
}

const PT_CATEGORIES: Record<string, string[]> = {
  'Cervical': ['ex-pt-cervical-retraction', 'ex-pt-nerve-glide'],
  'Scapular': ['ex-pt-wall-slides', 'ex-pt-prone-y', 'ex-pt-prone-t', 'ex-pt-prone-w', 'ex-pt-serratus-punch'],
  'Shoulder': ['ex-pt-band-pull-apart', 'ex-pt-lower-trap', 'ex-pt-thoracic-rotation'],
  'Ankle/Knee': ['ex-pt-ankle-circles', 'ex-pt-ankle-dorsiflexion', 'ex-pt-hip-flexor-stretch'],
  'Core': ['ex-pt-dead-bug', 'ex-pt-pallof'],
};

const SET_REPS: Record<string, string> = {
  'ex-pt-cervical-retraction': '3 × 10 reps',
  'ex-pt-nerve-glide': '2 × 5 each arm',
  'ex-pt-wall-slides': '3 × 10 reps',
  'ex-pt-prone-y': '3 × 10 reps',
  'ex-pt-prone-t': '3 × 10 reps',
  'ex-pt-prone-w': '3 × 10 reps',
  'ex-pt-serratus-punch': '3 × 12 reps',
  'ex-pt-band-pull-apart': '3 × 15 reps',
  'ex-pt-lower-trap': '3 × 10 reps',
  'ex-pt-thoracic-rotation': '10 each side',
  'ex-pt-ankle-circles': '10 each direction',
  'ex-pt-ankle-dorsiflexion': '3 × 10 each ankle',
  'ex-pt-hip-flexor-stretch': '30 sec each side',
  'ex-pt-dead-bug': '3 × 10 each side',
  'ex-pt-pallof': '3 × 10 each side',
};

export default function PTPage() {
  const [exercises, setExercises] = useState<PTExercise[]>([]);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/exercises?category=pt').then(r => r.json()).then(data => {
      setExercises(data);
      setLoading(false);
    });
  }, []);

  function toggleComplete(id: string) {
    setCompleted(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function markAllComplete() {
    setCompleted(new Set(exercises.map(e => e.id)));
  }

  const allComplete = exercises.length > 0 && completed.size === exercises.length;

  if (loading) {
    return (
      <div className="px-4 py-6 animate-pulse">
        <div className="h-8 bg-card rounded w-2/3 mb-4" />
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map(i => <div key={i} className="h-20 bg-card rounded-xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 pb-24">
      <h1 className="text-2xl font-bold mb-1">PT Daily Protocol</h1>
      <p className="text-secondary text-sm mb-6">15-20 min — do before or after every session</p>

      {Object.entries(PT_CATEGORIES).map(([category, ids]) => {
        const categoryExercises = ids.map(id => exercises.find(e => e.id === id)).filter(Boolean) as PTExercise[];
        if (categoryExercises.length === 0) return null;

        return (
          <div key={category} className="mb-6">
            <h2 className="text-sm font-semibold text-secondary uppercase tracking-wider mb-3">{category}</h2>
            <div className="space-y-2">
              {categoryExercises.map(ex => (
                <div
                  key={ex.id}
                  className={`bg-card rounded-xl border border-border p-4 transition-colors ${completed.has(ex.id) ? 'opacity-60' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => toggleComplete(ex.id)}
                      className={`w-6 h-6 rounded-full border-2 flex-shrink-0 mt-0.5 flex items-center justify-center transition-colors ${
                        completed.has(ex.id) ? 'bg-accent border-accent text-white' : 'border-border'
                      }`}
                    >
                      {completed.has(ex.id) && <span className="text-xs">✓</span>}
                    </button>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className={`font-medium ${completed.has(ex.id) ? 'line-through text-secondary' : ''}`}>{ex.name}</p>
                        <span className="text-xs text-accent font-medium">{SET_REPS[ex.id] || '3 × 10'}</span>
                      </div>
                      {ex.instructions && (
                        <p className="text-xs text-secondary mt-1 line-clamp-2">
                          {ex.instructions.split('\n')[0]?.replace(/^\d+\.\s*/, '')}
                        </p>
                      )}
                      {/* Video placeholder */}
                      <div className="mt-2 bg-bg rounded-lg h-12 flex items-center justify-center">
                        <span className="text-secondary text-xs">▶ Video guide</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      <button
        onClick={markAllComplete}
        disabled={allComplete}
        className={`w-full py-3 rounded-xl font-semibold min-h-[48px] transition-colors ${
          allComplete
            ? 'bg-green-100 text-safe'
            : 'bg-accent text-white'
        }`}
      >
        {allComplete ? 'All Complete ✓' : 'Mark All Complete'}
      </button>
    </div>
  );
}
