// src/components/HabitModal.jsx
import { useState, useEffect } from 'react';

const CATEGORIES  = ['Health', 'Study', 'Skills', 'Personal Growth'];
const DIFFICULTIES= ['easy', 'medium', 'hard'];
const TIME_BLOCKS = ['Morning', 'Afternoon', 'Evening', 'Anytime'];

export default function HabitModal({ habit, onSave, onClose }) {
  const [form, setForm] = useState({
    name: '', category: 'Health', difficulty: 'easy',
    timeBlock: 'Morning', duration: '', description: '', isPriority: false
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (habit) {
      setForm({
        name:        habit.name        || '',
        category:    habit.category    || 'Health',
        difficulty:  habit.difficulty  || 'easy',
        timeBlock:   habit.timeBlock   || 'Morning',
        duration:    habit.duration    || '',
        description: habit.description || '',
        isPriority:  habit.isPriority  || false,
      });
    }
  }, [habit]);

  const handle = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(p => ({ ...p, [name]: type === 'checkbox' ? checked : value }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    await onSave({ ...form, duration: parseInt(form.duration) || 0 });
    setSaving(false);
  };

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal glass-card">
        <div className="modal-header">
          <h2>{habit?._id ? 'Edit Habit' : 'Add New Habit'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form className="modal-form" onSubmit={submit}>
          <div className="form-group">
            <label>Habit Name *</label>
            <input name="name" value={form.name} onChange={handle}
              placeholder="e.g., Read 30 minutes" required autoFocus />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Category</label>
              <select name="category" value={form.category} onChange={handle}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Difficulty</label>
              <select name="difficulty" value={form.difficulty} onChange={handle}>
                <option value="easy">🟢 Easy</option>
                <option value="medium">🟡 Medium</option>
                <option value="hard">🔴 Hard</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Time Block</label>
              <select name="timeBlock" value={form.timeBlock} onChange={handle}>
                {TIME_BLOCKS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Duration (min)</label>
              <input name="duration" type="number" value={form.duration}
                onChange={handle} placeholder="30" min="0" max="480" />
            </div>
          </div>

          <div className="form-group">
            <label>Notes / Why this habit?</label>
            <textarea name="description" value={form.description} onChange={handle}
              placeholder="Why is this important to you?" rows={2} />
          </div>

          <div className="form-check">
            <input type="checkbox" id="isPriority" name="isPriority"
              checked={form.isPriority} onChange={handle} />
            <label htmlFor="isPriority">⭐ High Priority (80/20 Habit)</label>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-accent" disabled={saving}>
              {saving ? 'Saving…' : (habit?._id ? 'Update Habit' : 'Add Habit')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
