import type { FamilyResponseInput, TripSettings } from './types';

export const TRIP_SETTINGS_DOC_ID = 'main';

export const DEFAULT_TRIP_SETTINGS: Omit<TripSettings, 'ownerId' | 'updatedAt'> = {
  title: 'Asia Family Vacation Planner',
  subtitle:
    'Help us plan a trip that works for every generation. Share your available dates, dream stops, travel needs, and kid or home-stay requirements.',
  targetWindowLabel: 'Summer 2027',
  rsvpDeadline: '',
};

export const DESTINATION_OPTIONS = [
  'Japan',
  'Thailand',
  'South Korea',
  'Vietnam',
  'Singapore',
  'Bali / Indonesia',
  'Taiwan',
  'Malaysia',
  'Philippines',
  'Hong Kong',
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

export const DIETARY_OPTIONS = [
  'Vegetarian',
  'Vegan',
  'Halal',
  'Kosher',
  'Gluten-free',
  'Nut allergy',
  'Shellfish allergy',
  'Dairy-free',
  'Kid-friendly / mild food',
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

export const PACE_OPTIONS = [
  { value: 'relaxed', label: 'Relaxed', desc: '1 main activity/day, afternoon downtime' },
  { value: 'balanced', label: 'Balanced', desc: 'Mix of sightseeing & rest' },
  { value: 'packed', label: 'See it all', desc: 'Full days from morning to evening' },
] as const;

export const BUDGET_OPTIONS = [
  { value: 'budget', label: 'Value', desc: 'Smart & practical' },
  { value: 'moderate', label: 'Moderate', desc: 'Comfortable mid-range' },
  { value: 'comfortable', label: 'Upscale', desc: 'Spacious stays & private cars' },
  { value: 'luxury', label: 'Luxury', desc: '5-star resorts & full service' },
] as const;

export const ACCOMMODATION_OPTIONS = [
  { value: 'airbnb', label: 'Airbnb / Whole Home', desc: 'Shared kitchen, living room & laundry' },
  { value: 'hotel', label: 'Hotel / Resort', desc: 'Daily housekeeping, breakfast & front desk' },
  { value: 'either', label: 'Either / Mix', desc: 'Happy with both depending on the city' },
] as const;

export function createDefaultFormInput(): FamilyResponseInput {
  return {
    familyName: '',
    contactName: '',
    contactInfo: '',
    departureCity: '',
    adultsCount: 2,
    childrenCount: 0,
    childrenAges: [],
    earliestDate: '2027-06-15',
    latestDate: '2027-07-05',
    flexibleDates: true,
    preferredTripDays: 12,
    blackoutNotes: '',
    destinations: [],
    customDestination: '',
    activities: [],
    wishlistNotes: '',
    travelNeeds: [],
    dietaryNeeds: [],
    travelNotes: '',
    pacePreference: 'balanced',
    budgetTier: 'moderate',
    accommodationType: 'either',
    childAndStayNeeds: [],
    stayNotes: '',
    extraNotes: '',
    isShared: true,
  };
}

export const ASIA_DESTINATION_GUIDES = [
  {
    name: 'Tokyo & Kyoto, Japan',
    vibe: 'Culture, trains, theme parks & spotless transit',
    bathtubRating: 'High — Japanese tubs & deep soaking baths are standard',
    carNeeded: 'Optional in cities; helpful for Hakone/Fuji day trips',
    stayTip: 'Book Aparthotels (like MIMARU) or licensed Airbnbs early for big families.',
    highlights: ['Shinkansen bullet train', 'TeamLab & DisneySea', 'Nara deer park'],
  },
  {
    name: 'Bangkok & Chiang Mai, Thailand',
    vibe: 'Warm hospitality, food, beaches & great value',
    bathtubRating: 'Moderate — request villas or 4-5★ hotels with tubs',
    carNeeded: 'Recommended — affordable private van with driver for groups',
    stayTip: 'Serviced apartments & private pool villas are ideal for extended families.',
    highlights: ['Elephant sanctuaries', 'Night markets', 'Island hopping'],
  },
  {
    name: 'Singapore',
    vibe: 'Ultra stroller-friendly, safe, English-speaking hub',
    bathtubRating: 'Good — check family hotel rooms explicitly for tubs',
    carNeeded: 'Not needed — world-class MRT & GrabFamily with car seats',
    stayTip: 'Short-term Airbnbs are restricted; opt for serviced residences or hotels.',
    highlights: ['Gardens by the Bay', 'Singapore Zoo', 'Sentosa Island'],
  },
  {
    name: 'Taipei, Taiwan',
    vibe: 'Easy pace, incredible night markets & kid-friendly',
    bathtubRating: 'Good — hot spring hotels & modern suites often include tubs',
    carNeeded: 'Optional — private van great for Jiufen & Taroko/Sun Moon Lake',
    stayTip: 'Family suites near MRT stations keep nap transitions effortless.',
    highlights: ['Beitou hot springs', 'Taipei Zoo & gondola', 'Shifen lanterns'],
  },
  {
    name: 'Seoul, South Korea',
    vibe: 'Palaces, cafés, shopping & energetic neighborhoods',
    bathtubRating: 'Moderate — confirm room layout before booking',
    carNeeded: 'Optional — private van convenient for larger groups with strollers',
    stayTip: 'Look for elevator access in Airbnbs; older walk-ups have steep stairs.',
    highlights: ['Gyeongbokgung Palace', 'Lotte World', 'Han River parks'],
  },
  {
    name: 'Bali, Indonesia',
    vibe: 'Lush villas, rice terraces, pools & slow mornings',
    bathtubRating: 'High — luxury & family villas often feature soaking tubs',
    carNeeded: 'Essential — hire dedicated private driver(s) for the group',
    stayTip: 'Multi-bedroom villas with staff let grandparents and kids share one base.',
    highlights: ['Ubud rice terraces', 'Family beach clubs', 'Pool villa days'],
  },
] as const;

export function getTravelNeedLabel(id: string): string {
  return TRAVEL_NEED_OPTIONS.find((item) => item.id === id)?.label ?? id;
}

export function getChildStayLabel(id: string): string {
  return CHILD_STAY_OPTIONS.find((item) => item.id === id)?.label ?? id;
}
