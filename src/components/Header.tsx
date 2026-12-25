import {
  Compass,
  Link2,
  Check,
  LogOut,
  Settings2,
  LayoutDashboard,
  ClipboardList,
  MessageSquare,
  Shield,
  KeyRound,
} from 'lucide-react';
import { useState } from 'react';

export type ActiveTab = 'form' | 'dashboard' | 'notes';

interface HeaderProps {
  title: string;
  targetWindowLabel: string;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  inviteCode: string;
  isOrganizer: boolean;
  organizerConfigured: boolean;
  onOpenOrganizerAuth: () => void;
  onOrganizerLogout: () => void;
  onLeaveInvite: () => void;
  onOpenSettings: () => void;
  responseCount: number;
  commentCount: number;
}

export function Header({
  title,
  targetWindowLabel,
  activeTab,
  onTabChange,
  inviteCode,
  isOrganizer,
  organizerConfigured,
  onOpenOrganizerAuth,
  onOrganizerLogout,
  onLeaveInvite,
  onOpenSettings,
  responseCount,
  commentCount,
}: HeaderProps) {
  const [copied, setCopied] = useState(false);

  const shareUrl = `${window.location.origin}${window.location.pathname}${
    inviteCode ? `?code=${encodeURIComponent(inviteCode)}` : ''
  }`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt('Copy this unique invite link for family members:', shareUrl);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-sand bg-cream/90 backdrop-blur-md no-print">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-terracotta text-white shadow-sm">
              <Compass className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-semibold leading-tight text-ink truncate">
                {title}
              </h1>
              <p className="text-[11px] font-medium text-slate truncate">
                {targetWindowLabel}
                {inviteCode ? ` · Code: ${inviteCode}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {inviteCode && (
              <button
                type="button"
                onClick={handleCopyLink}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-sand bg-white px-3 py-1.5 text-xs font-medium text-ink transition hover:border-terracotta/50 hover:text-terracotta"
                title="Copy unique invite link with code embedded"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-jade" /> : <Link2 className="h-3.5 w-3.5" />}
                {copied ? 'Link copied!' : 'Copy Invite Link'}
              </button>
            )}

            {isOrganizer ? (
              <>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sand bg-white px-2.5 py-1.5 text-xs font-medium text-ink transition hover:border-ink/30"
                  title="Edit trip details, expected families, draft itinerary, and invite code"
                >
                  <Settings2 className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Trip Settings</span>
                </button>
                <button
                  type="button"
                  onClick={onOrganizerLogout}
                  className="inline-flex items-center gap-1 rounded-xl border border-sand bg-white px-2.5 py-1.5 text-xs font-medium text-slate transition hover:text-ink"
                  title="Sign out of organizer mode"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Lock</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onOpenOrganizerAuth}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sand bg-white px-2.5 py-1.5 text-xs font-medium text-slate transition hover:text-ink"
                  title="Organizer settings login"
                >
                  <Shield className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">
                    {organizerConfigured ? 'Organizer' : 'Set up Organizer'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onLeaveInvite}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-sand bg-white text-slate transition hover:text-ink"
                  title="Change invite code"
                  aria-label="Change invite code"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        <nav className="flex items-center gap-1 -mb-px overflow-x-auto" aria-label="Primary navigation">
          {[
            { id: 'form' as const, label: 'Family Form', icon: ClipboardList },
            {
              id: 'dashboard' as const,
              label: `Responses${responseCount > 0 ? ` (${responseCount})` : ''}`,
              icon: LayoutDashboard,
            },
            {
              id: 'notes' as const,
              label: `Group Notes${commentCount > 0 ? ` (${commentCount})` : ''}`,
              icon: MessageSquare,
            },
          ].map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-xs sm:text-sm font-medium transition ${
                  active
                    ? 'border-terracotta text-terracotta'
                    : 'border-transparent text-slate hover:border-sand hover:text-ink'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
