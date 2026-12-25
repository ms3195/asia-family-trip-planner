import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, AlertCircle, Link2, Check, Copy } from 'lucide-react';
import {
  buildPersonalEditLink,
  clearInviteCode,
  clearOrganizerToken,
  createComment,
  createResponse,
  deleteComment,
  deleteResponse,
  fetchComments,
  fetchOrganizerSettings,
  fetchPublicTrip,
  fetchResponses,
  getCommentTokens,
  getEditTokens,
  getOrganizerToken,
  getSavedInviteCode,
  loginOrganizer,
  logoutOrganizer,
  removeCommentToken,
  removeEditToken,
  saveCommentToken,
  saveEditToken,
  saveInviteCode,
  saveOrganizerSettings,
  saveOrganizerToken,
  setupOrganizer,
  updateResponse,
  verifyInviteCode,
} from './api';
import { DEFAULT_TRIP_SETTINGS } from './constants';
import type {
  FamilyResponse,
  FamilyResponseInput,
  ItineraryLeg,
  OrganizerTripSettings,
  PublicTripSettings,
  TripComment,
} from './types';
import { Header, type ActiveTab } from './components/Header';
import { InviteGate } from './components/InviteGate';
import { OrganizerAuthModal } from './components/OrganizerAuthModal';
import { FamilyForm } from './components/FamilyForm';
import { Dashboard } from './components/Dashboard';
import { GroupNotes } from './components/GroupNotes';
import { TripSettingsModal } from './components/TripSettingsModal';
import { formatShortDate } from './utils/schedule';

export default function App() {
  const [trip, setTrip] = useState<PublicTripSettings>(DEFAULT_TRIP_SETTINGS);
  const [organizerSettings, setOrganizerSettings] = useState<OrganizerTripSettings | null>(null);
  const [bootLoading, setBootLoading] = useState(true);

  const [inviteCode, setInviteCode] = useState<string>('');
  const [verifyingInvite, setVerifyingInvite] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  const [sessionToken, setSessionToken] = useState<string>(() => getOrganizerToken());
  const [organizerAuthOpen, setOrganizerAuthOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>('form');
  const [responses, setResponses] = useState<FamilyResponse[]>([]);
  const [loadingResponses, setLoadingResponses] = useState(false);
  const [editTokens, setEditTokens] = useState<Record<string, string>>(() => getEditTokens());

  const [comments, setComments] = useState<TripComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentTokens, setCommentTokens] = useState<Record<string, string>>(() =>
    getCommentTokens()
  );

  const [editingResponse, setEditingResponse] = useState<FamilyResponse | null>(null);
  const [lastCreatedEditLink, setLastCreatedEditLink] = useState<{
    familyName: string;
    url: string;
  } | null>(null);
  const [copiedCreatedLink, setCopiedCreatedLink] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedHero, setCopiedHero] = useState(false);

  const isOrganizer = Boolean(sessionToken && organizerSettings);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const loadData = useCallback(
    async (opts: { inviteCode?: string; sessionToken?: string }) => {
      setLoadingResponses(true);
      setLoadingComments(true);
      try {
        const [respList, commentList] = await Promise.all([
          fetchResponses(opts),
          fetchComments(opts),
        ]);
        setResponses(respList);
        setComments(commentList);
        return respList;
      } catch (err) {
        setToast({
          type: 'error',
          text: err instanceof Error ? err.message : 'Could not load trip data.',
        });
        return [];
      } finally {
        setLoadingResponses(false);
        setLoadingComments(false);
      }
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    async function boot() {
      try {
        const publicInfo = await fetchPublicTrip();
        if (cancelled) return;
        setTrip(publicInfo);

        const params = new URLSearchParams(window.location.search);
        const urlCode = (params.get('code') || '').trim().toUpperCase();
        const urlEditId = (params.get('edit') || '').trim();
        const urlEditToken = (params.get('token') || '').trim();

        if (urlEditId && urlEditToken) {
          saveEditToken(urlEditId, urlEditToken);
          setEditTokens(getEditTokens());
        }

        const applyEditFromUrl = (list: FamilyResponse[]) => {
          if (!urlEditId) return;
          const match = list.find((r) => r.id === urlEditId);
          if (match) {
            setEditingResponse(match);
            setActiveTab('form');
          }
        };

        let activeOrgToken = getOrganizerToken();
        if (activeOrgToken) {
          try {
            const orgSettings = await fetchOrganizerSettings(activeOrgToken);
            if (!cancelled) {
              setOrganizerSettings(orgSettings);
              setInviteCode(orgSettings.inviteCode);
              saveInviteCode(orgSettings.inviteCode);
              const list = await loadData({ sessionToken: activeOrgToken });
              applyEditFromUrl(list);
              setBootLoading(false);
              return;
            }
          } catch {
            clearOrganizerToken();
            setSessionToken('');
            activeOrgToken = '';
          }
        }

        const candidateCode = urlCode || getSavedInviteCode();
        if (candidateCode) {
          try {
            const verified = await verifyInviteCode(candidateCode);
            if (!cancelled && verified.valid) {
              setInviteCode(verified.inviteCode);
              saveInviteCode(verified.inviteCode);
              const list = await loadData({ inviteCode: verified.inviteCode });
              applyEditFromUrl(list);
            }
          } catch {
            if (!cancelled && urlCode) {
              setInviteError('That invite link appears to be outdated or invalid.');
            }
            clearInviteCode();
          }
        }
      } catch {
        // fallback gracefully
      } finally {
        if (!cancelled) setBootLoading(false);
      }
    }
    boot();
    return () => {
      cancelled = true;
    };
  }, [loadData]);

  const handleVerifyInvite = async (code: string) => {
    setVerifyingInvite(true);
    setInviteError(null);
    try {
      const res = await verifyInviteCode(code);
      if (res.valid) {
        setInviteCode(res.inviteCode);
        saveInviteCode(res.inviteCode);
        await loadData({ inviteCode: res.inviteCode });
      }
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : 'Invalid invite code.');
    } finally {
      setVerifyingInvite(false);
    }
  };

  const handleOrganizerAuthSubmit = async (username: string, password: string) => {
    const res = trip.organizerConfigured
      ? await loginOrganizer(username, password)
      : await setupOrganizer(username, password);
    saveOrganizerToken(res.sessionToken);
    setSessionToken(res.sessionToken);
    setOrganizerSettings(res.settings);
    setInviteCode(res.settings.inviteCode);
    saveInviteCode(res.settings.inviteCode);
    setTrip({
      title: res.settings.title,
      subtitle: res.settings.subtitle,
      targetWindowLabel: res.settings.targetWindowLabel,
      rsvpDeadline: res.settings.rsvpDeadline,
      expectedFamilies: res.settings.expectedFamilies,
      itineraryLegs: res.settings.itineraryLegs,
      hasInviteCode: true,
      organizerConfigured: true,
    });
    await loadData({ sessionToken: res.sessionToken });
    setToast({
      type: 'success',
      text: trip.organizerConfigured
        ? 'Signed in as organizer.'
        : `Organizer account created! Share invite code ${res.settings.inviteCode} with family.`,
    });
  };

  const handleOrganizerLogout = async () => {
    await logoutOrganizer(sessionToken);
    clearOrganizerToken();
    setSessionToken('');
    setOrganizerSettings(null);
    setToast({ type: 'success', text: 'Signed out of organizer mode.' });
  };

  const handleLeaveInvite = () => {
    clearInviteCode();
    setInviteCode('');
    setResponses([]);
    setComments([]);
    setEditingResponse(null);
    setLastCreatedEditLink(null);
    setActiveTab('form');
  };

  const handleSubmitForm = async (data: FamilyResponseInput, editingId: string | null) => {
    setSubmitting(true);
    try {
      const authOpts = {
        inviteCode,
        sessionToken: isOrganizer ? sessionToken : undefined,
      };
      if (editingId) {
        const updated = await updateResponse(editingId, data, {
          ...authOpts,
          editToken: editTokens[editingId],
        });
        setResponses((prev) =>
          prev
            .map((r) => (r.id === updated.id ? updated : r))
            .sort((a, b) => a.familyName.localeCompare(b.familyName))
        );
        setToast({ type: 'success', text: `Updated ${updated.familyName}'s requirements!` });
      } else {
        const created = await createResponse(data, authOpts);
        saveEditToken(created.response.id, created.editToken);
        setEditTokens(getEditTokens());
        setResponses((prev) =>
          [...prev, created.response].sort((a, b) => a.familyName.localeCompare(b.familyName))
        );
        setLastCreatedEditLink({
          familyName: created.response.familyName,
          url: buildPersonalEditLink(inviteCode, created.response.id, created.editToken),
        });
        setToast({
          type: 'success',
          text: `Saved ${created.response.familyName}'s requirements!`,
        });
      }

      setEditingResponse(null);
      setActiveTab('dashboard');
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not save your response.',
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
      await deleteResponse(response.id, {
        inviteCode,
        editToken: editTokens[response.id],
        sessionToken: isOrganizer ? sessionToken : undefined,
      });
      removeEditToken(response.id);
      setEditTokens(getEditTokens());
      setResponses((prev) => prev.filter((r) => r.id !== response.id));
      if (editingResponse?.id === response.id) setEditingResponse(null);
      setToast({ type: 'success', text: `Removed ${response.familyName}.` });
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not delete this response.',
      });
    }
  };

  const handlePostComment = async (authorName: string, message: string) => {
    const res = await createComment(authorName, message, {
      inviteCode,
      sessionToken: isOrganizer ? sessionToken : undefined,
    });
    saveCommentToken(res.comment.id, res.editToken);
    setCommentTokens(getCommentTokens());
    setComments((prev) => [res.comment, ...prev]);
    setToast({ type: 'success', text: 'Posted note to the group board.' });
  };

  const handleDeleteComment = async (comment: TripComment) => {
    try {
      await deleteComment(comment.id, {
        inviteCode,
        editToken: commentTokens[comment.id],
        sessionToken: isOrganizer ? sessionToken : undefined,
      });
      removeCommentToken(comment.id);
      setCommentTokens(getCommentTokens());
      setComments((prev) => prev.filter((c) => c.id !== comment.id));
      setToast({ type: 'success', text: 'Note deleted.' });
    } catch (err) {
      setToast({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not delete note.',
      });
    }
  };

  const handleSaveSettings = async (next: {
    title: string;
    subtitle: string;
    targetWindowLabel: string;
    rsvpDeadline: string;
    inviteCode: string;
    expectedFamilies: string[];
    itineraryLegs: ItineraryLeg[];
  }) => {
    const updated = await saveOrganizerSettings(sessionToken, next);
    setOrganizerSettings(updated);
    setInviteCode(updated.inviteCode);
    saveInviteCode(updated.inviteCode);
    setTrip({
      title: updated.title,
      subtitle: updated.subtitle,
      targetWindowLabel: updated.targetWindowLabel,
      rsvpDeadline: updated.rsvpDeadline,
      expectedFamilies: updated.expectedFamilies,
      itineraryLegs: updated.itineraryLegs,
      hasInviteCode: true,
      organizerConfigured: true,
    });
    setToast({ type: 'success', text: 'Trip settings saved.' });
  };

  const handleCopyHeroLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}?code=${encodeURIComponent(
      inviteCode
    )}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedHero(true);
      setTimeout(() => setCopiedHero(false), 2200);
    } catch {
      window.prompt('Copy this unique invite link for family members:', url);
    }
  };

  const handleCopyCreatedEditLink = async () => {
    if (!lastCreatedEditLink) return;
    try {
      await navigator.clipboard.writeText(lastCreatedEditLink.url);
      setCopiedCreatedLink(true);
      setTimeout(() => setCopiedCreatedLink(false), 2200);
    } catch {
      window.prompt('Copy your personal edit link:', lastCreatedEditLink.url);
    }
  };

  if (bootLoading) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center text-sm text-slate">
        Loading trip planner…
      </div>
    );
  }

  if (!inviteCode && !isOrganizer) {
    return (
      <>
        <InviteGate
          title={trip.title}
          subtitle={trip.subtitle}
          targetWindowLabel={trip.targetWindowLabel}
          organizerConfigured={trip.organizerConfigured}
          onVerify={handleVerifyInvite}
          onOpenOrganizerAuth={() => setOrganizerAuthOpen(true)}
          verifying={verifyingInvite}
          error={inviteError}
        />
        <OrganizerAuthModal
          open={organizerAuthOpen}
          isSetupMode={!trip.organizerConfigured}
          onClose={() => setOrganizerAuthOpen(false)}
          onSubmit={handleOrganizerAuthSubmit}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-cream text-ink flex flex-col">
      <Header
        title={trip.title}
        targetWindowLabel={trip.targetWindowLabel}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        inviteCode={inviteCode}
        isOrganizer={isOrganizer}
        organizerConfigured={trip.organizerConfigured}
        onOpenOrganizerAuth={() => setOrganizerAuthOpen(true)}
        onOrganizerLogout={handleOrganizerLogout}
        onLeaveInvite={handleLeaveInvite}
        onOpenSettings={() => setSettingsOpen(true)}
        responseCount={responses.length}
        commentCount={comments.length}
      />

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
        {lastCreatedEditLink && activeTab === 'dashboard' && (
          <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-jade/30 bg-jade-light p-4 sm:flex-row sm:items-center sm:justify-between no-print">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-jade">
                Saved {lastCreatedEditLink.familyName}! Save your personal edit link
              </div>
              <p className="mt-0.5 text-xs text-ink/80">
                Use this link to update your dates from any phone or laptop later.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyCreatedEditLink}
                className="btn-secondary py-1.5 px-3 text-xs"
              >
                {copiedCreatedLink ? (
                  <Check className="h-3.5 w-3.5 text-jade" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedCreatedLink ? 'Copied!' : 'Copy Edit Link'}
              </button>
              <button
                type="button"
                onClick={() => setLastCreatedEditLink(null)}
                className="text-xs font-medium text-slate hover:text-ink"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {activeTab === 'form' && (
          <div className="space-y-6">
            <section className="rounded-3xl border border-sand bg-gradient-to-br from-white via-cream to-[#F4EBE0] p-6 sm:p-9">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="max-w-2xl">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-terracotta/10 px-3 py-1 text-xs font-semibold text-terracotta">
                    <Calendar className="h-3.5 w-3.5" />
                    {trip.targetWindowLabel}
                    {trip.rsvpDeadline
                      ? ` · Please reply by ${formatShortDate(trip.rsvpDeadline)}`
                      : ''}
                  </span>
                  <h2 className="mt-3 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
                    {trip.title}
                  </h2>
                  <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-slate">
                    {trip.subtitle}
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
            />
          </div>
        )}

        {activeTab === 'dashboard' && (
          <Dashboard
            responses={responses}
            expectedFamilies={trip.expectedFamilies}
            itineraryLegs={trip.itineraryLegs}
            inviteCode={inviteCode}
            editTokens={editTokens}
            isOrganizer={isOrganizer}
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

        {activeTab === 'notes' && (
          <GroupNotes
            comments={comments}
            commentTokens={commentTokens}
            isOrganizer={isOrganizer}
            loading={loadingComments}
            onPost={handlePostComment}
            onDelete={handleDeleteComment}
          />
        )}
      </main>

      <footer className="border-t border-sand/70 py-5 text-center text-xs text-slate no-print">
        Extended Family Trip Planner · Share your unique invite link to gather everyone's dates
        and needs.
      </footer>

      <OrganizerAuthModal
        open={organizerAuthOpen}
        isSetupMode={!trip.organizerConfigured}
        onClose={() => setOrganizerAuthOpen(false)}
        onSubmit={handleOrganizerAuthSubmit}
      />

      <TripSettingsModal
        open={settingsOpen}
        settings={organizerSettings}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
      />
    </div>
  );
}
