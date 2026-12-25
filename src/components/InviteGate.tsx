import { useState, type FormEvent } from 'react';
import { Compass, KeyRound, ArrowRight, Shield } from 'lucide-react';

interface InviteGateProps {
  title: string;
  subtitle: string;
  targetWindowLabel: string;
  organizerConfigured: boolean;
  onVerify: (code: string) => Promise<void>;
  onOpenOrganizerAuth: () => void;
  verifying: boolean;
  error: string | null;
}

export function InviteGate({
  title,
  subtitle,
  targetWindowLabel,
  organizerConfigured,
  onVerify,
  onOpenOrganizerAuth,
  verifying,
  error,
}: InviteGateProps) {
  const [code, setCode] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    await onVerify(code.trim().toUpperCase());
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-terracotta text-white shadow-sm">
            <Compass className="h-6 w-6" />
          </div>
          <span className="inline-flex items-center rounded-full bg-terracotta/10 px-3 py-1 text-xs font-semibold text-terracotta">
            {targetWindowLabel}
          </span>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink">
            {title}
          </h1>
          <p className="mt-2 text-sm text-slate leading-relaxed">{subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="card p-6 sm:p-7 space-y-4">
          <div>
            <label htmlFor="invite-code-input" className="mb-1.5 block text-xs font-semibold text-ink">
              Family Invite Code
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
              <input
                id="invite-code-input"
                type="text"
                autoComplete="off"
                autoCapitalize="characters"
                placeholder="Enter invite code (e.g., ASIA2027)"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="input-field pl-10 font-mono tracking-wider uppercase"
                required
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate">
              No account needed for family members — enter the code or open the unique link sent to you.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <button type="submit" disabled={verifying || !code.trim()} className="btn-primary w-full">
            {verifying ? 'Checking code…' : 'Enter Trip Planner'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="text-center">
          <button
            type="button"
            onClick={onOpenOrganizerAuth}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate hover:text-ink transition"
          >
            <Shield className="h-3.5 w-3.5" />
            {organizerConfigured ? 'Organizer login' : 'Set up organizer account'}
          </button>
        </div>
      </div>
    </div>
  );
}
