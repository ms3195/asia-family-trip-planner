import { useState, type FormEvent } from 'react';
import { MessageSquare, Send, Trash2 } from 'lucide-react';
import type { TripComment } from '../types';

interface GroupNotesProps {
  comments: TripComment[];
  commentTokens: Record<string, string>;
  isOrganizer: boolean;
  loading: boolean;
  onPost: (authorName: string, message: string) => Promise<void>;
  onDelete: (comment: TripComment) => Promise<void>;
}

function formatTimestamp(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function GroupNotes({
  comments,
  commentTokens,
  isOrganizer,
  loading,
  onPost,
  onDelete,
}: GroupNotesProps) {
  const [authorName, setAuthorName] = useState('');
  const [message, setMessage] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!authorName.trim()) {
      setError('Please enter your name or family name.');
      return;
    }
    if (!message.trim()) {
      setError('Please write a message or question.');
      return;
    }

    setPosting(true);
    try {
      await onPost(authorName.trim(), message.trim());
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not post your note.');
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-ink">Group Notes & Q&A</h2>
        <p className="mt-1 text-sm text-slate">
          Post quick questions or ideas—like splitting a larger Airbnb or coordinating airport vans—so
          nothing gets buried in group texts.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card p-5 sm:p-6 space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <label className="mb-1 block text-xs font-semibold text-ink">Your Name / Family</label>
            <input
              type="text"
              maxLength={80}
              placeholder="e.g., Maya (Patel Family)"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              className="input-field"
              required
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-ink">Question or Note</label>
            <textarea
              rows={2}
              maxLength={1000}
              placeholder="e.g., Anyone interested in sharing a 4-bedroom home in Taipei from June 14–20?"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="input-field"
              required
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700"
          >
            {error}
          </div>
        )}

        <div className="flex justify-end">
          <button type="submit" disabled={posting} className="btn-primary">
            <Send className="h-4 w-4" />
            {posting ? 'Posting…' : 'Post Note'}
          </button>
        </div>
      </form>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate">Loading notes…</div>
      ) : comments.length === 0 ? (
        <div className="card p-10 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-cream border border-sand text-slate">
            <MessageSquare className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-ink">No notes posted yet</p>
          <p className="mt-1 text-xs text-slate">Start the conversation above!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => {
            const canDelete = isOrganizer || Boolean(commentTokens[c.id]);
            return (
              <article key={c.id} className="card p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-ink">{c.authorName}</span>
                      <span className="text-[11px] text-slate">
                        {formatTimestamp(c.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-ink/90">
                      {c.message}
                    </p>
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => onDelete(c)}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sand text-slate hover:border-red-300 hover:text-red-600"
                      title="Delete note"
                      aria-label="Delete note"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
