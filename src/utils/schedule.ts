import type { FamilyResponse } from '../types';

export interface OverlapResult {
  rangeStart: string;
  rangeEnd: string;
  totalDays: number;
  bestStart: string | null;
  bestEnd: string | null;
  bestCount: number;
  bestFamilies: string[];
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

  const totalDays = Math.max(1, Math.round((maxMs - minMs) / dayMs) + 1);

  // Sample day-by-day to find the contiguous window with maximum overlapping families
  let bestCount = 0;
  let bestStartMs: number | null = null;
  let bestEndMs: number | null = null;
  let bestFamilies: string[] = [];

  // Limit loop guard to 366 days to stay snappy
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
    'Contact',
    'Contact Info',
    'Departure City',
    'Adults',
    'Children',
    'Child Ages',
    'Earliest Date',
    'Latest Date',
    'Flexible',
    'Trip Days',
    'Blackout Notes',
    'Destinations',
    'Custom Destination',
    'Activities',
    'Wishlist Notes',
    'Travel Needs',
    'Dietary Needs',
    'Travel Notes',
    'Pace',
    'Budget',
    'Accommodation',
    'Child & Stay Needs',
    'Stay Notes',
    'Extra Notes',
    'Shared',
    'Updated At',
  ];

  const escape = (val: unknown): string => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = responses.map((r) =>
    [
      r.familyName,
      r.contactName,
      r.contactInfo,
      r.departureCity,
      r.adultsCount,
      r.childrenCount,
      r.childrenAges.join('; '),
      r.earliestDate,
      r.latestDate,
      r.flexibleDates ? 'Yes' : 'No',
      r.preferredTripDays,
      r.blackoutNotes,
      r.destinations.join('; '),
      r.customDestination,
      r.activities.join('; '),
      r.wishlistNotes,
      r.travelNeeds.join('; '),
      r.dietaryNeeds.join('; '),
      r.travelNotes,
      r.pacePreference,
      r.budgetTier,
      r.accommodationType,
      r.childAndStayNeeds.join('; '),
      r.stayNotes,
      r.extraNotes,
      r.isShared ? 'Yes' : 'No',
      r.updatedAt,
    ]
      .map(escape)
      .join(',')
  );

  return [headers.map(escape).join(','), ...rows].join('\n');
}
