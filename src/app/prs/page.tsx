'use client';

import { useState, useEffect } from 'react';

interface PR {
  id: string;
  exercise_id: string;
  exercise_name: string;
  category: string;
  muscle_primary: string;
  weight_lbs: number;
  reps: number;
  achieved_date: string;
  notes: string | null;
}

interface Exercise {
  id: string;
  name: string;
}

export default function PRsPage() {
  const [prs, setPrs] = useState<PR[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [formData, setFormData] = useState({ exercise_id: '', weight_lbs: 0, reps: 0, notes: '' });

  useEffect(() => {
    fetch('/api/prs').then(r => r.json()).then(data => { setPrs(data); setLoading(false); });
    fetch('/api/exercises?safe_for_kyle=true').then(r => r.json()).then(setExercises);
  }, []);

  async function savePR() {
    if (!formData.exercise_id || formData.weight_lbs <= 0) return;
    await fetch('/api/prs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });
    const data = await fetch('/api/prs').then(r => r.json());
    setPrs(data);
    setShowForm(false);
    setFormData({ exercise_id: '', weight_lbs: 0, reps: 0, notes: '' });
  }

  return (
    <div className="px-4 py-6 pb-24">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Personal Records</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-accent text-white text-sm px-4 py-2 rounded-lg font-medium min-h-[40px]"
        >
          + Log PR
        </button>
      </div>

      {showForm && (
        <div className="bg-card rounded-xl border border-border p-4 mb-4">
          <div className="space-y-3">
            <select
              value={formData.exercise_id}
              onChange={e => setFormData(f => ({ ...f, exercise_id: e.target.value }))}
              className="w-full border border-border rounded-lg p-3 bg-bg text-sm"
            >
              <option value="">Select exercise...</option>
              {exercises.map(ex => (
                <option key={ex.id} value={ex.id}>{ex.name}</option>
              ))}
            </select>
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="text-xs text-secondary">Weight (lbs)</label>
                <input
                  type="number"
                  value={formData.weight_lbs || ''}
                  onChange={e => setFormData(f => ({ ...f, weight_lbs: parseFloat(e.target.value) || 0 }))}
                  className="w-full border border-border rounded-lg p-2 bg-bg"
                  step={5}
                />
              </div>
              <div className="flex-1">
                <label className="text-xs text-secondary">Reps</label>
                <input
                  type="number"
                  value={formData.reps || ''}
                  onChange={e => setFormData(f => ({ ...f, reps: parseInt(e.target.value) || 0 }))}
                  className="w-full border border-border rounded-lg p-2 bg-bg"
                />
              </div>
            </div>
            <input
              type="text"
              placeholder="Notes (optional)"
              value={formData.notes}
              onChange={e => setFormData(f => ({ ...f, notes: e.target.value }))}
              className="w-full border border-border rounded-lg p-3 bg-bg text-sm"
            />
            <button
              onClick={savePR}
              className="w-full bg-accent text-white font-semibold py-3 rounded-xl min-h-[48px]"
            >
              Save PR
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-card rounded-xl border border-border p-4 animate-pulse">
              <div className="h-5 bg-bg rounded w-1/2 mb-2" />
              <div className="h-4 bg-bg rounded w-1/3" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {prs.map(pr => (
            <div key={pr.id} className="bg-card rounded-xl border border-border p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold">{pr.exercise_name}</p>
                  <p className="text-2xl font-bold text-accent mt-1">{pr.weight_lbs} lbs × {pr.reps}</p>
                  <p className="text-sm text-secondary mt-1">
                    {new Date(pr.achieved_date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    {pr.notes && ` · ${pr.notes}`}
                  </p>
                </div>
                <span className="text-3xl">🏆</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
