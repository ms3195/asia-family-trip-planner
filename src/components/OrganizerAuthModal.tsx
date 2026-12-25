import { useState, type FormEvent } from 'react';
import { Shield, X } from 'lucide-react';

interface OrganizerAuthModalProps {
  open: boolean;
  isSetupMode: boolean;
  onClose: () => void;
  onSubmit: (username: string, password: string) => Promise<void>;
}

export function OrganizerAuthModal({
  open,
  isSetupMode,
  onClose,
  onSubmit,
}: OrganizerAuthModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (username.trim().length < 3) {
      setError('Please enter a username or email (at least 3 characters).');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (isSetupMode && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(username.trim(), password);
      setPassword('');
      setConfirmPassword('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm">
      <div className="card w-full max-w-md p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-ink text-white">
              <Shield className="h-4 w-4" />
            </div>
            <h2 className="font-display text-xl font-semibold text-ink">
              {isSetupMode ? 'Create Organizer Account' : 'Organizer Login'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate hover:bg-cream hover:text-ink"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 text-xs text-slate leading-relaxed">
          {isSetupMode
            ? 'Create a username/email and password to manage the trip title, rotate the invite code, and edit or remove any family response. No connected accounts needed.'
            : 'Sign in with your organizer username/email and password to manage trip details and the invite code.'}
        </p>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              Username or Email
            </label>
            <input
              type="text"
              autoComplete="username"
              required
              minLength={3}
              maxLength={80}
              placeholder="e.g., organizer or you@example.com"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">Password</label>
            <input
              type="password"
              autoComplete={isSetupMode ? 'new-password' : 'current-password'}
              required
              minLength={8}
              maxLength={128}
              placeholder={isSetupMode ? 'At least 8 characters' : 'Your password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
            />
          </div>

          {isSetupMode && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Confirm Password</label>
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input-field"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting
                ? 'Please wait…'
                : isSetupMode
                ? 'Create Account'
                : 'Sign In'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
