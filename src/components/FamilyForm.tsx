import { useEffect, useState, type FormEvent } from 'react';
import {
  Users,
  Calendar,
  MapPin,
  Car,
  Baby,
  Check,
  Send,
  Sparkles,
  Plus,
  X,
  Lock,
  Globe,
} from 'lucide-react';
import {
  ACCOMMODATION_OPTIONS,
  ACTIVITY_OPTIONS,
  BUDGET_OPTIONS,
  CHILD_STAY_OPTIONS,
  DESTINATION_OPTIONS,
  DIETARY_OPTIONS,
  PACE_OPTIONS,
  TRAVEL_NEED_OPTIONS,
  createDefaultFormInput,
} from '../constants';
import type { FamilyResponse, FamilyResponseInput } from '../types';

interface FamilyFormProps {
  existingResponse: FamilyResponse | null;
  onSubmit: (data: FamilyResponseInput, editingId: string | null) => Promise<void>;
  submitting: boolean;
  onResetNew?: () => void;
  isSignedIn: boolean;
}

function toggleItem(list: string[], item: string): string[] {
  return list.includes(item) ? list.filter((i) => i !== item) : [...list, item];
}

export function FamilyForm({
  existingResponse,
  onSubmit,
  submitting,
  onResetNew,
  isSignedIn,
}: FamilyFormProps) {
  const [form, setForm] = useState<FamilyResponseInput>(createDefaultFormInput);
  const [newAge, setNewAge] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (existingResponse) {
      setForm({
        familyName: existingResponse.familyName,
        contactName: existingResponse.contactName,
        contactInfo: existingResponse.contactInfo,
        departureCity: existingResponse.departureCity,
        adultsCount: existingResponse.adultsCount,
        childrenCount: existingResponse.childrenCount,
        childrenAges: existingResponse.childrenAges,
        earliestDate: existingResponse.earliestDate,
        latestDate: existingResponse.latestDate,
        flexibleDates: existingResponse.flexibleDates,
        preferredTripDays: existingResponse.preferredTripDays,
        blackoutNotes: existingResponse.blackoutNotes,
        destinations: existingResponse.destinations,
        customDestination: existingResponse.customDestination,
        activities: existingResponse.activities,
        wishlistNotes: existingResponse.wishlistNotes,
        travelNeeds: existingResponse.travelNeeds,
        dietaryNeeds: existingResponse.dietaryNeeds,
        travelNotes: existingResponse.travelNotes,
        pacePreference: existingResponse.pacePreference,
        budgetTier: existingResponse.budgetTier,
        accommodationType: existingResponse.accommodationType,
        childAndStayNeeds: existingResponse.childAndStayNeeds,
        stayNotes: existingResponse.stayNotes,
        extraNotes: existingResponse.extraNotes,
        isShared: existingResponse.isShared,
      });
    } else {
      setForm(createDefaultFormInput());
    }
    setErrorMsg(null);
  }, [existingResponse]);

  const handleAddAge = () => {
    const num = Number(newAge);
    if (newAge.trim() === '' || Number.isNaN(num) || num < 0 || num > 18) return;
    const rounded = Math.round(num);
    setForm((prev) => {
      const nextAges = [...prev.childrenAges, rounded].sort((a, b) => a - b);
      return {
        ...prev,
        childrenAges: nextAges,
        childrenCount: Math.max(prev.childrenCount, nextAges.length),
      };
    });
    setNewAge('');
  };

  const handleRemoveAge = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      childrenAges: prev.childrenAges.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!form.familyName.trim()) {
      setErrorMsg('Please enter your family name (e.g., "The Chen Family").');
      return;
    }
    if (!form.contactName.trim()) {
      setErrorMsg('Please enter a primary contact name.');
      return;
    }
    if (!form.earliestDate || !form.latestDate) {
      setErrorMsg('Please pick both your earliest arrival and latest return dates.');
      return;
    }
    if (form.earliestDate > form.latestDate) {
      setErrorMsg('Your latest return date must be on or after your earliest arrival date.');
      return;
    }

    await onSubmit(
      {
        ...form,
        familyName: form.familyName.trim(),
        contactName: form.contactName.trim(),
        contactInfo: form.contactInfo.trim(),
        departureCity: form.departureCity.trim(),
        blackoutNotes: form.blackoutNotes.trim(),
        customDestination: form.customDestination.trim(),
        wishlistNotes: form.wishlistNotes.trim(),
        travelNotes: form.travelNotes.trim(),
        stayNotes: form.stayNotes.trim(),
        extraNotes: form.extraNotes.trim(),
      },
      existingResponse?.id ?? null
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {existingResponse && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-jade/30 bg-jade-light px-4 py-3 text-sm text-jade">
          <div className="flex items-center gap-2 font-medium">
            <Check className="h-4 w-4" />
            Editing your saved response for <strong>{existingResponse.familyName}</strong>
          </div>
          {onResetNew && (
            <button
              type="button"
              onClick={onResetNew}
              className="text-xs font-semibold underline hover:no-underline"
            >
              Submit for another family instead
            </button>
          )}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {errorMsg}
        </div>
      )}

      {/* Section 1: Family Details */}
      <section className="card p-5 sm:p-7">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-terracotta/10 text-terracotta">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">1. Family Details</h2>
            <p className="text-xs text-slate">Who is traveling in your group?</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">
              Family Name <span className="text-terracotta">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={120}
              placeholder="e.g., The Patel Family"
              value={form.familyName}
              onChange={(e) => setForm({ ...form, familyName: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">
              Primary Contact <span className="text-terracotta">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={120}
              placeholder="e.g., Maya Patel"
              value={form.contactName}
              onChange={(e) => setForm({ ...form, contactName: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">
              Departure City / Airport
            </label>
            <input
              type="text"
              maxLength={120}
              placeholder="e.g., San Francisco (SFO)"
              value={form.departureCity}
              onChange={(e) => setForm({ ...form, departureCity: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">
              Phone / WhatsApp (Optional)
            </label>
            <input
              type="text"
              maxLength={120}
              placeholder="e.g., +1 (555) 123-4567"
              value={form.contactInfo}
              onChange={(e) => setForm({ ...form, contactInfo: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Adults</label>
            <input
              type="number"
              min={1}
              max={20}
              value={form.adultsCount}
              onChange={(e) =>
                setForm({ ...form, adultsCount: Math.max(1, Number(e.target.value) || 1) })
              }
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Children (0–18)</label>
            <input
              type="number"
              min={0}
              max={20}
              value={form.childrenCount}
              onChange={(e) =>
                setForm({ ...form, childrenCount: Math.max(0, Number(e.target.value) || 0) })
              }
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Add Child Ages</label>
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                max={18}
                placeholder="Age (e.g. 3)"
                value={newAge}
                onChange={(e) => setNewAge(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddAge();
                  }
                }}
                className="input-field"
              />
              <button
                type="button"
                onClick={handleAddAge}
                className="btn-secondary shrink-0 px-3"
                aria-label="Add child age"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {form.childrenAges.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {form.childrenAges.map((age, idx) => (
              <span
                key={`${age}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-light px-3 py-1 text-xs font-medium text-amber"
              >
                Age {age}
                <button
                  type="button"
                  onClick={() => handleRemoveAge(idx)}
                  className="hover:text-ink"
                  aria-label={`Remove age ${age}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Timeline */}
      <section className="card p-5 sm:p-7">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-jade/10 text-jade">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">2. Travel Timeline</h2>
            <p className="text-xs text-slate">
              We'll automatically find the best overlapping window across all families.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">
              Earliest Departure <span className="text-terracotta">*</span>
            </label>
            <input
              type="date"
              required
              value={form.earliestDate}
              onChange={(e) => setForm({ ...form, earliestDate: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">
              Latest Return <span className="text-terracotta">*</span>
            </label>
            <input
              type="date"
              required
              value={form.latestDate}
              onChange={(e) => setForm({ ...form, latestDate: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">
              Ideal Trip Length (days)
            </label>
            <input
              type="number"
              min={3}
              max={60}
              value={form.preferredTripDays}
              onChange={(e) =>
                setForm({
                  ...form,
                  preferredTripDays: Math.max(3, Math.min(60, Number(e.target.value) || 10)),
                })
              }
              className="input-field"
            />
          </div>
        </div>

        <label className="mt-4 inline-flex cursor-pointer items-center gap-2.5 text-sm text-ink">
          <input
            type="checkbox"
            checked={form.flexibleDates}
            onChange={(e) => setForm({ ...form, flexibleDates: e.target.checked })}
            className="h-4 w-4 rounded border-sand text-terracotta focus:ring-terracotta"
          />
          Our dates are flexible by a few days
        </label>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-semibold text-ink">
            Blackout Dates / School or Work Constraints
          </label>
          <textarea
            rows={2}
            maxLength={600}
            placeholder="e.g., Kids finish school June 14; can't travel during July 4th week."
            value={form.blackoutNotes}
            onChange={(e) => setForm({ ...form, blackoutNotes: e.target.value })}
            className="input-field"
          />
        </div>
      </section>

      {/* Section 3: Destinations & Activities */}
      <section className="card p-5 sm:p-7">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-terracotta/10 text-terracotta">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">
              3. Places & Things To Do
            </h2>
            <p className="text-xs text-slate">Pick everywhere your family would be excited to go.</p>
          </div>
        </div>

        <div>
          <span className="mb-2.5 block text-xs font-semibold text-ink">Preferred Destinations</span>
          <div className="flex flex-wrap gap-2">
            {DESTINATION_OPTIONS.map((dest) => {
              const selected = form.destinations.includes(dest);
              return (
                <button
                  key={dest}
                  type="button"
                  onClick={() =>
                    setForm({ ...form, destinations: toggleItem(form.destinations, dest) })
                  }
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                    selected
                      ? 'border-terracotta bg-terracotta text-white shadow-sm'
                      : 'border-sand bg-cream/50 text-ink hover:border-terracotta/50'
                  }`}
                >
                  {selected && <Check className="mr-1 inline h-3 w-3" />}
                  {dest}
                </button>
              );
            })}
          </div>
          <input
            type="text"
            maxLength={200}
            placeholder="Other cities or countries in mind? (e.g., Hokkaido, Da Nang, Penang)"
            value={form.customDestination}
            onChange={(e) => setForm({ ...form, customDestination: e.target.value })}
            className="input-field mt-3"
          />
        </div>

        <div className="mt-6">
          <span className="mb-2.5 block text-xs font-semibold text-ink">Things We Want To Do</span>
          <div className="flex flex-wrap gap-2">
            {ACTIVITY_OPTIONS.map((act) => {
              const selected = form.activities.includes(act);
              return (
                <button
                  key={act}
                  type="button"
                  onClick={() =>
                    setForm({ ...form, activities: toggleItem(form.activities, act) })
                  }
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    selected
                      ? 'border-jade bg-jade text-white shadow-sm'
                      : 'border-sand bg-white text-ink hover:border-jade/50'
                  }`}
                >
                  {selected && <Check className="mr-1 inline h-3 w-3" />}
                  {act}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-semibold text-ink">
            Must-Do / Dream Experiences
          </label>
          <textarea
            rows={2}
            maxLength={1000}
            placeholder="e.g., Private sushi class, riding the Shinkansen, gentle beach day for grandparents."
            value={form.wishlistNotes}
            onChange={(e) => setForm({ ...form, wishlistNotes: e.target.value })}
            className="input-field"
          />
        </div>
      </section>

      {/* Section 4: Travel, Mobility & Dietary */}
      <section className="card p-5 sm:p-7">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-light text-amber">
            <Car className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">
              4. Travel & Mobility Restrictions
            </h2>
            <p className="text-xs text-slate">
              Flag car needs, walking limits, allergies, pace, and comfort level.
            </p>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {TRAVEL_NEED_OPTIONS.map((opt) => {
            const checked = form.travelNeeds.includes(opt.id);
            return (
              <label
                key={opt.id}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                  checked
                    ? 'border-amber bg-amber-light/60 text-ink font-medium'
                    : 'border-sand bg-cream/30 text-ink hover:border-ink/20'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    setForm({ ...form, travelNeeds: toggleItem(form.travelNeeds, opt.id) })
                  }
                  className="h-4 w-4 rounded border-sand text-terracotta focus:ring-terracotta"
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>

        <div className="mt-6">
          <span className="mb-2.5 block text-xs font-semibold text-ink">Dietary Needs & Allergies</span>
          <div className="flex flex-wrap gap-2">
            {DIETARY_OPTIONS.map((diet) => {
              const selected = form.dietaryNeeds.includes(diet);
              return (
                <button
                  key={diet}
                  type="button"
                  onClick={() =>
                    setForm({ ...form, dietaryNeeds: toggleItem(form.dietaryNeeds, diet) })
                  }
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    selected
                      ? 'border-ink bg-ink text-white'
                      : 'border-sand bg-white text-ink hover:border-ink/30'
                  }`}
                >
                  {selected && <Check className="mr-1 inline h-3 w-3" />}
                  {diet}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <span className="mb-2 block text-xs font-semibold text-ink">Daily Pace</span>
            <div className="grid grid-cols-3 gap-2">
              {PACE_OPTIONS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setForm({ ...form, pacePreference: p.value })}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    form.pacePreference === p.value
                      ? 'border-terracotta bg-terracotta/5 ring-1 ring-terracotta'
                      : 'border-sand bg-white hover:border-ink/20'
                  }`}
                >
                  <div className="text-xs font-semibold text-ink">{p.label}</div>
                  <div className="mt-0.5 text-[10px] leading-tight text-slate">{p.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-semibold text-ink">Comfort / Budget Tier</span>
            <div className="grid grid-cols-2 gap-2">
              {BUDGET_OPTIONS.map((b) => (
                <button
                  key={b.value}
                  type="button"
                  onClick={() => setForm({ ...form, budgetTier: b.value })}
                  className={`rounded-xl border px-3 py-2 text-left transition ${
                    form.budgetTier === b.value
                      ? 'border-terracotta bg-terracotta/5 ring-1 ring-terracotta'
                      : 'border-sand bg-white hover:border-ink/20'
                  }`}
                >
                  <div className="text-xs font-semibold text-ink">{b.label}</div>
                  <div className="text-[10px] text-slate">{b.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-semibold text-ink">
            Flight / Car / Mobility Notes
          </label>
          <textarea
            rows={2}
            maxLength={800}
            placeholder="e.g., Grandma needs short walks between stops; we'll need a 7-passenger van."
            value={form.travelNotes}
            onChange={(e) => setForm({ ...form, travelNotes: e.target.value })}
            className="input-field"
          />
        </div>
      </section>

      {/* Section 5: Kids & Accommodation */}
      <section className="card p-5 sm:p-7">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-jade/10 text-jade">
            <Baby className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">
              5. Kids & Accommodation (Airbnb / Hotel)
            </h2>
            <p className="text-xs text-slate">
              Bathtubs, cribs, laundry, kitchens, elevators, and whole-home preferences.
            </p>
          </div>
        </div>

        <div className="mb-5">
          <span className="mb-2 block text-xs font-semibold text-ink">Preferred Stay Style</span>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {ACCOMMODATION_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setForm({ ...form, accommodationType: opt.value })}
                className={`rounded-xl border p-3 text-left transition ${
                  form.accommodationType === opt.value
                    ? 'border-jade bg-jade-light ring-1 ring-jade'
                    : 'border-sand bg-white hover:border-ink/20'
                }`}
              >
                <div className="text-sm font-semibold text-ink">{opt.label}</div>
                <div className="mt-0.5 text-xs text-slate">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {CHILD_STAY_OPTIONS.map((opt) => {
            const checked = form.childAndStayNeeds.includes(opt.id);
            return (
              <label
                key={opt.id}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                  checked
                    ? 'border-jade bg-jade-light/70 text-ink font-medium'
                    : 'border-sand bg-cream/30 text-ink hover:border-ink/20'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    setForm({
                      ...form,
                      childAndStayNeeds: toggleItem(form.childAndStayNeeds, opt.id),
                    })
                  }
                  className="h-4 w-4 rounded border-sand text-jade focus:ring-jade"
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-semibold text-ink">
            Lodging & Child-Specific Notes
          </label>
          <textarea
            rows={2}
            maxLength={800}
            placeholder="e.g., Our 2-year-old won't take showers yet, so a bathtub is a must! A washer/dryer saves us packing."
            value={form.stayNotes}
            onChange={(e) => setForm({ ...form, stayNotes: e.target.value })}
            className="input-field"
          />
        </div>
      </section>

      {/* Section 6: Final Notes & Privacy */}
      <section className="card p-5 sm:p-7">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream border border-sand text-ink">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">6. Anything Else?</h2>
            <p className="text-xs text-slate">Special celebrations, birthdays, or questions.</p>
          </div>
        </div>

        <textarea
          rows={3}
          maxLength={1000}
          placeholder="e.g., Celebrating Grandpa's 70th birthday during the trip — would love one big group dinner!"
          value={form.extraNotes}
          onChange={(e) => setForm({ ...form, extraNotes: e.target.value })}
          className="input-field"
        />

        <div className="mt-5 flex flex-col gap-4 rounded-xl border border-sand bg-cream/50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={form.isShared}
              onChange={(e) => setForm({ ...form, isShared: e.target.checked })}
              className="mt-1 h-4 w-4 rounded border-sand text-terracotta focus:ring-terracotta"
            />
            <div>
              <div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                {form.isShared ? (
                  <Globe className="h-3.5 w-3.5 text-jade" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-slate" />
                )}
                Share with the rest of the family group
              </div>
              <p className="text-xs text-slate">
                {form.isShared
                  ? 'Other signed-in family members can view this in the group summary to coordinate dates and stays.'
                  : 'Kept private to your account only — others will not see this submission.'}
              </p>
            </div>
          </label>

          <button type="submit" disabled={submitting} className="btn-primary shrink-0 sm:min-w-[200px]">
            <Send className="h-4 w-4" />
            {submitting
              ? 'Saving…'
              : existingResponse
              ? 'Update My Response'
              : isSignedIn
              ? 'Submit Requirements'
              : 'Sign In & Submit'}
          </button>
        </div>
      </section>
    </form>
  );
}
