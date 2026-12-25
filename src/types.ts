export type AccommodationType = 'airbnb' | 'hotel' | 'either';

export interface LocationDateConstraint {
  id: string;
  location: string;
  startDate: string;
  endDate: string;
  required: boolean;
  note: string;
}

export interface ItineraryLeg {
  id: string;
  location: string;
  startDate: string;
  endDate: string;
  note: string;
}

export interface TripComment {
  id: string;
  authorName: string;
  message: string;
  createdAt: string;
}

export interface FamilyResponse {
  id: string;
  familyName: string;
  contactName: string;
  departureCity: string;
  adultsCount: number;
  childrenCount: number;
  childrenAges: number[];
  earliestDate: string;
  latestDate: string;
  flexibleDates: boolean;
  preferredTripDays: number;
  blackoutNotes: string;
  locationDates: LocationDateConstraint[];
  activities: string[];
  wishlistNotes: string;
  travelNeeds: string[];
  travelNotes: string;
  accommodationType: AccommodationType;
  childAndStayNeeds: string[];
  stayNotes: string;
  extraNotes: string;
  createdAt: string;
  updatedAt: string;
}

export type FamilyResponseInput = Omit<FamilyResponse, 'id' | 'createdAt' | 'updatedAt'>;

export interface PublicTripSettings {
  title: string;
  subtitle: string;
  targetWindowLabel: string;
  rsvpDeadline: string;
  expectedFamilies: string[];
  itineraryLegs: ItineraryLeg[];
  hasInviteCode: boolean;
  organizerConfigured: boolean;
}

export interface OrganizerTripSettings extends PublicTripSettings {
  inviteCode: string;
  organizerEmail: string;
}
