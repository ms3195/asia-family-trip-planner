import type { FamilyResponse, ItineraryLeg, LocationDateConstraint } from '../types';
import { getChildStayLabel } from '../constants';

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

export interface LocationConflict {
  familyA: string;
  locationA: string;
  rangeA: string;
  familyB: string;
  locationB: string;
  rangeB: string;
  overlapStart: string;
  overlapEnd: string;
}

export interface ItineraryConflict {
  legId: string;
  legLocation: string;
  familyId: string;
  familyName: string;
  reason: string;
}

export interface HousingVehicleSummary {
  estimatedBedrooms: number;
  totalAdults: number;
  totalKids: number;
  youngKidsCount: number;
  familiesNeedingCar: number;
  carSeatFamilies: number;
  estimatedVans: number;
  amenityCounts: Array<{ id: string; label: string; count: number }>;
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

export function computeScheduleOverlap(
  responses: FamilyResponse[],
  itineraryLegs: ItineraryLeg[] = []
): OverlapResult | null {
  const valid = responses.filter(
    (r) => r.earliestDate && r.latestDate && r.earliestDate <= r.latestDate
  );
  if (valid.length === 0 && itineraryLegs.length === 0) return null;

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

  for (const leg of itineraryLegs) {
    if (leg.startDate && leg.endDate && leg.startDate <= leg.endDate) {
      const ls = parseDateUTC(leg.startDate);
      const le = parseDateUTC(leg.endDate);
      if (ls < minMs) minMs = ls;
      if (le > maxMs) maxMs = le;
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

// Detect impossible splits where two families MUST be in different locations on overlapping dates
export function findLocationSplitConflicts(responses: FamilyResponse[]): LocationConflict[] {
  const requiredEntries: Array<{
    familyId: string;
    familyName: string;
    location: string;
    startDate: string;
    endDate: string;
  }> = [];

  for (const r of responses) {
    for (const loc of r.locationDates ?? []) {
      if (loc.required && loc.location.trim() && loc.startDate && loc.endDate) {
        requiredEntries.push({
          familyId: r.id,
          familyName: r.familyName,
          location: loc.location.trim(),
          startDate: loc.startDate,
          endDate: loc.endDate,
        });
      }
    }
  }

  const conflicts: LocationConflict[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < requiredEntries.length; i++) {
    for (let j = i + 1; j < requiredEntries.length; j++) {
      const a = requiredEntries[i];
      const b = requiredEntries[j];
      if (a.familyId === b.familyId) continue;
      if (a.location.toLowerCase() === b.location.toLowerCase()) continue;
      const overlapStart = a.startDate > b.startDate ? a.startDate : b.startDate;
      const overlapEnd = a.endDate < b.endDate ? a.endDate : b.endDate;
      if (overlapStart <= overlapEnd) {
        const key = [
          `${a.familyId}:${a.location.toLowerCase()}:${a.startDate}`,
          `${b.familyId}:${b.location.toLowerCase()}:${b.startDate}`,
        ]
          .sort()
          .join('|');
        if (seen.has(key)) continue;
        seen.add(key);
        conflicts.push({
          familyA: a.familyName,
          locationA: a.location,
          rangeA: `${formatShortDate(a.startDate)} – ${formatShortDate(a.endDate)}`,
          familyB: b.familyName,
          locationB: b.location,
          rangeB: `${formatShortDate(b.startDate)} – ${formatShortDate(b.endDate)}`,
          overlapStart,
          overlapEnd,
        });
      }
    }
  }

  return conflicts;
}

// Compare each family's availability and required location dates against the organizer's draft itinerary
export function findItineraryConflicts(
  responses: FamilyResponse[],
  itineraryLegs: ItineraryLeg[]
): ItineraryConflict[] {
  if (itineraryLegs.length === 0) return [];
  const conflicts: ItineraryConflict[] = [];

  for (const leg of itineraryLegs) {
    if (!leg.location || !leg.startDate || !leg.endDate) continue;
    for (const r of responses) {
      if (r.latestDate < leg.startDate) {
        conflicts.push({
          legId: leg.id,
          legLocation: leg.location,
          familyId: r.id,
          familyName: r.familyName,
          reason: `leaves on ${formatShortDate(r.latestDate)}, before ${leg.location} starts (${formatShortDate(
            leg.startDate
          )})`,
        });
      } else if (r.earliestDate > leg.endDate) {
        conflicts.push({
          legId: leg.id,
          legLocation: leg.location,
          familyId: r.id,
          familyName: r.familyName,
          reason: `arrives on ${formatShortDate(r.earliestDate)}, after ${leg.location} ends (${formatShortDate(
            leg.endDate
          )})`,
        });
      } else if (r.earliestDate > leg.startDate) {
        conflicts.push({
          legId: leg.id,
          legLocation: leg.location,
          familyId: r.id,
          familyName: r.familyName,
          reason: `arrives mid-leg on ${formatShortDate(r.earliestDate)} (${leg.location} starts ${formatShortDate(
            leg.startDate
          )})`,
        });
      } else if (r.latestDate < leg.endDate) {
        conflicts.push({
          legId: leg.id,
          legLocation: leg.location,
          familyId: r.id,
          familyName: r.familyName,
          reason: `departs mid-leg on ${formatShortDate(r.latestDate)} (${leg.location} ends ${formatShortDate(
            leg.endDate
          )})`,
        });
      }

      for (const reqLoc of r.locationDates ?? []) {
        if (!reqLoc.required || !reqLoc.location) continue;
        if (reqLoc.location.toLowerCase() === leg.location.toLowerCase()) continue;
        const overlapStart = reqLoc.startDate > leg.startDate ? reqLoc.startDate : leg.startDate;
        const overlapEnd = reqLoc.endDate < leg.endDate ? reqLoc.endDate : leg.endDate;
        if (overlapStart <= overlapEnd) {
          conflicts.push({
            legId: leg.id,
            legLocation: leg.location,
            familyId: r.id,
            familyName: r.familyName,
            reason: `must be in ${reqLoc.location} (${formatShortDate(
              reqLoc.startDate
            )} – ${formatShortDate(reqLoc.endDate)})`,
          });
        }
      }
    }
  }

  return conflicts;
}

export function matchMissingFamilies(
  expectedFamilies: string[],
  responses: FamilyResponse[]
): { respondedCount: number; missing: string[] } {
  const norm = (s: string) => s.toLowerCase().replace(/^the\s+/, '').replace(/\s+family$/, '').trim();
  const submittedNames = responses.map((r) => ({
    family: norm(r.familyName),
    contact: norm(r.contactName),
  }));

  const missing: string[] = [];
  let respondedCount = 0;

  for (const expected of expectedFamilies) {
    const target = norm(expected);
    if (!target) continue;
    const matched = submittedNames.some(
      (s) =>
        s.family === target ||
        s.family.includes(target) ||
        target.includes(s.family) ||
        s.contact === target ||
        s.contact.includes(target)
    );
    if (matched) respondedCount++;
    else missing.push(expected);
  }

  return { respondedCount, missing };
}

export function computeHousingVehicleSummary(responses: FamilyResponse[]): HousingVehicleSummary {
  let estimatedBedrooms = 0;
  let totalAdults = 0;
  let totalKids = 0;
  let youngKidsCount = 0;
  let familiesNeedingCar = 0;
  let carSeatFamilies = 0;
  let carTravelers = 0;

  const amenityMap = new Map<string, number>();

  for (const r of responses) {
    totalAdults += r.adultsCount;
    totalKids += r.childrenCount;
    youngKidsCount += (r.childrenAges ?? []).filter((age) => age <= 4).length;

    // Conservative bedroom estimate per family unit
    const adultRooms = Math.max(1, Math.ceil(r.adultsCount / 2));
    const kidRooms = r.childrenCount > 0 ? Math.ceil(r.childrenCount / 2) : 0;
    estimatedBedrooms += adultRooms + kidRooms;

    if (r.travelNeeds.includes('rental_car')) {
      familiesNeedingCar++;
      carTravelers += r.adultsCount + r.childrenCount;
    }
    if (r.travelNeeds.includes('car_seat')) {
      carSeatFamilies++;
    }

    for (const id of r.childAndStayNeeds ?? []) {
      amenityMap.set(id, (amenityMap.get(id) ?? 0) + 1);
    }
  }

  const estimatedVans =
    familiesNeedingCar === 0 ? 0 : Math.max(1, Math.ceil(carTravelers / 6));

  const amenityCounts = [...amenityMap.entries()]
    .map(([id, count]) => ({ id, label: getChildStayLabel(id), count }))
    .sort((a, b) => b.count - a.count);

  return {
    estimatedBedrooms,
    totalAdults,
    totalKids,
    youngKidsCount,
    familiesNeedingCar,
    carSeatFamilies,
    estimatedVans,
    amenityCounts,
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
