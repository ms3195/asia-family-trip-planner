import { useEffect, useState, type FormEvent } from 'react';
import { X, RefreshCw, Copy, Check, Plus, Trash2, MapPin, Users } from 'lucide-react';
import type { ItineraryLeg, OrganizerTripSettings } from '../types';
import { LOCATION_SUGGESTIONS, createItineraryLegRow } from '../constants';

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
    expectedFamilies: string[];
    itineraryLegs: ItineraryLeg[];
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
  const [expectedFamiliesText, setExpectedFamiliesText] = useState('');
  const [itineraryLegs, setItineraryLegs] = useState<ItineraryLeg[]>([]);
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
      setExpectedFamiliesText((settings.expectedFamilies ?? []).join('\n'));
      setItineraryLegs(settings.itineraryLegs ?? []);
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

  const handleAddLeg = () => {
    setItineraryLegs((prev) => [...prev, createItineraryLegRow()]);
  };

  const handleUpdateLeg = (id: string, patch: Partial<ItineraryLeg>) => {
    setItineraryLegs((prev) => prev.map((leg) => (leg.id === id ? { ...leg, ...patch } : leg)));
  };

  const handleRemoveLeg = (id: string) => {
    setItineraryLegs((prev) => prev.filter((leg) => leg.id !== id));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanedCode = inviteCode.trim().toUpperCase();
    if (cleanedCode.length < 4 || !/^[A-Z0-9_-]+$/.test(cleanedCode)) {
      setError('Invite code must be 4–32 letters, numbers, hyphens, or underscores.');
      return;
    }

    const expectedFamilies = expectedFamiliesText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const cleanedLegs = itineraryLegs.filter((l) => l.location.trim() || l.note.trim());
    for (const leg of cleanedLegs) {
      if (!leg.location.trim()) {
        setError('Each draft itinerary leg needs a location name.');
        return;
      }
      if (!leg.startDate || !leg.endDate) {
        setError(`Please select start and end dates for "${leg.location.trim()}".`);
        return;
      }
      if (leg.startDate > leg.endDate) {
        setError(`End date for "${leg.location.trim()}" must be on or after the start date.`);
        return;
      }
    }

    setSaving(true);
    try {
      await onSave({
        title: title.trim() || 'Asia Family Vacation Planner',
        subtitle: subtitle.trim(),
        targetWindowLabel: targetWindowLabel.trim() || 'Summer 2027',
        rsvpDeadline: rsvpDeadline.trim(),
        inviteCode: cleanedCode,
        expectedFamilies,
        itineraryLegs: cleanedLegs.map((l) => ({
          ...l,
          location: l.location.trim(),
          note: l.note.trim(),
        })),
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
      <div className="card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6">
        <datalist id="itinerary-location-suggestions">
          {LOCATION_SUGGESTIONS.map((loc) => (
            <option key={loc} value={loc} />
          ))}
        </datalist>

        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-ink">
            Trip Settings, Checklist & Draft Itinerary
          </h2>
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

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Invite Code */}
          <div className="rounded-xl border border-sand bg-cream/50 p-3.5 space-y-2.5">
            <label className="block text-xs font-semibold text-ink">Family Invite Code</label>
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

          {/* Basic Info */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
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
              <label className="mb-1 block text-xs font-semibold text-ink">
                Target Window Label
              </label>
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

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-ink">
                Welcome Message for Families
              </label>
              <textarea
                rows={2}
                maxLength={400}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          {/* Expected Families Checklist */}
          <div className="rounded-xl border border-sand bg-cream/40 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <Users className="h-4 w-4 text-jade" />
              Expected Families Checklist (Who Hasn't Replied Yet?)
            </div>
            <p className="text-[11px] text-slate">
              Enter one family per line (or comma-separated). The dashboard will track who has
              submitted and who is still missing.
            </p>
            <textarea
              rows={3}
              placeholder={'Patel Family\nChen Family\nGrandparents\nAunt Lisa'}
              value={expectedFamiliesText}
              onChange={(e) => setExpectedFamiliesText(e.target.value)}
              className="input-field text-xs"
            />
          </div>

          {/* Draft Itinerary Legs */}
          <div className="rounded-xl border border-sand bg-cream/40 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                  <MapPin className="h-4 w-4 text-terracotta" />
                  Draft Itinerary Legs (Tentative Plan)
                </div>
                <p className="text-[11px] text-slate">
                  Pin tentative stops so the dashboard automatically flags family date conflicts.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddLeg}
                className="btn-secondary py-1.5 px-3 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Leg
              </button>
            </div>

            {itineraryLegs.length === 0 ? (
              <p className="text-xs italic text-slate">No draft itinerary legs pinned yet.</p>
            ) : (
              <div className="space-y-2.5">
                {itineraryLegs.map((leg) => (
                  <div
                    key={leg.id}
                    className="rounded-xl border border-sand bg-white p-3 space-y-2"
                  >
                    <div className="grid gap-2 sm:grid-cols-12 sm:items-end">
                      <div className="sm:col-span-4">
                        <label className="mb-1 block text-[10px] font-semibold text-ink">
                          Location
                        </label>
                        <input
                          type="text"
                          list="itinerary-location-suggestions"
                          maxLength={80}
                          placeholder="e.g., Taiwan"
                          value={leg.location}
                          onChange={(e) => handleUpdateLeg(leg.id, { location: e.target.value })}
                          className="input-field py-1.5 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="mb-1 block text-[10px] font-semibold text-ink">
                          Start
                        </label>
                        <input
                          type="date"
                          value={leg.startDate}
                          onChange={(e) => handleUpdateLeg(leg.id, { startDate: e.target.value })}
                          className="input-field py-1.5 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="mb-1 block text-[10px] font-semibold text-ink">
                          End
                        </label>
                        <input
                          type="date"
                          min={leg.startDate || undefined}
                          value={leg.endDate}
                          onChange={(e) => handleUpdateLeg(leg.id, { endDate: e.target.value })}
                          className="input-field py-1.5 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleRemoveLeg(leg.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand text-slate hover:border-red-300 hover:text-red-600"
                          aria-label="Remove leg"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      maxLength={200}
                      placeholder="Optional note (e.g., Fly into TPE; family dinner on June 17)"
                      value={leg.note}
                      onChange={(e) => handleUpdateLeg(leg.id, { note: e.target.value })}
                      className="input-field py-1.5 text-xs"
                    />
                  </div>
                ))}
              </div>
            )}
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
