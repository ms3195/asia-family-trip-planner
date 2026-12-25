import type {
  FamilyResponse,
  FamilyResponseInput,
  ItineraryLeg,
  OrganizerTripSettings,
  PublicTripSettings,
  TripComment,
} from './types';

const INVITE_CODE_KEY = 'asia_trip_invite_code';
const EDIT_TOKENS_KEY = 'asia_trip_edit_tokens';
const COMMENT_TOKENS_KEY = 'asia_trip_comment_tokens';
const FORM_DRAFT_KEY = 'asia_trip_form_draft';
const ORGANIZER_TOKEN_KEY = 'asia_trip_organizer_token';

export function getSavedInviteCode(): string {
  try {
    return (localStorage.getItem(INVITE_CODE_KEY) || '').trim().toUpperCase();
  } catch {
    return '';
  }
}

export function saveInviteCode(code: string): void {
  try {
    localStorage.setItem(INVITE_CODE_KEY, code.trim().toUpperCase());
  } catch {
    // ignore storage errors
  }
}

export function clearInviteCode(): void {
  try {
    localStorage.removeItem(INVITE_CODE_KEY);
  } catch {
    // ignore
  }
}

export function getOrganizerToken(): string {
  try {
    return localStorage.getItem(ORGANIZER_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function saveOrganizerToken(token: string): void {
  try {
    localStorage.setItem(ORGANIZER_TOKEN_KEY, token);
  } catch {
    // ignore
  }
}

export function clearOrganizerToken(): void {
  try {
    localStorage.removeItem(ORGANIZER_TOKEN_KEY);
  } catch {
    // ignore
  }
}

export function getEditTokens(): Record<string, string> {
  try {
    const raw = localStorage.getItem(EDIT_TOKENS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function saveEditToken(responseId: string, token: string): void {
  try {
    const current = getEditTokens();
    current[responseId] = token;
    localStorage.setItem(EDIT_TOKENS_KEY, JSON.stringify(current));
  } catch {
    // ignore
  }
}

export function removeEditToken(responseId: string): void {
  try {
    const current = getEditTokens();
    delete current[responseId];
    localStorage.setItem(EDIT_TOKENS_KEY, JSON.stringify(current));
  } catch {
    // ignore
  }
}

export function getCommentTokens(): Record<string, string> {
  try {
    const raw = localStorage.getItem(COMMENT_TOKENS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function saveCommentToken(commentId: string, token: string): void {
  try {
    const current = getCommentTokens();
    current[commentId] = token;
    localStorage.setItem(COMMENT_TOKENS_KEY, JSON.stringify(current));
  } catch {
    // ignore
  }
}

export function removeCommentToken(commentId: string): void {
  try {
    const current = getCommentTokens();
    delete current[commentId];
    localStorage.setItem(COMMENT_TOKENS_KEY, JSON.stringify(current));
  } catch {
    // ignore
  }
}

export function loadFormDraft(): {
  form: FamilyResponseInput;
  adultsText: string;
  childrenText: string;
  tripDaysText: string;
  savedAt: string;
} | null {
  try {
    const raw = localStorage.getItem(FORM_DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveFormDraft(draft: {
  form: FamilyResponseInput;
  adultsText: string;
  childrenText: string;
  tripDaysText: string;
}): void {
  try {
    localStorage.setItem(
      FORM_DRAFT_KEY,
      JSON.stringify({ ...draft, savedAt: new Date().toISOString() })
    );
  } catch {
    // ignore
  }
}

export function clearFormDraft(): void {
  try {
    localStorage.removeItem(FORM_DRAFT_KEY);
  } catch {
    // ignore
  }
}

export function buildPersonalEditLink(
  inviteCode: string,
  responseId: string,
  editToken: string
): string {
  const url = new URL(window.location.origin + window.location.pathname);
  if (inviteCode) url.searchParams.set('code', inviteCode);
  url.searchParams.set('edit', responseId);
  url.searchParams.set('token', editToken);
  return url.toString();
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchPublicTrip(): Promise<PublicTripSettings> {
  const res = await fetch('/api/trip');
  return parseJson<PublicTripSettings>(res);
}

export async function verifyInviteCode(
  code: string
): Promise<{ valid: boolean; inviteCode: string }> {
  const res = await fetch('/api/invite/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  });
  return parseJson<{ valid: boolean; inviteCode: string }>(res);
}

export async function setupOrganizer(
  username: string,
  password: string
): Promise<{ sessionToken: string; username: string; settings: OrganizerTripSettings }> {
  const res = await fetch('/api/organizer/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return parseJson(res);
}

export async function loginOrganizer(
  username: string,
  password: string
): Promise<{ sessionToken: string; username: string; settings: OrganizerTripSettings }> {
  const res = await fetch('/api/organizer/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return parseJson(res);
}

export async function logoutOrganizer(sessionToken: string): Promise<void> {
  await fetch('/api/organizer/logout', {
    method: 'POST',
    headers: sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {},
  }).catch(() => {});
}

export async function fetchOrganizerSettings(sessionToken: string): Promise<OrganizerTripSettings> {
  const res = await fetch('/api/trip/settings', {
    headers: { Authorization: `Bearer ${sessionToken}` },
  });
  return parseJson<OrganizerTripSettings>(res);
}

export async function saveOrganizerSettings(
  sessionToken: string,
  payload: {
    title: string;
    subtitle: string;
    targetWindowLabel: string;
    rsvpDeadline: string;
    inviteCode: string;
    expectedFamilies: string[];
    itineraryLegs: ItineraryLeg[];
  }
): Promise<OrganizerTripSettings> {
  const res = await fetch('/api/trip/settings', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJson<OrganizerTripSettings>(res);
}

export async function fetchResponses(opts: {
  inviteCode?: string;
  sessionToken?: string;
}): Promise<FamilyResponse[]> {
  const headers: Record<string, string> = {};
  if (opts.inviteCode) headers['x-invite-code'] = opts.inviteCode;
  if (opts.sessionToken) headers.Authorization = `Bearer ${opts.sessionToken}`;
  const res = await fetch('/api/responses', { headers });
  const data = await parseJson<{ responses: FamilyResponse[] }>(res);
  return data.responses;
}

export async function createResponse(
  payload: FamilyResponseInput,
  opts: { inviteCode?: string; sessionToken?: string }
): Promise<{ response: FamilyResponse; editToken: string }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.inviteCode) headers['x-invite-code'] = opts.inviteCode;
  if (opts.sessionToken) headers.Authorization = `Bearer ${opts.sessionToken}`;
  const res = await fetch('/api/responses', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  return parseJson<{ response: FamilyResponse; editToken: string }>(res);
}

export async function updateResponse(
  id: string,
  payload: FamilyResponseInput,
  opts: { inviteCode?: string; editToken?: string; sessionToken?: string }
): Promise<FamilyResponse> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.inviteCode) headers['x-invite-code'] = opts.inviteCode;
  if (opts.editToken) headers['x-edit-token'] = opts.editToken;
  if (opts.sessionToken) headers.Authorization = `Bearer ${opts.sessionToken}`;
  const res = await fetch(`/api/responses/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ response: FamilyResponse }>(res);
  return data.response;
}

export async function deleteResponse(
  id: string,
  opts: { inviteCode?: string; editToken?: string; sessionToken?: string }
): Promise<void> {
  const headers: Record<string, string> = {};
  if (opts.inviteCode) headers['x-invite-code'] = opts.inviteCode;
  if (opts.editToken) headers['x-edit-token'] = opts.editToken;
  if (opts.sessionToken) headers.Authorization = `Bearer ${opts.sessionToken}`;
  const res = await fetch(`/api/responses/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers,
  });
  await parseJson<{ deleted: boolean }>(res);
}

export async function fetchComments(opts: {
  inviteCode?: string;
  sessionToken?: string;
}): Promise<TripComment[]> {
  const headers: Record<string, string> = {};
  if (opts.inviteCode) headers['x-invite-code'] = opts.inviteCode;
  if (opts.sessionToken) headers.Authorization = `Bearer ${opts.sessionToken}`;
  const res = await fetch('/api/comments', { headers });
  const data = await parseJson<{ comments: TripComment[] }>(res);
  return data.comments;
}

export async function createComment(
  authorName: string,
  message: string,
  opts: { inviteCode?: string; sessionToken?: string }
): Promise<{ comment: TripComment; editToken: string }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.inviteCode) headers['x-invite-code'] = opts.inviteCode;
  if (opts.sessionToken) headers.Authorization = `Bearer ${opts.sessionToken}`;
  const res = await fetch('/api/comments', {
    method: 'POST',
    headers,
    body: JSON.stringify({ authorName, message }),
  });
  return parseJson<{ comment: TripComment; editToken: string }>(res);
}

export async function deleteComment(
  id: string,
  opts: { inviteCode?: string; editToken?: string; sessionToken?: string }
): Promise<void> {
  const headers: Record<string, string> = {};
  if (opts.inviteCode) headers['x-invite-code'] = opts.inviteCode;
  if (opts.editToken) headers['x-edit-token'] = opts.editToken;
  if (opts.sessionToken) headers.Authorization = `Bearer ${opts.sessionToken}`;
  const res = await fetch(`/api/comments/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers,
  });
  await parseJson<{ deleted: boolean }>(res);
}
