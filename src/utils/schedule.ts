import type { FamilyResponse, LocationDateConstraint } from '../types';

export interface OverlapResult {
  rangeStart: string;
  rangeEnd: string;
  totalDays: number;
  bestStart: string | null;
  bestEnd: string | null;
  bestCount: number;
  bestFamilies: string[];
}

export interface LocationDateGroup {
  location: string;
  entries: Array<{
    familyId: string;
    familyName: string;
    constraint: LocationDateConstraint;
  }>;
  overlapStart: string | null;
  overlapEnd: string | null;
}

function parseDateUTC(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y || 2027, (m || 1) - 1, d || 1);
}

function formatDateUTC(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function computeScheduleOverlap(responses: FamilyResponse[]): OverlapResult | null {
  const valid = responses.filter((r) => r.earliestDate && r.latestDate && r.earliestDate <= r.latestDate);
  if (valid.length === 0) return null;

  const dayMs = 24 * 60 * 60 * 1000;
  let minMs = Infinity;
  let maxMs = -Infinity;

  const parsed = valid.map((r) => {
    const start = parseDateUTC(r.earliestDate);
    const end = parseDateUTC(r.latestDate);
    if (start < minMs) minMs = start;
    if (end > maxMs) maxMs = end;
    return { name: r.familyName, start, end };
  });

  // Also include any locationDates outside the overall window so bars never clip
  for (const r of valid) {
    for (const loc of r.locationDates ?? []) {
      if (loc.startDate && loc.endDate && loc.startDate <= loc.endDate) {
        const ls = parseDateUTC(loc.startDate);
        const le = parseDateUTC(loc.endDate);
        if (ls < minMs) minMs = ls;
        if (le > maxMs) maxMs = le;
      }
    }
  }

  const totalDays = Math.max(1, Math.round((maxMs - minMs) / dayMs) + 1);

  let bestCount = 0;
  let bestStartMs: number | null = null;
  let bestEndMs: number | null = null;
  let bestFamilies: string[] = [];

  const spanDays = Math.min(totalDays, 366);
  let currentCount = 0;
  let currentStart: number | null = null;
  let currentFamilies: string[] = [];

  for (let i = 0; i < spanDays; i++) {
    const day = minMs + i * dayMs;
    const familiesHere = parsed.filter((p) => p.start <= day && day <= p.end).map((p) => p.name);
    const count = familiesHere.length;

    if (count > bestCount) {
      bestCount = count;
      bestStartMs = day;
      bestEndMs = day;
      bestFamilies = familiesHere;
      currentCount = count;
      currentStart = day;
      currentFamilies = familiesHere;
    } else if (count === bestCount && currentCount === bestCount && currentStart !== null) {
      const sameSet =
        familiesHere.length === currentFamilies.length &&
        familiesHere.every((n) => currentFamilies.includes(n));
      if (sameSet && bestEndMs === day - dayMs) {
        bestEndMs = day;
      }
    } else {
      currentCount = count;
      currentStart = day;
      currentFamilies = familiesHere;
    }
  }

  return {
    rangeStart: formatDateUTC(minMs),
    rangeEnd: formatDateUTC(maxMs),
    totalDays,
    bestStart: bestStartMs !== null ? formatDateUTC(bestStartMs) : null,
    bestEnd: bestEndMs !== null ? formatDateUTC(bestEndMs) : null,
    bestCount,
    bestFamilies,
  };
}

export function groupLocationDates(responses: FamilyResponse[]): LocationDateGroup[] {
  const map = new Map<string, LocationDateGroup>();
  for (const r of responses) {
    for (const c of r.locationDates ?? []) {
      const cleaned = c.location.trim();
      if (!cleaned || !c.startDate || !c.endDate) continue;
      const key = cleaned.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          location: cleaned,
          entries: [],
          overlapStart: null,
          overlapEnd: null,
        });
      }
      map.get(key)!.entries.push({
        familyId: r.id,
        familyName: r.familyName,
        constraint: c,
      });
    }
  }

  const groups = [...map.values()].map((group) => {
    group.entries.sort((a, b) => a.constraint.startDate.localeCompare(b.constraint.startDate));
    if (group.entries.length >= 2) {
      let maxStart = group.entries[0].constraint.startDate;
      let minEnd = group.entries[0].constraint.endDate;
      for (const e of group.entries.slice(1)) {
        if (e.constraint.startDate > maxStart) maxStart = e.constraint.startDate;
        if (e.constraint.endDate < minEnd) minEnd = e.constraint.endDate;
      }
      if (maxStart <= minEnd) {
        group.overlapStart = maxStart;
        group.overlapEnd = minEnd;
      }
    }
    return group;
  });

  return groups.sort((a, b) => {
    const aStart = a.entries[0]?.constraint.startDate ?? '';
    const bStart = b.entries[0]?.constraint.startDate ?? '';
    return aStart.localeCompare(bStart);
  });
}

export function getBarPosition(
  startDate: string,
  endDate: string,
  rangeStart: string,
  rangeEnd: string
): { leftPct: number; widthPct: number } {
  const dayMs = 24 * 60 * 60 * 1000;
  const rStart = parseDateUTC(rangeStart);
  const rEnd = parseDateUTC(rangeEnd);
  const total = Math.max(1, (rEnd - rStart) / dayMs + 1);
  const s = parseDateUTC(startDate);
  const e = parseDateUTC(endDate);
  const left = Math.max(0, ((s - rStart) / dayMs / total) * 100);
  const width = Math.max(2, (((e - s) / dayMs + 1) / total) * 100);
  return { leftPct: left, widthPct: Math.min(100 - left, width) };
}

export function exportResponsesToCsv(responses: FamilyResponse[]): string {
  const headers = [
    'Family Name',
    'Primary Contact',
    'Departure City',
    'Adults',
    'Children',
    'Child Ages',
    'Earliest Date',
    'Latest Date',
    'Flexible',
    'Trip Days',
    'Blackout Notes',
    'Location Dates',
    'Activities',
    'Wishlist Notes',
    'Travel Needs',
    'Travel Notes',
    'Accommodation',
    'Child & Stay Needs',
    'Stay Notes',
    'Extra Notes',
    'Updated At',
  ];

  const escape = (val: unknown): string => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const formatLocDates = (items: LocationDateConstraint[]) =>
    (items ?? [])
      .map(
        (c) =>
          `${c.location}: ${c.startDate} to ${c.endDate} (${c.required ? 'Must' : 'Preferred'})${
            c.note ? ` [${c.note}]` : ''
          }`
      )
      .join('; ');

  const rows = responses.map((r) =>
    [
      r.familyName,
      r.contactName,
      r.departureCity,
      r.adultsCount,
      r.childrenCount,
      r.childrenAges.join('; '),
      r.earliestDate,
      r.latestDate,
      r.flexibleDates ? 'Yes' : 'No',
      r.preferredTripDays,
      r.blackoutNotes,
      formatLocDates(r.locationDates),
      r.activities.join('; '),
      r.wishlistNotes,
      r.travelNeeds.join('; '),
      r.travelNotes,
      r.accommodationType,
      r.childAndStayNeeds.join('; '),
      r.stayNotes,
      r.extraNotes,
      r.updatedAt,
    ]
      .map(escape)
      .join(',')
  );

  return [headers.map(escape).join(','), ...rows].join('\n');
}
