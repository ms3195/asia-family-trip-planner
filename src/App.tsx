import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { Calendar, CheckCircle2, AlertCircle, ExternalLink, Link2, Check } from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  isEmbeddedFrame,
  normalizeLocalhostUrl,
  OperationType,
  signInWithGooglePopup,
  signOutUser,
} from './firebase';
import { DEFAULT_TRIP_SETTINGS, TRIP_SETTINGS_DOC_ID } from './constants';
import type { FamilyResponse, FamilyResponseInput, TripSettings } from './types';
import { Header, type ActiveTab } from './components/Header';
import { FamilyForm } from './components/FamilyForm';
import { Dashboard } from './components/Dashboard';
import { DestinationsGuide } from './components/DestinationsGuide';
import { TripSettingsModal } from './components/TripSettingsModal';
import { formatShortDate } from './utils/schedule';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('form');

  const [sharedResponses, setSharedResponses] = useState<FamilyResponse[]>([]);
  const [ownResponses, setOwnResponses] = useState<FamilyResponse[]>([]);
  const [loadingResponses, setLoadingResponses] = useState(false);

  const [tripSettings, setTripSettings] = useState<TripSettings | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [editingResponse, setEditingResponse] = useState<FamilyResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [authPopupHint, setAuthPopupHint] = useState(false);
  const [copiedHero, setCopiedHero] = useState(false);

  useEffect(() => {
    normalizeLocalhostUrl();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  // Auth listener + gated Firestore subscriptions
  useEffect(() => {
    let unsubShared: Unsubscribe | null = null;
    let unsubOwn: Unsubscribe | null = null;
    let unsubSettings: Unsubscribe | null = null;

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      unsubShared?.();
      unsubOwn?.();
      unsubSettings?.();
      unsubShared = null;
      unsubOwn = null;
      unsubSettings = null;

      setUser(currentUser);
      setAuthReady(true);

      if (!currentUser) {
        setSharedResponses([]);
        setOwnResponses([]);
        setTripSettings(null);
        setLoadingResponses(false);
        return;
      }

      setLoadingResponses(true);

      // Shared family responses
      const qShared = query(collection(db, 'familyResponses'), where('isShared', '==', true));
      unsubShared = onSnapshot(
        qShared,
        (snap) => {
          const items: FamilyResponse[] = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<FamilyResponse, 'id'>),
          }));
          setSharedResponses(items);
          setLoadingResponses(false);
        },
        (err) => {
          setLoadingResponses(false);
          try {
            handleFirestoreError(err, OperationType.LIST, 'familyResponses');
          } catch {
            setToast({ type: 'error', text: 'Could not load shared family responses.' });
          }
        }
      );

      // Current user's own responses (includes private ones)
      const qOwn = query(
        collection(db, 'familyResponses'),
        where('ownerId', '==', currentUser.uid)
      );
      unsubOwn = onSnapshot(
        qOwn,
        (snap) => {
          const items: FamilyResponse[] = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<FamilyResponse, 'id'>),
          }));
          setOwnResponses(items);
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.LIST, 'familyResponses');
          } catch {
            // surfaced via toast in shared listener if needed
          }
        }
      );

      // Trip overview settings
      const settingsRef = doc(db, 'tripSettings', TRIP_SETTINGS_DOC_ID);
      unsubSettings = onSnapshot(
        settingsRef,
        (snap) => {
          if (snap.exists()) {
            setTripSettings(snap.data() as TripSettings);
          } else {
            setTripSettings(null);
          }
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.GET, `tripSettings/${TRIP_SETTINGS_DOC_ID}`);
          } catch {
            // keep defaults if settings can't be read
          }
        }
      );
    });

    return () => {
      unsubAuth();
      unsubShared?.();
      unsubOwn?.();
      unsubSettings?.();
    };
  }, []);

  // Merge shared + own responses by document id
  const allResponses = useMemo(() => {
    const map = new Map<string, FamilyResponse>();
    for (const r of sharedResponses) map.set(r.id, r);
    for (const r of ownResponses) map.set(r.id, r);
    return [...map.values()].sort((a, b) => a.familyName.localeCompare(b.familyName));
  }, [sharedResponses, ownResponses]);

  const effectiveSettings = tripSettings ?? {
    ...DEFAULT_TRIP_SETTINGS,
    ownerId: user?.uid ?? '',
    updatedAt: '',
  };

  const canEditSettings = Boolean(user && (!tripSettings || tripSettings.ownerId === user.uid));

  const ensureSignedIn = async (): Promise<User | null> => {
    if (auth.currentUser) return auth.currentUser;
    if (isEmbeddedFrame()) {
      setAuthPopupHint(true);
    }
    try {
      const signedIn = await signInWithGooglePopup();
      setAuthPopupHint(false);
      return signedIn;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        setAuthPopupHint(true);
      }
      setToast({
        type: 'error',
        text: 'Sign-in was interrupted. Please try again or open in a new browser tab.',
      });
      return null;
    }
  };

  const handleSubmitForm = async (data: FamilyResponseInput, editingId: string | null) => {
    setSubmitting(true);
    try {
      const activeUser = await ensureSignedIn();
      if (!activeUser) return;

      const now = new Date().toISOString();
      if (editingId) {
        const ref = doc(db, 'familyResponses', editingId);
        try {
          await updateDoc(ref, {
            ...data,
            updatedAt: now,
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `familyResponses/${editingId}`);
        }
        setToast({ type: 'success', text: `Updated ${data.familyName}'s requirements!` });
      } else {
        const payload = {
          ...data,
          ownerId: activeUser.uid,
          createdAt: now,
          updatedAt: now,
        };
        try {
          await addDoc(collection(db, 'familyResponses'), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'familyResponses');
        }
        setToast({
          type: 'success',
          text: `Saved ${data.familyName}'s requirements! You can view everyone on the Responses tab.`,
        });
      }

      setEditingResponse(null);
      setActiveTab('dashboard');
    } catch {
      setToast({
        type: 'error',
        text: 'Could not save your response. Please check your entries and try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteResponse = async (response: FamilyResponse) => {
    const confirmed = window.confirm(
      `Remove ${response.familyName}'s submission? This cannot be undone.`
    );
    if (!confirmed) return;
    try {
      await deleteDoc(doc(db, 'familyResponses', response.id));
      if (editingResponse?.id === response.id) setEditingResponse(null);
      setToast({ type: 'success', text: `Removed ${response.familyName}.` });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `familyResponses/${response.id}`);
      } catch {
        setToast({ type: 'error', text: 'Could not delete this response.' });
      }
    }
  };

  const handleSaveTripSettings = async (
    next: Omit<TripSettings, 'ownerId' | 'updatedAt'>
  ) => {
    const activeUser = await ensureSignedIn();
    if (!activeUser) return;
    const ref = doc(db, 'tripSettings', TRIP_SETTINGS_DOC_ID);
    const payload: TripSettings = {
      ...next,
      ownerId: tripSettings?.ownerId || activeUser.uid,
      updatedAt: new Date().toISOString(),
    };
    try {
      await setDoc(ref, payload);
      setToast({ type: 'success', text: 'Trip details updated.' });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `tripSettings/${TRIP_SETTINGS_DOC_ID}`);
      } catch {
        setToast({ type: 'error', text: 'Only the trip organizer can edit these settings.' });
      }
    }
  };

  const handleCopyHeroLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + window.location.pathname);
      setCopiedHero(true);
      setTimeout(() => setCopiedHero(false), 2200);
    } catch {
      window.prompt('Copy this link to share with family:', window.location.href);
    }
  };

  const standaloneHref = typeof window !== 'undefined' ? window.location.href : '#';

  return (
    <div className="min-h-screen bg-cream text-ink flex flex-col">
      <Header
        title={effectiveSettings.title}
        targetWindowLabel={effectiveSettings.targetWindowLabel}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        user={user}
        onSignIn={ensureSignedIn}
        onSignOut={async () => {
          await signOutUser();
          setEditingResponse(null);
        }}
        onOpenSettings={() => setSettingsOpen(true)}
        responseCount={allResponses.length}
        canEditSettings={canEditSettings}
      />

      {authPopupHint && (
        <div className="border-b border-amber/30 bg-amber-light px-4 py-2.5 text-center text-xs text-ink no-print">
          Sign-in popups may be blocked in embedded previews.{' '}
          <a
            href={standaloneHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-terracotta underline"
          >
            Open in Browser to Sign In
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 no-print">
          <div
            role="status"
            className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium shadow-lg border ${
              toast.type === 'success'
                ? 'bg-white border-jade/30 text-jade'
                : 'bg-white border-red-200 text-red-700'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'form' && (
          <div className="space-y-6">
            {/* Editorial Welcome Hero */}
            <section className="rounded-3xl border border-sand bg-gradient-to-br from-white via-cream to-[#F4EBE0] p-6 sm:p-9">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="max-w-2xl">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-terracotta/10 px-3 py-1 text-xs font-semibold text-terracotta">
                    <Calendar className="h-3.5 w-3.5" />
                    {effectiveSettings.targetWindowLabel}
                    {effectiveSettings.rsvpDeadline
                      ? ` · Please reply by ${formatShortDate(effectiveSettings.rsvpDeadline)}`
                      : ''}
                  </span>
                  <h2 className="mt-3 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
                    {effectiveSettings.title}
                  </h2>
                  <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-slate">
                    {effectiveSettings.subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0 no-print">
                  <button type="button" onClick={handleCopyHeroLink} className="btn-secondary">
                    {copiedHero ? (
                      <Check className="h-4 w-4 text-jade" />
                    ) : (
                      <Link2 className="h-4 w-4" />
                    )}
                    {copiedHero ? 'Link Copied!' : 'Copy Invite Link'}
                  </button>
                </div>
              </div>
            </section>

            <FamilyForm
              existingResponse={editingResponse}
              onSubmit={handleSubmitForm}
              submitting={submitting}
              onResetNew={() => setEditingResponse(null)}
              isSignedIn={Boolean(user)}
            />
          </div>
        )}

        {activeTab === 'dashboard' && (
          <Dashboard
            responses={allResponses}
            currentUserId={authReady ? user?.uid ?? null : null}
            onSignIn={ensureSignedIn}
            onEdit={(resp) => {
              setEditingResponse(resp);
              setActiveTab('form');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onDelete={handleDeleteResponse}
            onJumpToForm={() => setActiveTab('form')}
            loading={loadingResponses}
          />
        )}

        {activeTab === 'guides' && <DestinationsGuide />}
      </main>

      <footer className="border-t border-sand/70 py-5 text-center text-xs text-slate no-print">
        Extended Family Trip Planner · Share the link above to gather everyone's schedule and needs.
      </footer>

      <TripSettingsModal
        open={settingsOpen}
        settings={{
          title: effectiveSettings.title,
          subtitle: effectiveSettings.subtitle,
          targetWindowLabel: effectiveSettings.targetWindowLabel,
          rsvpDeadline: effectiveSettings.rsvpDeadline,
        }}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveTripSettings}
      />
    </div>
  );
}
