export type PacePreference = 'relaxed' | 'balanced' | 'packed';
export type BudgetTier = 'budget' | 'moderate' | 'comfortable' | 'luxury';
export type AccommodationType = 'airbnb' | 'hotel' | 'either';

export interface FamilyResponse {
  id: string;
  ownerId: string;
  familyName: string;
  contactName: string;
  contactInfo: string;
  departureCity: string;
  adultsCount: number;
  childrenCount: number;
  childrenAges: number[];
  earliestDate: string;
  latestDate: string;
  flexibleDates: boolean;
  preferredTripDays: number;
  blackoutNotes: string;
  destinations: string[];
  customDestination: string;
  activities: string[];
  wishlistNotes: string;
  travelNeeds: string[];
  dietaryNeeds: string[];
  travelNotes: string;
  pacePreference: PacePreference;
  budgetTier: BudgetTier;
  accommodationType: AccommodationType;
  childAndStayNeeds: string[];
  stayNotes: string;
  extraNotes: string;
  isShared: boolean;
  createdAt: string;
  updatedAt: string;
}

export type FamilyResponseInput = Omit<FamilyResponse, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;

export interface TripSettings {
  ownerId: string;
  title: string;
  subtitle: string;
  targetWindowLabel: string;
  rsvpDeadline: string;
  updatedAt: string;
}
