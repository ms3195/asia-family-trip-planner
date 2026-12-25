import type { User } from 'firebase/auth';
import { Compass, Link2, Check, LogOut, LogIn, Settings2, LayoutDashboard, ClipboardList, MapPin } from 'lucide-react';
import { useState } from 'react';

export type ActiveTab = 'form' | 'dashboard' | 'guides';

interface HeaderProps {
  title: string;
  targetWindowLabel: string;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  user: User | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenSettings: () => void;
  responseCount: number;
  canEditSettings: boolean;
}

export function Header({
  title,
  targetWindowLabel,
  activeTab,
  onTabChange,
  user,
  onSignIn,
  onSignOut,
  onOpenSettings,
  responseCount,
  canEditSettings,
}: HeaderProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + window.location.pathname);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt('Copy this link to share with family:', window.location.href);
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
              <p className="text-[11px] font-medium text-slate truncate">{targetWindowLabel}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyLink}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-sand bg-white px-3 py-1.5 text-xs font-medium text-ink transition hover:border-terracotta/50 hover:text-terracotta"
              title="Copy shareable link for family members"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-jade" /> : <Link2 className="h-3.5 w-3.5" />}
              {copied ? 'Link copied!' : 'Share Form'}
            </button>

            {canEditSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-sand bg-white text-slate transition hover:border-ink/30 hover:text-ink"
                title="Edit trip details"
                aria-label="Edit trip details"
              >
                <Settings2 className="h-4 w-4" />
              </button>
            )}

            {user ? (
              <div className="flex items-center gap-2">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName ?? 'User'}
                    className="h-8 w-8 rounded-full border border-sand object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-jade text-xs font-semibold text-white">
                    {(user.displayName ?? user.email ?? 'U')[0].toUpperCase()}
                  </div>
                )}
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1 rounded-xl border border-sand bg-white px-2.5 py-1.5 text-xs font-medium text-slate transition hover:text-ink"
                  title="Sign out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Sign out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-ink/90"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign in with Google
              </button>
            )}
          </div>
        </div>

        <nav className="flex items-center gap-1 -mb-px overflow-x-auto" aria-label="Primary navigation">
          {[
            { id: 'form' as const, label: 'Family Form', icon: ClipboardList },
            {
              id: 'dashboard' as const,
              label: `Responses${user && responseCount > 0 ? ` (${responseCount})` : ''}`,
              icon: LayoutDashboard,
            },
            { id: 'guides' as const, label: 'Destination Ideas', icon: MapPin },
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
