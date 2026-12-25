import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfig = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'firebase-applet-config.json'), 'utf8')
);

const adminApp = getApps().length
  ? getApps()[0]
  : initializeApp({ projectId: firebaseConfig.projectId });
const db = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);

const TRIP_DOC_REF = db.collection('tripSettings').doc('main');
const RESPONSES_COL = db.collection('familyResponses');
const SESSIONS_COL = db.collection('organizerSessions');
const COMMENTS_COL = db.collection('tripComments');

const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ALLOWED_ACCOMMODATION = new Set(['airbnb', 'hotel', 'either']);

const DEFAULT_SETTINGS = {
  title: 'Asia Family Vacation Planner',
  subtitle:
    'Enter your family invite code to share your available dates, required dates by location, activities, travel needs, and kid or home-stay requirements.',
  targetWindowLabel: 'Summer 2027',
  rsvpDeadline: '',
  expectedFamilies: [],
  itineraryLegs: [],
  inviteCode: (process.env.INITIAL_INVITE_CODE || 'ASIA2027').trim().toUpperCase(),
  organizerUsername: '',
  organizerPasswordHash: '',
  updatedAt: '',
};

function normalizeCode(val) {
  return typeof val === 'string' ? val.trim().toUpperCase() : '';
}

function normalizeUsername(val) {
  return typeof val === 'string' ? val.trim().toLowerCase() : '';
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string' || !storedHash.includes(':')) {
    return false;
  }
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const derivedHex = crypto.scryptSync(String(password || ''), salt, 64).toString('hex');
  return safeEqual(derivedHex, expectedHex);
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token || '')).digest('hex');
}

async function createSession(username) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const now = Date.now();
  await SESSIONS_COL.doc(tokenHash).set({
    username,
    createdAt: new Date(now).toISOString(),
    expiresAt: now + SESSION_TTL_MS,
  });
  return rawToken;
}

async function verifyOrganizerSession(req) {
  const authHeader = req.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const rawToken = authHeader.slice(7).trim();
  if (!rawToken) return null;
  const tokenHash = hashToken(rawToken);
  const snap = await SESSIONS_COL.doc(tokenHash).get();
  if (!snap.exists) return null;
  const data = snap.data() || {};
  if (typeof data.expiresAt !== 'number' || data.expiresAt < Date.now()) {
    await SESSIONS_COL.doc(tokenHash).delete().catch(() => {});
    return null;
  }
  return { tokenHash, username: data.username || '' };
}

function cleanString(val, maxLen) {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function cleanStringList(val, maxItems, maxItemLen = 100) {
  if (!Array.isArray(val)) return [];
  const out = [];
  for (const item of val) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, maxItemLen);
    if (trimmed && !out.includes(trimmed)) out.push(trimmed);
    if (out.length >= maxItems) break;
  }
  return out;
}

function cleanItineraryLegs(val) {
  if (!Array.isArray(val)) return { legs: [] };
  const legs = [];
  for (const item of val.slice(0, 20)) {
    if (!item || typeof item !== 'object') continue;
    const location = cleanString(item.location, 80);
    const startDate = cleanString(item.startDate, 10);
    const endDate = cleanString(item.endDate, 10);
    const note = cleanString(item.note, 200);
    if (!location && !note) continue;
    if (!location) return { error: 'Each draft itinerary leg needs a location name.' };
    if (!DATE_RE.test(startDate) || !DATE_RE.test(endDate)) {
      return { error: `Itinerary leg "${location}" needs valid start and end dates.` };
    }
    if (startDate > endDate) {
      return { error: `For itinerary leg "${location}", end date must be on or after start date.` };
    }
    legs.push({
      id: cleanString(item.id, 40) || crypto.randomBytes(6).toString('hex'),
      location,
      startDate,
      endDate,
      note,
    });
  }
  legs.sort((a, b) => a.startDate.localeCompare(b.startDate));
  return { legs };
}

async function getOrInitSettings() {
  const snap = await TRIP_DOC_REF.get();
  if (snap.exists) {
    const data = snap.data() || {};
    return {
      title: typeof data.title === 'string' ? data.title : DEFAULT_SETTINGS.title,
      subtitle: typeof data.subtitle === 'string' ? data.subtitle : DEFAULT_SETTINGS.subtitle,
      targetWindowLabel:
        typeof data.targetWindowLabel === 'string'
          ? data.targetWindowLabel
          : DEFAULT_SETTINGS.targetWindowLabel,
      rsvpDeadline: typeof data.rsvpDeadline === 'string' ? data.rsvpDeadline : '',
      expectedFamilies: Array.isArray(data.expectedFamilies)
        ? cleanStringList(data.expectedFamilies, 40, 80)
        : [],
      itineraryLegs: Array.isArray(data.itineraryLegs) ? data.itineraryLegs : [],
      inviteCode: normalizeCode(data.inviteCode) || DEFAULT_SETTINGS.inviteCode,
      organizerUsername: normalizeUsername(data.organizerUsername),
      organizerPasswordHash:
        typeof data.organizerPasswordHash === 'string' ? data.organizerPasswordHash : '',
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : '',
    };
  }

  const now = new Date().toISOString();
  const initial = { ...DEFAULT_SETTINGS, updatedAt: now };
  await TRIP_DOC_REF.set(initial);
  return initial;
}

function toPublicSettingsDto(s) {
  return {
    title: s.title,
    subtitle: s.subtitle,
    targetWindowLabel: s.targetWindowLabel,
    rsvpDeadline: s.rsvpDeadline,
    expectedFamilies: s.expectedFamilies,
    itineraryLegs: s.itineraryLegs,
    hasInviteCode: Boolean(s.inviteCode),
    organizerConfigured: Boolean(s.organizerPasswordHash),
  };
}

function toOrganizerSettingsDto(s) {
  return {
    ...toPublicSettingsDto(s),
    inviteCode: s.inviteCode,
    organizerEmail: s.organizerUsername,
  };
}

function verifyInviteCodeHeader(req, settings) {
  const supplied = normalizeCode(req.get('x-invite-code') || '');
  return safeEqual(supplied, settings.inviteCode);
}

function cleanAges(val) {
  if (!Array.isArray(val)) return [];
  return val
    .map((n) => Number(n))
    .filter((n) => Number.isFinite(n) && n >= 0 && n <= 18)
    .map((n) => Math.round(n))
    .slice(0, 20)
    .sort((a, b) => a - b);
}

function validateAndSanitizeResponse(body) {
  if (!body || typeof body !== 'object') {
    return { error: 'Invalid submission payload.' };
  }

  const familyName = cleanString(body.familyName, 120);
  const contactName = cleanString(body.contactName, 120);
  if (!familyName) return { error: 'Family name is required.' };
  if (!contactName) return { error: 'Primary contact name is required.' };

  const earliestDate = cleanString(body.earliestDate, 10);
  const latestDate = cleanString(body.latestDate, 10);
  if (!DATE_RE.test(earliestDate) || !DATE_RE.test(latestDate)) {
    return { error: 'Valid earliest and latest dates (YYYY-MM-DD) are required.' };
  }
  if (earliestDate > latestDate) {
    return { error: 'Latest return date must be on or after earliest departure date.' };
  }

  const adultsCount = Math.round(Number(body.adultsCount));
  if (!Number.isFinite(adultsCount) || adultsCount < 1 || adultsCount > 20) {
    return { error: 'Adults count must be between 1 and 20.' };
  }

  const childrenCount = Math.round(Number(body.childrenCount ?? 0));
  if (!Number.isFinite(childrenCount) || childrenCount < 0 || childrenCount > 20) {
    return { error: 'Children count must be between 0 and 20.' };
  }

  const preferredTripDays = Math.round(Number(body.preferredTripDays ?? 12));
  if (!Number.isFinite(preferredTripDays) || preferredTripDays < 1 || preferredTripDays > 60) {
    return { error: 'Preferred trip length must be between 1 and 60 days.' };
  }

  const rawLocDates = Array.isArray(body.locationDates) ? body.locationDates : [];
  const locationDates = [];
  for (const item of rawLocDates.slice(0, 20)) {
    if (!item || typeof item !== 'object') continue;
    const location = cleanString(item.location, 80);
    const startDate = cleanString(item.startDate, 10);
    const endDate = cleanString(item.endDate, 10);
    if (!location && !item.note) continue;
    if (!location) return { error: 'Each location date entry needs a location name.' };
    if (!DATE_RE.test(startDate) || !DATE_RE.test(endDate)) {
      return { error: `Location "${location}" needs valid start and end dates.` };
    }
    if (startDate > endDate) {
      return { error: `For "${location}", the end date must be on or after the start date.` };
    }
    locationDates.push({
      id: cleanString(item.id, 40) || crypto.randomBytes(6).toString('hex'),
      location,
      startDate,
      endDate,
      required: Boolean(item.required),
      note: cleanString(item.note, 200),
    });
  }

  const accommodationType = ALLOWED_ACCOMMODATION.has(body.accommodationType)
    ? body.accommodationType
    : 'either';

  return {
    data: {
      familyName,
      contactName,
      departureCity: cleanString(body.departureCity, 120),
      adultsCount,
      childrenCount,
      childrenAges: cleanAges(body.childrenAges),
      earliestDate,
      latestDate,
      flexibleDates: Boolean(body.flexibleDates),
      preferredTripDays,
      blackoutNotes: cleanString(body.blackoutNotes, 600),
      locationDates,
      activities: cleanStringList(body.activities, 25, 100),
      wishlistNotes: cleanString(body.wishlistNotes, 1000),
      travelNeeds: cleanStringList(body.travelNeeds, 20, 80),
      travelNotes: cleanString(body.travelNotes, 800),
      accommodationType,
      childAndStayNeeds: cleanStringList(body.childAndStayNeeds, 25, 80),
      stayNotes: cleanString(body.stayNotes, 800),
      extraNotes: cleanString(body.extraNotes, 1000),
    },
  };
}

function toPublicResponse(docSnap) {
  const d = docSnap.data() || {};
  return {
    id: docSnap.id,
    familyName: d.familyName || '',
    contactName: d.contactName || '',
    departureCity: d.departureCity || '',
    adultsCount: d.adultsCount ?? 1,
    childrenCount: d.childrenCount ?? 0,
    childrenAges: Array.isArray(d.childrenAges) ? d.childrenAges : [],
    earliestDate: d.earliestDate || '',
    latestDate: d.latestDate || '',
    flexibleDates: Boolean(d.flexibleDates),
    preferredTripDays: d.preferredTripDays ?? 12,
    blackoutNotes: d.blackoutNotes || '',
    locationDates: Array.isArray(d.locationDates) ? d.locationDates : [],
    activities: Array.isArray(d.activities) ? d.activities : [],
    wishlistNotes: d.wishlistNotes || '',
    travelNeeds: Array.isArray(d.travelNeeds) ? d.travelNeeds : [],
    travelNotes: d.travelNotes || '',
    accommodationType: ALLOWED_ACCOMMODATION.has(d.accommodationType)
      ? d.accommodationType
      : 'either',
    childAndStayNeeds: Array.isArray(d.childAndStayNeeds) ? d.childAndStayNeeds : [],
    stayNotes: d.stayNotes || '',
    extraNotes: d.extraNotes || '',
    createdAt: d.createdAt || '',
    updatedAt: d.updatedAt || '',
  };
}

function toPublicComment(docSnap) {
  const d = docSnap.data() || {};
  return {
    id: docSnap.id,
    authorName: d.authorName || '',
    message: d.message || '',
    createdAt: d.createdAt || '',
  };
}

const app = express();
app.use(express.json({ limit: '150kb' }));

const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.get('/healthz', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.get('/api/trip', async (_req, res) => {
  try {
    const s = await getOrInitSettings();
    res.json(toPublicSettingsDto(s));
  } catch (err) {
    console.error('GET /api/trip error:', err);
    res.status(500).json({ error: 'Could not load trip details.' });
  }
});

app.post('/api/invite/verify', async (req, res) => {
  try {
    const settings = await getOrInitSettings();
    const code = normalizeCode(req.body?.code);
    if (!code || !safeEqual(code, settings.inviteCode)) {
      return res
        .status(401)
        .json({ valid: false, error: 'Invalid invite code. Please check with the trip organizer.' });
    }
    return res.json({ valid: true, inviteCode: settings.inviteCode });
  } catch (err) {
    console.error('POST /api/invite/verify error:', err);
    return res.status(500).json({ error: 'Could not verify invite code.' });
  }
});

app.post('/api/organizer/setup', async (req, res) => {
  try {
    const settings = await getOrInitSettings();
    if (settings.organizerPasswordHash) {
      return res.status(409).json({ error: 'An organizer account has already been created.' });
    }

    const username = normalizeUsername(req.body?.username);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (username.length < 3 || username.length > 80) {
      return res.status(400).json({ error: 'Username or email must be 3–80 characters.' });
    }
    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }

    const organizerPasswordHash = hashPassword(password);
    const updated = {
      ...settings,
      organizerUsername: username,
      organizerPasswordHash,
      updatedAt: new Date().toISOString(),
    };

    await TRIP_DOC_REF.set(updated);
    const sessionToken = await createSession(username);
    return res.status(201).json({
      sessionToken,
      username,
      settings: toOrganizerSettingsDto(updated),
    });
  } catch (err) {
    console.error('POST /api/organizer/setup error:', err);
    return res.status(500).json({ error: 'Could not create organizer account.' });
  }
});

app.post('/api/organizer/login', async (req, res) => {
  try {
    const settings = await getOrInitSettings();
    if (!settings.organizerPasswordHash) {
      return res.status(400).json({ error: 'No organizer account exists yet. Please create one first.' });
    }

    const username = normalizeUsername(req.body?.username);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (
      !safeEqual(username, settings.organizerUsername) ||
      !verifyPassword(password, settings.organizerPasswordHash)
    ) {
      return res.status(401).json({ error: 'Incorrect username/email or password.' });
    }

    const sessionToken = await createSession(settings.organizerUsername);
    return res.json({
      sessionToken,
      username: settings.organizerUsername,
      settings: toOrganizerSettingsDto(settings),
    });
  } catch (err) {
    console.error('POST /api/organizer/login error:', err);
    return res.status(500).json({ error: 'Could not sign in.' });
  }
});

app.post('/api/organizer/logout', async (req, res) => {
  try {
    const session = await verifyOrganizerSession(req);
    if (session) {
      await SESSIONS_COL.doc(session.tokenHash).delete().catch(() => {});
    }
    return res.json({ loggedOut: true });
  } catch (err) {
    console.error('POST /api/organizer/logout error:', err);
    return res.status(500).json({ error: 'Could not sign out.' });
  }
});

app.get('/api/trip/settings', async (req, res) => {
  try {
    const session = await verifyOrganizerSession(req);
    if (!session) {
      return res.status(401).json({ error: 'Organizer sign-in required.' });
    }
    const settings = await getOrInitSettings();
    return res.json(toOrganizerSettingsDto(settings));
  } catch (err) {
    console.error('GET /api/trip/settings error:', err);
    return res.status(500).json({ error: 'Could not load organizer settings.' });
  }
});

app.put('/api/trip/settings', async (req, res) => {
  try {
    const session = await verifyOrganizerSession(req);
    if (!session) {
      return res.status(401).json({ error: 'Organizer sign-in required.' });
    }
    const settings = await getOrInitSettings();

    const title = cleanString(req.body?.title, 120) || 'Asia Family Vacation Planner';
    const subtitle = cleanString(req.body?.subtitle, 400);
    const targetWindowLabel = cleanString(req.body?.targetWindowLabel, 80) || 'Summer 2027';
    const rsvpDeadline = cleanString(req.body?.rsvpDeadline, 40);
    const inviteCode = normalizeCode(req.body?.inviteCode);
    const expectedFamilies = cleanStringList(req.body?.expectedFamilies, 40, 80);

    const { legs, error: legsError } = cleanItineraryLegs(req.body?.itineraryLegs);
    if (legsError) {
      return res.status(400).json({ error: legsError });
    }

    if (inviteCode.length < 4 || inviteCode.length > 32 || !/^[A-Z0-9_-]+$/.test(inviteCode)) {
      return res.status(400).json({
        error: 'Invite code must be 4–32 characters using letters, numbers, hyphens, or underscores.',
      });
    }

    const updated = {
      ...settings,
      title,
      subtitle,
      targetWindowLabel,
      rsvpDeadline,
      expectedFamilies,
      itineraryLegs: legs,
      inviteCode,
      updatedAt: new Date().toISOString(),
    };

    await TRIP_DOC_REF.set(updated);
    return res.json(toOrganizerSettingsDto(updated));
  } catch (err) {
    console.error('PUT /api/trip/settings error:', err);
    return res.status(500).json({ error: 'Could not save trip settings.' });
  }
});

app.get('/api/responses', async (req, res) => {
  try {
    const settings = await getOrInitSettings();
    const inviteOk = verifyInviteCodeHeader(req, settings);
    const session = inviteOk ? null : await verifyOrganizerSession(req);
    if (!inviteOk && !session) {
      return res.status(401).json({ error: 'Valid invite code required.' });
    }

    const snap = await RESPONSES_COL.get();
    const responses = snap.docs
      .map(toPublicResponse)
      .sort((a, b) => a.familyName.localeCompare(b.familyName));

    return res.json({ responses });
  } catch (err) {
    console.error('GET /api/responses error:', err);
    return res.status(500).json({ error: 'Could not load family responses.' });
  }
});

app.post('/api/responses', async (req, res) => {
  try {
    const settings = await getOrInitSettings();
    const inviteOk = verifyInviteCodeHeader(req, settings);
    const session = inviteOk ? null : await verifyOrganizerSession(req);
    if (!inviteOk && !session) {
      return res.status(401).json({ error: 'Valid invite code required.' });
    }

    const { data, error } = validateAndSanitizeResponse(req.body);
    if (error || !data) {
      return res.status(400).json({ error: error || 'Invalid data.' });
    }

    const now = new Date().toISOString();
    const editToken = crypto.randomBytes(24).toString('hex');
    const docRef = await RESPONSES_COL.add({
      ...data,
      editToken,
      createdAt: now,
      updatedAt: now,
    });

    const createdSnap = await docRef.get();
    return res.status(201).json({
      response: toPublicResponse(createdSnap),
      editToken,
    });
  } catch (err) {
    console.error('POST /api/responses error:', err);
    return res.status(500).json({ error: 'Could not save your response.' });
  }
});

app.put('/api/responses/:id', async (req, res) => {
  try {
    const settings = await getOrInitSettings();
    const inviteOk = verifyInviteCodeHeader(req, settings);
    const session = await verifyOrganizerSession(req);
    const isOrganizer = Boolean(session);

    if (!inviteOk && !isOrganizer) {
      return res.status(401).json({ error: 'Valid invite code required.' });
    }

    const docRef = RESPONSES_COL.doc(req.params.id);
    const existing = await docRef.get();
    if (!existing.exists) {
      return res.status(404).json({ error: 'Response not found.' });
    }

    const storedToken = existing.data()?.editToken || '';
    const suppliedToken = req.get('x-edit-token') || '';
    if (!isOrganizer && !safeEqual(suppliedToken, storedToken)) {
      return res.status(403).json({
        error: 'You need this family’s personal edit link (or organizer login) to edit this response.',
      });
    }

    const { data, error } = validateAndSanitizeResponse(req.body);
    if (error || !data) {
      return res.status(400).json({ error: error || 'Invalid data.' });
    }

    await docRef.update({
      ...data,
      updatedAt: new Date().toISOString(),
    });

    const updatedSnap = await docRef.get();
    return res.json({ response: toPublicResponse(updatedSnap) });
  } catch (err) {
    console.error('PUT /api/responses/:id error:', err);
    return res.status(500).json({ error: 'Could not update this response.' });
  }
});

app.delete('/api/responses/:id', async (req, res) => {
  try {
    const settings = await getOrInitSettings();
    const inviteOk = verifyInviteCodeHeader(req, settings);
    const session = await verifyOrganizerSession(req);
    const isOrganizer = Boolean(session);

    if (!inviteOk && !isOrganizer) {
      return res.status(401).json({ error: 'Valid invite code required.' });
    }

    const docRef = RESPONSES_COL.doc(req.params.id);
    const existing = await docRef.get();
    if (!existing.exists) {
      return res.status(404).json({ error: 'Response not found.' });
    }

    const storedToken = existing.data()?.editToken || '';
    const suppliedToken = req.get('x-edit-token') || '';
    if (!isOrganizer && !safeEqual(suppliedToken, storedToken)) {
      return res.status(403).json({
        error: 'You need this family’s personal edit link (or organizer login) to delete this response.',
      });
    }

    await docRef.delete();
    return res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    console.error('DELETE /api/responses/:id error:', err);
    return res.status(500).json({ error: 'Could not delete this response.' });
  }
});

// Shared Q&A / Group Notes endpoints
app.get('/api/comments', async (req, res) => {
  try {
    const settings = await getOrInitSettings();
    const inviteOk = verifyInviteCodeHeader(req, settings);
    const session = inviteOk ? null : await verifyOrganizerSession(req);
    if (!inviteOk && !session) {
      return res.status(401).json({ error: 'Valid invite code required.' });
    }

    const snap = await COMMENTS_COL.get();
    const comments = snap.docs
      .map(toPublicComment)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return res.json({ comments });
  } catch (err) {
    console.error('GET /api/comments error:', err);
    return res.status(500).json({ error: 'Could not load group notes.' });
  }
});

app.post('/api/comments', async (req, res) => {
  try {
    const settings = await getOrInitSettings();
    const inviteOk = verifyInviteCodeHeader(req, settings);
    const session = inviteOk ? null : await verifyOrganizerSession(req);
    if (!inviteOk && !session) {
      return res.status(401).json({ error: 'Valid invite code required.' });
    }

    const authorName = cleanString(req.body?.authorName, 80);
    const message = cleanString(req.body?.message, 1000);
    if (!authorName) return res.status(400).json({ error: 'Please enter your name.' });
    if (!message) return res.status(400).json({ error: 'Please enter a message.' });

    const editToken = crypto.randomBytes(24).toString('hex');
    const now = new Date().toISOString();
    const docRef = await COMMENTS_COL.add({
      authorName,
      message,
      editToken,
      createdAt: now,
    });

    const createdSnap = await docRef.get();
    return res.status(201).json({
      comment: toPublicComment(createdSnap),
      editToken,
    });
  } catch (err) {
    console.error('POST /api/comments error:', err);
    return res.status(500).json({ error: 'Could not post your message.' });
  }
});

app.delete('/api/comments/:id', async (req, res) => {
  try {
    const settings = await getOrInitSettings();
    const inviteOk = verifyInviteCodeHeader(req, settings);
    const session = await verifyOrganizerSession(req);
    const isOrganizer = Boolean(session);

    if (!inviteOk && !isOrganizer) {
      return res.status(401).json({ error: 'Valid invite code required.' });
    }

    const docRef = COMMENTS_COL.doc(req.params.id);
    const existing = await docRef.get();
    if (!existing.exists) {
      return res.status(404).json({ error: 'Comment not found.' });
    }

    const storedToken = existing.data()?.editToken || '';
    const suppliedToken = req.get('x-edit-token') || '';
    if (!isOrganizer && !safeEqual(suppliedToken, storedToken)) {
      return res.status(403).json({
        error: 'Only the author (on the same device) or the organizer can delete this note.',
      });
    }

    await docRef.delete();
    return res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    console.error('DELETE /api/comments/:id error:', err);
    return res.status(500).json({ error: 'Could not delete this note.' });
  }
});

const distDir = path.join(__dirname, 'dist');
app.use(express.static(distDir));
app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(port, host, () => {
  console.log(`Server listening at http://localhost:${port}`);
});
