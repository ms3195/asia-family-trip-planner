import { useEffect, useRef, useState, type FormEvent } from 'react';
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
  Trash2,
  RotateCcw,
} from 'lucide-react';
import {
  ACCOMMODATION_OPTIONS,
  ACTIVITY_OPTIONS,
  CHILD_STAY_OPTIONS,
  LOCATION_SUGGESTIONS,
  TRAVEL_NEED_OPTIONS,
  YOUNG_KID_STAY_HINTS,
  YOUNG_KID_TRAVEL_HINTS,
  createDefaultFormInput,
  createLocationDateRow,
} from '../constants';
import { clearFormDraft, loadFormDraft, saveFormDraft } from '../api';
import type { FamilyResponse, FamilyResponseInput, LocationDateConstraint } from '../types';

interface FamilyFormProps {
  existingResponse: FamilyResponse | null;
  onSubmit: (data: FamilyResponseInput, editingId: string | null) => Promise<void>;
  submitting: boolean;
  onResetNew?: () => void;
}

function toggleItem(list: string[], item: string): string[] {
  return list.includes(item) ? list.filter((i) => i !== item) : [...list, item];
}

export function FamilyForm({
  existingResponse,
  onSubmit,
  submitting,
  onResetNew,
}: FamilyFormProps) {
  const [form, setForm] = useState<FamilyResponseInput>(createDefaultFormInput);
  const [adultsText, setAdultsText] = useState('2');
  const [childrenText, setChildrenText] = useState('0');
  const [tripDaysText, setTripDaysText] = useState('12');
  const [newAge, setNewAge] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [draftRestored, setDraftRestored] = useState(false);
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (existingResponse) {
      setForm({
        familyName: existingResponse.familyName,
        contactName: existingResponse.contactName,
        departureCity: existingResponse.departureCity,
        adultsCount: existingResponse.adultsCount,
        childrenCount: existingResponse.childrenCount,
        childrenAges: existingResponse.childrenAges,
        earliestDate: existingResponse.earliestDate,
        latestDate: existingResponse.latestDate,
        flexibleDates: existingResponse.flexibleDates,
        preferredTripDays: existingResponse.preferredTripDays,
        blackoutNotes: existingResponse.blackoutNotes,
        locationDates: existingResponse.locationDates ?? [],
        activities: existingResponse.activities,
        wishlistNotes: existingResponse.wishlistNotes,
        travelNeeds: existingResponse.travelNeeds,
        travelNotes: existingResponse.travelNotes,
        accommodationType: existingResponse.accommodationType,
        childAndStayNeeds: existingResponse.childAndStayNeeds,
        stayNotes: existingResponse.stayNotes,
        extraNotes: existingResponse.extraNotes,
      });
      setAdultsText(String(existingResponse.adultsCount));
      setChildrenText(String(existingResponse.childrenCount));
      setTripDaysText(String(existingResponse.preferredTripDays));
      setDraftRestored(false);
    } else {
      const savedDraft = loadFormDraft();
      if (savedDraft && savedDraft.form) {
        setForm({ ...createDefaultFormInput(), ...savedDraft.form });
        setAdultsText(savedDraft.adultsText ?? String(savedDraft.form.adultsCount ?? 2));
        setChildrenText(savedDraft.childrenText ?? String(savedDraft.form.childrenCount ?? 0));
        setTripDaysText(savedDraft.tripDaysText ?? String(savedDraft.form.preferredTripDays ?? 12));
        setDraftRestored(true);
      } else {
        const defaults = createDefaultFormInput();
        setForm(defaults);
        setAdultsText(String(defaults.adultsCount));
        setChildrenText(String(defaults.childrenCount));
        setTripDaysText(String(defaults.preferredTripDays));
        setDraftRestored(false);
      }
    }
    setErrorMsg(null);
    hydratedRef.current = true;
  }, [existingResponse]);

  // Auto-save drafts for new submissions
  useEffect(() => {
    if (!hydratedRef.current || existingResponse) return;
    const isDirty =
      Boolean(form.familyName.trim()) ||
      Boolean(form.contactName.trim()) ||
      form.locationDates.length > 0 ||
      form.activities.length > 0 ||
      form.travelNeeds.length > 0 ||
      form.childAndStayNeeds.length > 0 ||
      Boolean(form.extraNotes.trim());
    if (!isDirty) return;
    const t = setTimeout(() => {
      saveFormDraft({ form, adultsText, childrenText, tripDaysText });
    }, 450);
    return () => clearTimeout(t);
  }, [form, adultsText, childrenText, tripDaysText, existingResponse]);

  const hasYoungKid = form.childrenAges.some((age) => age <= 4);

  const handleClearDraft = () => {
    clearFormDraft();
    const defaults = createDefaultFormInput();
    setForm(defaults);
    setAdultsText(String(defaults.adultsCount));
    setChildrenText(String(defaults.childrenCount));
    setTripDaysText(String(defaults.preferredTripDays));
    setDraftRestored(false);
    setErrorMsg(null);
  };

  const handleAddAge = () => {
    const num = Number(newAge);
    if (newAge.trim() === '' || Number.isNaN(num) || num < 0 || num > 18) return;
    const rounded = Math.round(num);
    setForm((prev) => {
      const nextAges = [...prev.childrenAges, rounded].sort((a, b) => a - b);
      const nextCount = Math.max(Number(childrenText) || 0, nextAges.length);
      setChildrenText(String(nextCount));
      return {
        ...prev,
        childrenAges: nextAges,
        childrenCount: nextCount,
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

  const handleAddLocationDate = () => {
    setForm((prev) => ({
      ...prev,
      locationDates: [
        ...prev.locationDates,
        createLocationDateRow({
          startDate: prev.earliestDate || '',
          endDate:
            prev.latestDate && (!prev.earliestDate || prev.latestDate >= prev.earliestDate)
              ? prev.latestDate
              : prev.earliestDate || '',
        }),
      ],
    }));
  };

  const handleUpdateLocationDate = (
    id: string,
    patch: Partial<LocationDateConstraint>
  ) => {
    setForm((prev) => ({
      ...prev,
      locationDates: prev.locationDates.map((row) =>
        row.id === id ? { ...row, ...patch } : row
      ),
    }));
  };

  const handleRemoveLocationDate = (id: string) => {
    setForm((prev) => ({
      ...prev,
      locationDates: prev.locationDates.filter((row) => row.id !== id),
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

    const parsedAdults = Number(adultsText.trim());
    if (
      adultsText.trim() === '' ||
      !Number.isInteger(parsedAdults) ||
      parsedAdults < 1 ||
      parsedAdults > 20
    ) {
      setErrorMsg('Please enter a valid number of adults (1–20).');
      return;
    }

    const parsedChildren = childrenText.trim() === '' ? 0 : Number(childrenText.trim());
    if (!Number.isInteger(parsedChildren) || parsedChildren < 0 || parsedChildren > 20) {
      setErrorMsg('Please enter a valid number of children (0–20).');
      return;
    }

    const parsedTripDays = Number(tripDaysText.trim());
    if (
      tripDaysText.trim() === '' ||
      !Number.isInteger(parsedTripDays) ||
      parsedTripDays < 1 ||
      parsedTripDays > 60
    ) {
      setErrorMsg('Please enter a valid ideal trip length (1–60 days).');
      return;
    }

    if (!form.earliestDate || !form.latestDate) {
      setErrorMsg('Please pick both your earliest departure and latest return dates.');
      return;
    }
    if (form.earliestDate > form.latestDate) {
      setErrorMsg('Your latest return date must be on or after your earliest departure date.');
      return;
    }

    const cleanedLocDates = form.locationDates.filter(
      (r) => r.location.trim() || r.note.trim()
    );
    for (const row of cleanedLocDates) {
      if (!row.location.trim()) {
        setErrorMsg('Each specific location date entry needs a location name.');
        return;
      }
      if (!row.startDate || !row.endDate) {
        setErrorMsg(`Please pick both a start and end date for "${row.location.trim()}".`);
        return;
      }
      if (row.startDate > row.endDate) {
        setErrorMsg(
          `Please make sure the end date for "${row.location.trim()}" is on or after the start date.`
        );
        return;
      }
    }

    await onSubmit(
      {
        ...form,
        adultsCount: parsedAdults,
        childrenCount: parsedChildren,
        preferredTripDays: parsedTripDays,
        familyName: form.familyName.trim(),
        contactName: form.contactName.trim(),
        departureCity: form.departureCity.trim(),
        blackoutNotes: form.blackoutNotes.trim(),
        locationDates: cleanedLocDates.map((r) => ({
          ...r,
          location: r.location.trim(),
          note: r.note.trim(),
        })),
        wishlistNotes: form.wishlistNotes.trim(),
        travelNotes: form.travelNotes.trim(),
        stayNotes: form.stayNotes.trim(),
        extraNotes: form.extraNotes.trim(),
      },
      existingResponse?.id ?? null
    );
    if (!existingResponse) {
      clearFormDraft();
      setDraftRestored(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <datalist id="location-suggestions">
        {LOCATION_SUGGESTIONS.map((loc) => (
          <option key={loc} value={loc} />
        ))}
      </datalist>

      {existingResponse && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-jade/30 bg-jade-light px-4 py-3 text-sm text-jade">
          <div className="flex items-center gap-2 font-medium">
            <Check className="h-4 w-4" />
            Editing saved response for <strong>{existingResponse.familyName}</strong>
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

      {!existingResponse && draftRestored && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber/30 bg-amber-light px-4 py-3 text-xs font-medium text-ink">
          <span>Your in-progress draft was automatically restored on this device.</span>
          <button
            type="button"
            onClick={handleClearDraft}
            className="inline-flex items-center gap-1 font-semibold text-amber hover:underline"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear draft
          </button>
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

        <div className="grid gap-4 sm:grid-cols-3">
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
              Primary Contact Name <span className="text-terracotta">*</span>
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
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">
              Adults <span className="text-terracotta">*</span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="e.g., 2"
              value={adultsText}
              onChange={(e) => setAdultsText(e.target.value.replace(/[^0-9]/g, ''))}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Children (0–18)</label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="e.g., 0"
              value={childrenText}
              onChange={(e) => setChildrenText(e.target.value.replace(/[^0-9]/g, ''))}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Add Child Ages</label>
            <div className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="Age (e.g. 3)"
                value={newAge}
                onChange={(e) => setNewAge(e.target.value.replace(/[^0-9]/g, ''))}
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
          <div className="mt-3 flex flex-wrap items-center gap-2">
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
            {hasYoungKid && (
              <span className="text-[11px] font-medium text-jade">
                We highlighted suggested items for young kids (0–4) below.
              </span>
            )}
          </div>
        )}
      </section>

      {/* Section 2: Timeline & Specific Dates Needed by Location */}
      <section className="card p-5 sm:p-7">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-jade/10 text-jade">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">
              2. Travel Timeline & Dates by Location
            </h2>
            <p className="text-xs text-slate">
              Share your overall window plus any specific dates you must be in a certain place.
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
              min={form.earliestDate || undefined}
              value={form.latestDate}
              onChange={(e) => setForm({ ...form, latestDate: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">
              Ideal Trip Length (days) <span className="text-terracotta">*</span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="e.g., 14"
              value={tripDaysText}
              onChange={(e) => setTripDaysText(e.target.value.replace(/[^0-9]/g, ''))}
              className="input-field"
            />
          </div>
        </div>

        {form.earliestDate && form.latestDate && form.earliestDate > form.latestDate && (
          <p className="mt-2 text-xs font-medium text-red-600">
            Latest return date must be on or after your earliest departure date.
          </p>
        )}

        <label className="mt-4 inline-flex cursor-pointer items-center gap-2.5 text-sm text-ink">
          <input
            type="checkbox"
            checked={form.flexibleDates}
            onChange={(e) => setForm({ ...form, flexibleDates: e.target.checked })}
            className="h-4 w-4 rounded border-sand text-terracotta focus:ring-terracotta"
          />
          Our overall dates are flexible by a few days
        </label>

        {/* Specific Dates Needed by Location */}
        <div className="mt-6 rounded-2xl border border-sand bg-cream/50 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <MapPin className="h-4 w-4 text-terracotta" />
                Specific Dates Needed by Location
              </div>
              <p className="text-xs text-slate">
                e.g., <em>"Must be in Taiwan June 14 – June 20"</em>
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddLocationDate}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Location Dates
            </button>
          </div>

          {form.locationDates.length === 0 ? (
            <p className="text-xs text-slate/80 italic">
              No specific location dates added yet. Click "Add Location Dates" if you need to be in a
              city or country on certain dates.
            </p>
          ) : (
            <div className="space-y-3">
              {form.locationDates.map((row) => (
                <div
                  key={row.id}
                  className="rounded-xl border border-sand bg-white p-3.5 space-y-3"
                >
                  <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-[11px] font-semibold text-ink">
                        Location
                      </label>
                      <input
                        type="text"
                        list="location-suggestions"
                        maxLength={80}
                        placeholder="e.g., Taiwan"
                        value={row.location}
                        onChange={(e) =>
                          handleUpdateLocationDate(row.id, { location: e.target.value })
                        }
                        className="input-field py-2 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[11px] font-semibold text-ink">
                        From
                      </label>
                      <input
                        type="date"
                        value={row.startDate}
                        onChange={(e) =>
                          handleUpdateLocationDate(row.id, { startDate: e.target.value })
                        }
                        className="input-field py-2 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[11px] font-semibold text-ink">
                        To
                      </label>
                      <input
                        type="date"
                        min={row.startDate || undefined}
                        value={row.endDate}
                        onChange={(e) =>
                          handleUpdateLocationDate(row.id, { endDate: e.target.value })
                        }
                        className="input-field py-2 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleRemoveLocationDate(row.id)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sand text-slate hover:border-red-300 hover:text-red-600"
                        title="Remove location dates"
                        aria-label="Remove location dates"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {row.startDate && row.endDate && row.startDate > row.endDate && (
                    <p className="text-[11px] font-medium text-red-600">
                      End date must be on or after the start date.
                    </p>
                  )}

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                    <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={row.required}
                        onChange={(e) =>
                          handleUpdateLocationDate(row.id, { required: e.target.checked })
                        }
                        className="h-4 w-4 rounded border-sand text-terracotta focus:ring-terracotta"
                      />
                      Must be there on these dates
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      placeholder="Optional note (e.g., family wedding on June 17)"
                      value={row.note}
                      onChange={(e) =>
                        handleUpdateLocationDate(row.id, { note: e.target.value })
                      }
                      className="input-field py-1.5 text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-semibold text-ink">
            Blackout Dates / School or Work Constraints
          </label>
          <textarea
            rows={2}
            maxLength={600}
            placeholder="e.g., Kids finish school June 13; can't travel during July 4th week."
            value={form.blackoutNotes}
            onChange={(e) => setForm({ ...form, blackoutNotes: e.target.value })}
            className="input-field"
          />
        </div>
      </section>

      {/* Section 3: Things To Do */}
      <section className="card p-5 sm:p-7">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-terracotta/10 text-terracotta">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">3. Things To Do</h2>
            <p className="text-xs text-slate">
              What activities or experiences would your family love?
            </p>
          </div>
        </div>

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

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-semibold text-ink">
            Must-Do / Wish List Notes
          </label>
          <textarea
            rows={2}
            maxLength={1000}
            placeholder="e.g., Night market dinner, riding the bullet train, gentle beach day for grandparents."
            value={form.wishlistNotes}
            onChange={(e) => setForm({ ...form, wishlistNotes: e.target.value })}
            className="input-field"
          />
        </div>
      </section>

      {/* Section 4: Travel & Mobility Restrictions */}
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
              Flag car needs, driver requirements, stroller access, or walking limits.
            </p>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {TRAVEL_NEED_OPTIONS.map((opt) => {
            const checked = form.travelNeeds.includes(opt.id);
            const hinted = hasYoungKid && YOUNG_KID_TRAVEL_HINTS.has(opt.id);
            return (
              <label
                key={opt.id}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                  checked
                    ? 'border-amber bg-amber-light/60 text-ink font-medium'
                    : hinted
                    ? 'border-jade/40 bg-jade-light/30 text-ink hover:border-jade'
                    : 'border-sand bg-cream/30 text-ink hover:border-ink/20'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setForm({ ...form, travelNeeds: toggleItem(form.travelNeeds, opt.id) })
                    }
                    className="h-4 w-4 rounded border-sand text-terracotta focus:ring-terracotta"
                  />
                  <span>{opt.label}</span>
                </div>
                {hinted && !checked && (
                  <span className="shrink-0 rounded-full bg-jade-light px-2 py-0.5 text-[10px] font-semibold text-jade">
                    Ages 0–4
                  </span>
                )}
              </label>
            );
          })}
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
            const hinted = hasYoungKid && YOUNG_KID_STAY_HINTS.has(opt.id);
            return (
              <label
                key={opt.id}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                  checked
                    ? 'border-jade bg-jade-light/70 text-ink font-medium'
                    : hinted
                    ? 'border-jade/40 bg-jade-light/30 text-ink hover:border-jade'
                    : 'border-sand bg-cream/30 text-ink hover:border-ink/20'
                }`}
              >
                <div className="flex items-center gap-3">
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
                </div>
                {hinted && !checked && (
                  <span className="shrink-0 rounded-full bg-jade-light px-2 py-0.5 text-[10px] font-semibold text-jade">
                    Ages 0–4
                  </span>
                )}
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
            placeholder="e.g., Our 2-year-old needs a bathtub; an in-unit washer/dryer helps a lot."
            value={form.stayNotes}
            onChange={(e) => setForm({ ...form, stayNotes: e.target.value })}
            className="input-field"
          />
        </div>
      </section>

      {/* Section 6: Final Notes & Submit */}
      <section className="card p-5 sm:p-7">
        <div className="mb-4">
          <h2 className="font-display text-lg font-semibold text-ink">6. Anything Else?</h2>
          <p className="text-xs text-slate">Special celebrations, birthdays, or questions.</p>
        </div>

        <textarea
          rows={3}
          maxLength={1000}
          placeholder="e.g., Celebrating Grandpa's 70th birthday during the trip — would love one big group dinner!"
          value={form.extraNotes}
          onChange={(e) => setForm({ ...form, extraNotes: e.target.value })}
          className="input-field"
        />

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          >
            {errorMsg}
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button type="submit" disabled={submitting} className="btn-primary sm:min-w-[220px]">
            <Send className="h-4 w-4" />
            {submitting
              ? 'Saving…'
              : existingResponse
              ? 'Update Response'
              : 'Submit Family Requirements'}
          </button>
        </div>
      </section>
    </form>
  );
}
