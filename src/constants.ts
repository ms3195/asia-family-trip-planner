import type {
  FamilyResponseInput,
  ItineraryLeg,
  LocationDateConstraint,
  PublicTripSettings,
} from './types';

export const DEFAULT_TRIP_SETTINGS: PublicTripSettings = {
  title: 'Asia Family Vacation Planner',
  subtitle:
    'Enter your family invite code to share your available dates, required dates by location, activities, travel needs, and kid or home-stay requirements.',
  targetWindowLabel: 'Summer 2027',
  rsvpDeadline: '',
  expectedFamilies: [],
  itineraryLegs: [],
  hasInviteCode: true,
  organizerConfigured: false,
};

export const LOCATION_SUGGESTIONS = [
  'Taiwan',
  'Taipei',
  'Japan',
  'Tokyo',
  'Kyoto',
  'Osaka',
  'Thailand',
  'Bangkok',
  'Chiang Mai',
  'South Korea',
  'Seoul',
  'Vietnam',
  'Singapore',
  'Bali',
  'Hong Kong',
  'Malaysia',
  'Philippines',
] as const;

export const ACTIVITY_OPTIONS = [
  'Street food & night markets',
  'Temples & heritage sites',
  'Theme parks & kid attractions',
  'Beaches & resorts',
  'Nature & scenic day trips',
  'Shopping & local crafts',
  'Museums & aquariums',
  'Hot springs & wellness',
  'Scenic train journeys',
  'Guided family tours',
  'Cooking classes',
  'Wildlife & zoos',
] as const;

export const TRAVEL_NEED_OPTIONS = [
  { id: 'rental_car', label: 'Need a rental car or private driver' },
  { id: 'stroller_friendly', label: 'Stroller-friendly routes & elevators' },
  { id: 'minimal_walking', label: 'Prefer minimal walking / frequent breaks' },
  { id: 'wheelchair_access', label: 'Wheelchair / step-free access' },
  { id: 'direct_flights', label: 'Direct flights preferred (or short layovers)' },
  { id: 'car_seat', label: 'Need child car seat(s) for transfers' },
  { id: 'medical_access', label: 'Stay near hospitals / pharmacies' },
  { id: 'motion_sickness', label: 'Avoid long winding mountain/boat rides' },
] as const;

export const CHILD_STAY_OPTIONS = [
  { id: 'bathtub', label: 'Bathtub required (for young kids)' },
  { id: 'crib', label: 'Crib / Pack-n-play needed' },
  { id: 'high_chair', label: 'High chair / booster seat' },
  { id: 'whole_home', label: 'Airbnb / whole home with living area' },
  { id: 'connecting_rooms', label: 'Connecting or adjacent bedrooms' },
  { id: 'kitchen', label: 'Full kitchen / kitchenette' },
  { id: 'washer_dryer', label: 'In-unit washer & dryer' },
  { id: 'elevator', label: 'Ground floor or elevator (no steep stairs)' },
  { id: 'quiet_naps', label: 'Quiet neighborhood for naps / early bedtime' },
  { id: 'pool', label: 'Kid-friendly pool' },
  { id: 'child_safety', label: 'Child-safe balcony / gated pool' },
  { id: 'near_transit', label: 'Short walk to subway / transit' },
] as const;

export const YOUNG_KID_TRAVEL_HINTS = new Set(['stroller_friendly', 'car_seat']);
export const YOUNG_KID_STAY_HINTS = new Set([
  'bathtub',
  'crib',
  'high_chair',
  'quiet_naps',
  'child_safety',
]);

export const ACCOMMODATION_OPTIONS = [
  { value: 'airbnb', label: 'Airbnb / Whole Home', desc: 'Shared kitchen, living room & laundry' },
  { value: 'hotel', label: 'Hotel / Resort', desc: 'Daily housekeeping, breakfast & front desk' },
  { value: 'either', label: 'Either / Mix', desc: 'Happy with both depending on the city' },
] as const;

export function createLocationDateRow(
  overrides?: Partial<LocationDateConstraint>
): LocationDateConstraint {
  return {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    location: '',
    startDate: '',
    endDate: '',
    required: true,
    note: '',
    ...overrides,
  };
}

export function createItineraryLegRow(overrides?: Partial<ItineraryLeg>): ItineraryLeg {
  return {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    location: '',
    startDate: '',
    endDate: '',
    note: '',
    ...overrides,
  };
}

export function createDefaultFormInput(): FamilyResponseInput {
  return {
    familyName: '',
    contactName: '',
    departureCity: '',
    adultsCount: 2,
    childrenCount: 0,
    childrenAges: [],
    earliestDate: '2027-06-14',
    latestDate: '2027-07-05',
    flexibleDates: true,
    preferredTripDays: 12,
    blackoutNotes: '',
    locationDates: [],
    activities: [],
    wishlistNotes: '',
    travelNeeds: [],
    travelNotes: '',
    accommodationType: 'either',
    childAndStayNeeds: [],
    stayNotes: '',
    extraNotes: '',
  };
}

export function getTravelNeedLabel(id: string): string {
  return TRAVEL_NEED_OPTIONS.find((item) => item.id === id)?.label ?? id;
}

export function getChildStayLabel(id: string): string {
  return CHILD_STAY_OPTIONS.find((item) => item.id === id)?.label ?? id;
}
