import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { TripSettings } from '../types';

interface TripSettingsModalProps {
  open: boolean;
  settings: Omit<TripSettings, 'ownerId' | 'updatedAt'>;
  onClose: () => void;
  onSave: (next: Omit<TripSettings, 'ownerId' | 'updatedAt'>) => Promise<void>;
}

export function TripSettingsModal({ open, settings, onClose, onSave }: TripSettingsModalProps) {
  const [title, setTitle] = useState(settings.title);
  const [subtitle, setSubtitle] = useState(settings.subtitle);
  const [targetWindowLabel, setTargetWindowLabel] = useState(settings.targetWindowLabel);
  const [rsvpDeadline, setRsvpDeadline] = useState(settings.rsvpDeadline);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        title: title.trim() || 'Asia Family Vacation Planner',
        subtitle: subtitle.trim(),
        targetWindowLabel: targetWindowLabel.trim() || 'Summer 2027',
        rsvpDeadline: rsvpDeadline.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm">
      <div className="card w-full max-w-lg p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-ink">Trip Details</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate hover:bg-cream hover:text-ink"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">Trip Title</label>
            <input
              type="text"
              maxLength={120}
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">Target Window Label</label>
            <input
              type="text"
              maxLength={80}
              placeholder="e.g., Summer 2027"
              value={targetWindowLabel}
              onChange={(e) => setTargetWindowLabel(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              Welcome Message for Families
            </label>
            <textarea
              rows={3}
              maxLength={400}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              Response Deadline (Optional)
            </label>
            <input
              type="date"
              value={rsvpDeadline}
              onChange={(e) => setRsvpDeadline(e.target.value)}
              className="input-field"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving…' : 'Save Details'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
