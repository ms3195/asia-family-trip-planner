import { useEffect, useState, type FormEvent } from 'react';
import { X, RefreshCw, Copy, Check } from 'lucide-react';
import type { OrganizerTripSettings } from '../types';

interface TripSettingsModalProps {
  open: boolean;
  settings: OrganizerTripSettings | null;
  onClose: () => void;
  onSave: (next: {
    title: string;
    subtitle: string;
    targetWindowLabel: string;
    rsvpDeadline: string;
    inviteCode: string;
  }) => Promise<void>;
}

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'ASIA-';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function TripSettingsModal({ open, settings, onClose, onSave }: TripSettingsModalProps) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [targetWindowLabel, setTargetWindowLabel] = useState('');
  const [rsvpDeadline, setRsvpDeadline] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (open && settings) {
      setTitle(settings.title);
      setSubtitle(settings.subtitle);
      setTargetWindowLabel(settings.targetWindowLabel);
      setRsvpDeadline(settings.rsvpDeadline);
      setInviteCode(settings.inviteCode);
      setError(null);
    }
  }, [open, settings]);

  if (!open || !settings) return null;

  const uniqueInviteLink = `${window.location.origin}${window.location.pathname}?code=${encodeURIComponent(
    inviteCode.trim().toUpperCase()
  )}`;

  const handleCopyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(uniqueInviteLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      window.prompt('Copy this unique invite link:', uniqueInviteLink);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanedCode = inviteCode.trim().toUpperCase();
    if (cleanedCode.length < 4 || !/^[A-Z0-9_-]+$/.test(cleanedCode)) {
      setError('Invite code must be 4–32 letters, numbers, hyphens, or underscores.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        title: title.trim() || 'Asia Family Vacation Planner',
        subtitle: subtitle.trim(),
        targetWindowLabel: targetWindowLabel.trim() || 'Summer 2027',
        rsvpDeadline: rsvpDeadline.trim(),
        inviteCode: cleanedCode,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm">
      <div className="card w-full max-w-lg p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-ink">Trip Settings & Invite Code</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate hover:bg-cream hover:text-ink"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-xl border border-sand bg-cream/50 p-3.5 space-y-2.5">
            <label className="block text-xs font-semibold text-ink">
              Family Invite Code
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                minLength={4}
                maxLength={32}
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                className="input-field font-mono tracking-wider uppercase"
              />
              <button
                type="button"
                onClick={() => setInviteCode(generateInviteCode())}
                className="btn-secondary shrink-0 px-3"
                title="Generate a new invite code"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate">
              <span className="truncate font-mono">{uniqueInviteLink}</span>
              <button
                type="button"
                onClick={handleCopyInviteLink}
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-terracotta hover:underline"
              >
                {copiedLink ? <Check className="h-3 w-3 text-jade" /> : <Copy className="h-3 w-3" />}
                {copiedLink ? 'Copied' : 'Copy Link'}
              </button>
            </div>
          </div>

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

          <div className="grid gap-4 sm:grid-cols-2">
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
                Response Deadline (Optional)
              </label>
              <input
                type="date"
                value={rsvpDeadline}
                onChange={(e) => setRsvpDeadline(e.target.value)}
                className="input-field"
              />
            </div>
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

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving…' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
