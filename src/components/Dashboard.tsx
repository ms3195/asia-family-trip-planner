import { useMemo, useState } from 'react';
import {
  Bath,
  Car,
  Home,
  Users,
  Download,
  Printer,
  Edit3,
  Trash2,
  CalendarRange,
  Search,
  Sparkles,
  LogIn,
  Lock,
} from 'lucide-react';
import type { FamilyResponse } from '../types';
import { getChildStayLabel, getTravelNeedLabel } from '../constants';
import {
  computeScheduleOverlap,
  exportResponsesToCsv,
  formatShortDate,
  getBarPosition,
} from '../utils/schedule';

interface DashboardProps {
  responses: FamilyResponse[];
  currentUserId: string | null;
  onSignIn: () => void;
  onEdit: (response: FamilyResponse) => void;
  onDelete: (response: FamilyResponse) => Promise<void>;
  onJumpToForm: () => void;
  loading: boolean;
}

type FilterKey = 'all' | 'bathtub' | 'car' | 'airbnb' | 'dietary' | 'stroller';

export function Dashboard({
  responses,
  currentUserId,
  onSignIn,
  onEdit,
  onDelete,
  onJumpToForm,
  loading,
}: DashboardProps) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [search, setSearch] = useState('');

  const stats = useMemo(() => {
    const adults = responses.reduce((sum, r) => sum + r.adultsCount, 0);
    const kids = responses.reduce((sum, r) => sum + r.childrenCount, 0);
    const bathtub = responses.filter((r) => r.childAndStayNeeds.includes('bathtub')).length;
    const car = responses.filter((r) => r.travelNeeds.includes('rental_car')).length;
    const airbnb = responses.filter(
      (r) => r.accommodationType === 'airbnb' || r.childAndStayNeeds.includes('whole_home')
    ).length;
    return { adults, kids, bathtub, car, airbnb };
  }, [responses]);

  const overlap = useMemo(() => computeScheduleOverlap(responses), [responses]);

  const destinationCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of responses) {
      for (const d of r.destinations) {
        counts.set(d, (counts.get(d) ?? 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [responses]);

  const activityCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of responses) {
      for (const a of r.activities) {
        counts.set(a, (counts.get(a) ?? 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [responses]);

  const filteredResponses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return responses.filter((r) => {
      if (filter === 'bathtub' && !r.childAndStayNeeds.includes('bathtub')) return false;
      if (filter === 'car' && !r.travelNeeds.includes('rental_car')) return false;
      if (
        filter === 'airbnb' &&
        r.accommodationType !== 'airbnb' &&
        !r.childAndStayNeeds.includes('whole_home')
      ) {
        return false;
      }
      if (filter === 'dietary' && r.dietaryNeeds.length === 0) return false;
      if (
        filter === 'stroller' &&
        !r.travelNeeds.includes('stroller_friendly') &&
        !r.travelNeeds.includes('wheelchair_access')
      ) {
        return false;
      }
      if (!q) return true;
      return (
        r.familyName.toLowerCase().includes(q) ||
        r.contactName.toLowerCase().includes(q) ||
        r.destinations.some((d) => d.toLowerCase().includes(q)) ||
        r.customDestination.toLowerCase().includes(q) ||
        r.stayNotes.toLowerCase().includes(q) ||
        r.travelNotes.toLowerCase().includes(q)
      );
    });
  }, [responses, filter, search]);

  const handleExportCsv = () => {
    const csv = exportResponsesToCsv(responses);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'asia-family-trip-responses.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!currentUserId) {
    return (
      <div className="card p-8 sm:p-12 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-terracotta/10 text-terracotta">
          <Users className="h-6 w-6" />
        </div>
        <h2 className="font-display text-2xl font-semibold text-ink">
          Sign in to view family responses
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate">
          To keep your family's schedules, children's ages, and travel notes private, please sign in
          with Google to view the group summary and date overlap chart.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onSignIn} className="btn-primary">
            <LogIn className="h-4 w-4" />
            Sign in with Google
          </button>
          <button type="button" onClick={onJumpToForm} className="btn-secondary">
            Fill Out the Form First
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="card p-12 text-center text-sm text-slate">Loading family responses…</div>
    );
  }

  if (responses.length === 0) {
    return (
      <div className="card p-8 sm:p-12 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-jade-light text-jade">
          <Sparkles className="h-6 w-6" />
        </div>
        <h2 className="font-display text-2xl font-semibold text-ink">No responses yet</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate">
          Submit your own family's preferences first, then click <strong>Share Form</strong> in
          the header to send the link to everyone else.
        </p>
        <button type="button" onClick={onJumpToForm} className="btn-primary mt-6">
          Submit First Family Response
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">Family Overview</h2>
          <p className="text-sm text-slate">
            {responses.length} {responses.length === 1 ? 'family' : 'families'} responded ·{' '}
            {stats.adults + stats.kids} total travelers
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleExportCsv} className="btn-secondary">
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button type="button" onClick={() => window.print()} className="btn-secondary">
            <Printer className="h-4 w-4" />
            Print
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate">
            <Users className="h-3.5 w-3.5 text-terracotta" />
            Travelers
          </div>
          <div className="mt-1.5 font-display text-2xl font-semibold text-ink">
            {stats.adults + stats.kids}
          </div>
          <div className="text-[11px] text-slate">
            {stats.adults} adults · {stats.kids} kids
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate">
            <Bath className="h-3.5 w-3.5 text-jade" />
            Need Bathtub
          </div>
          <div className="mt-1.5 font-display text-2xl font-semibold text-ink">
            {stats.bathtub}
          </div>
          <div className="text-[11px] text-slate">of {responses.length} families</div>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate">
            <Car className="h-3.5 w-3.5 text-amber" />
            Need Car/Driver
          </div>
          <div className="mt-1.5 font-display text-2xl font-semibold text-ink">{stats.car}</div>
          <div className="text-[11px] text-slate">of {responses.length} families</div>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate">
            <Home className="h-3.5 w-3.5 text-terracotta" />
            Airbnb / Home
          </div>
          <div className="mt-1.5 font-display text-2xl font-semibold text-ink">{stats.airbnb}</div>
          <div className="text-[11px] text-slate">prefer whole home</div>
        </div>

        <div className="card col-span-2 p-4 sm:col-span-1">
          <div className="flex items-center gap-2 text-xs font-medium text-slate">
            <CalendarRange className="h-3.5 w-3.5 text-jade" />
            Best Overlap
          </div>
          <div className="mt-1.5 font-display text-xl font-semibold text-ink">
            {overlap?.bestCount ?? 0}/{responses.length}
          </div>
          <div className="text-[11px] text-slate truncate">
            {overlap?.bestStart && overlap?.bestEnd
              ? `${formatShortDate(overlap.bestStart)} – ${formatShortDate(overlap.bestEnd)}`
              : '—'}
          </div>
        </div>
      </div>

      {/* Schedule Overlap Timeline */}
      {overlap && (
        <section className="card p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-ink">
                Schedule Overlap Timeline
              </h3>
              <p className="text-xs text-slate">
                Full span: {formatShortDate(overlap.rangeStart)} –{' '}
                {formatShortDate(overlap.rangeEnd)}
              </p>
            </div>
            {overlap.bestStart && overlap.bestEnd && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-jade-light px-3 py-1 text-xs font-semibold text-jade">
                Best window: {formatShortDate(overlap.bestStart)} –{' '}
                {formatShortDate(overlap.bestEnd)} ({overlap.bestCount}{' '}
                {overlap.bestCount === 1 ? 'family' : 'families'})
              </span>
            )}
          </div>

          <div className="space-y-3">
            {responses.map((r) => {
              const { leftPct, widthPct } = getBarPosition(
                r.earliestDate,
                r.latestDate,
                overlap.rangeStart,
                overlap.rangeEnd
              );
              const inBest = overlap.bestFamilies.includes(r.familyName);
              return (
                <div key={r.id} className="grid grid-cols-1 gap-1 sm:grid-cols-12 sm:items-center sm:gap-3">
                  <div className="sm:col-span-3 flex items-center justify-between sm:block">
                    <div className="text-xs font-semibold text-ink truncate">{r.familyName}</div>
                    <div className="text-[11px] text-slate">
                      {formatShortDate(r.earliestDate)} – {formatShortDate(r.latestDate)}
                      {r.flexibleDates ? ' (flex)' : ''}
                    </div>
                  </div>
                  <div className="sm:col-span-9 relative h-7 rounded-lg bg-cream border border-sand/70 overflow-hidden">
                    {overlap.bestStart && overlap.bestEnd && (() => {
                      const bestPos = getBarPosition(
                        overlap.bestStart,
                        overlap.bestEnd,
                        overlap.rangeStart,
                        overlap.rangeEnd
                      );
                      return (
                        <div
                          className="absolute inset-y-0 bg-jade/10 border-x border-jade/25"
                          style={{ left: `${bestPos.leftPct}%`, width: `${bestPos.widthPct}%` }}
                          title="Best overlapping window"
                        />
                      );
                    })()}
                    <div
                      className={`absolute top-1 bottom-1 rounded-md px-2 flex items-center text-[10px] font-semibold text-white truncate transition ${
                        inBest ? 'bg-terracotta' : 'bg-slate/70'
                      }`}
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    >
                      {r.preferredTripDays}d
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Ranked Destinations & Activities */}
      <div className="grid gap-5 md:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-ink mb-4">Top Destinations</h3>
          {destinationCounts.length === 0 ? (
            <p className="text-xs text-slate">No destination votes yet.</p>
          ) : (
            <div className="space-y-3">
              {destinationCounts.map(([name, count]) => (
                <div key={name}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-medium text-ink">{name}</span>
                    <span className="text-slate">
                      {count} {count === 1 ? 'family' : 'families'}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-cream overflow-hidden">
                    <div
                      className="h-full rounded-full bg-terracotta"
                      style={{ width: `${(count / responses.length) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-ink mb-4">Most Wanted Activities</h3>
          {activityCounts.length === 0 ? (
            <p className="text-xs text-slate">No activity votes yet.</p>
          ) : (
            <div className="space-y-3">
              {activityCounts.map(([name, count]) => (
                <div key={name}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-medium text-ink">{name}</span>
                    <span className="text-slate">
                      {count} {count === 1 ? 'family' : 'families'}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-cream overflow-hidden">
                    <div
                      className="h-full rounded-full bg-jade"
                      style={{ width: `${(count / responses.length) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between no-print">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all' as const, label: 'All Families' },
            { id: 'bathtub' as const, label: 'Needs Bathtub' },
            { id: 'car' as const, label: 'Needs Car/Driver' },
            { id: 'airbnb' as const, label: 'Airbnb / Whole Home' },
            { id: 'stroller' as const, label: 'Stroller / Step-free' },
            { id: 'dietary' as const, label: 'Dietary Needs' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                filter === f.id
                  ? 'border-ink bg-ink text-white'
                  : 'border-sand bg-white text-slate hover:text-ink'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate" />
          <input
            type="text"
            placeholder="Search families or notes…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9 py-1.5 text-xs"
          />
        </div>
      </div>

      {/* Family Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {filteredResponses.map((r) => {
          const isOwner = currentUserId === r.ownerId;
          return (
            <article key={r.id} className="card p-5 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display text-lg font-semibold text-ink">{r.familyName}</h3>
                    {!r.isShared && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-cream border border-sand px-2 py-0.5 text-[10px] font-medium text-slate">
                        <Lock className="h-2.5 w-2.5" /> Private
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate">
                    {r.contactName}
                    {r.departureCity ? ` · From ${r.departureCity}` : ''}
                    {r.contactInfo ? ` · ${r.contactInfo}` : ''}
                  </p>
                </div>

                {isOwner && (
                  <div className="flex items-center gap-1 no-print">
                    <button
                      type="button"
                      onClick={() => onEdit(r)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand text-slate hover:border-terracotta hover:text-terracotta"
                      title="Edit your response"
                      aria-label="Edit response"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(r)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand text-slate hover:border-red-300 hover:text-red-600"
                      title="Delete your response"
                      aria-label="Delete response"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Meta Row */}
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded-lg bg-cream px-2.5 py-1 font-medium text-ink">
                  {r.adultsCount} {r.adultsCount === 1 ? 'adult' : 'adults'}
                  {r.childrenCount > 0
                    ? `, ${r.childrenCount} ${r.childrenCount === 1 ? 'child' : 'children'}${
                        r.childrenAges.length > 0 ? ` (ages ${r.childrenAges.join(', ')})` : ''
                      }`
                    : ''}
                </span>
                <span className="rounded-lg bg-cream px-2.5 py-1 font-medium text-ink">
                  {formatShortDate(r.earliestDate)} – {formatShortDate(r.latestDate)} (
                  {r.preferredTripDays}d)
                </span>
                <span className="rounded-lg bg-cream px-2.5 py-1 capitalize text-slate">
                  {r.accommodationType} · {r.pacePreference} · {r.budgetTier}
                </span>
              </div>

              {/* Highlights / Flags */}
              {(r.childAndStayNeeds.length > 0 ||
                r.travelNeeds.length > 0 ||
                r.dietaryNeeds.length > 0) && (
                <div className="space-y-2 border-t border-sand/60 pt-3">
                  {r.childAndStayNeeds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {r.childAndStayNeeds.map((id) => (
                        <span
                          key={id}
                          className="rounded-full bg-jade-light px-2.5 py-0.5 text-[11px] font-medium text-jade"
                        >
                          {getChildStayLabel(id)}
                        </span>
                      ))}
                    </div>
                  )}
                  {r.travelNeeds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {r.travelNeeds.map((id) => (
                        <span
                          key={id}
                          className="rounded-full bg-amber-light px-2.5 py-0.5 text-[11px] font-medium text-amber"
                        >
                          {getTravelNeedLabel(id)}
                        </span>
                      ))}
                    </div>
                  )}
                  {r.dietaryNeeds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {r.dietaryNeeds.map((diet) => (
                        <span
                          key={diet}
                          className="rounded-full bg-cream border border-sand px-2.5 py-0.5 text-[11px] font-medium text-ink"
                        >
                          {diet}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Places */}
              {(r.destinations.length > 0 || r.customDestination) && (
                <div className="text-xs">
                  <span className="font-semibold text-ink">Places: </span>
                  <span className="text-slate">
                    {[...r.destinations, r.customDestination].filter(Boolean).join(', ')}
                  </span>
                </div>
              )}

              {/* Notes */}
              {(r.blackoutNotes || r.wishlistNotes || r.travelNotes || r.stayNotes || r.extraNotes) && (
                <div className="space-y-1.5 rounded-xl bg-cream/60 p-3 text-xs text-slate">
                  {r.blackoutNotes && (
                    <p>
                      <strong className="text-ink">Schedule:</strong> {r.blackoutNotes}
                    </p>
                  )}
                  {r.wishlistNotes && (
                    <p>
                      <strong className="text-ink">Wishlist:</strong> {r.wishlistNotes}
                    </p>
                  )}
                  {r.travelNotes && (
                    <p>
                      <strong className="text-ink">Travel:</strong> {r.travelNotes}
                    </p>
                  )}
                  {r.stayNotes && (
                    <p>
                      <strong className="text-ink">Kids & Stay:</strong> {r.stayNotes}
                    </p>
                  )}
                  {r.extraNotes && (
                    <p>
                      <strong className="text-ink">Notes:</strong> {r.extraNotes}
                    </p>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {filteredResponses.length === 0 && (
        <div className="card p-8 text-center text-sm text-slate">
          No family responses match the current filter.
        </div>
      )}
    </div>
  );
}
