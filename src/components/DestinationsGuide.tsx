import { Bath, Car, Home, Sparkles } from 'lucide-react';
import { ASIA_DESTINATION_GUIDES } from '../constants';

export function DestinationsGuide() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-ink">
          Family-Friendly Asia Snapshot
        </h2>
        <p className="mt-1 text-sm text-slate">
          Quick notes on bathtub availability, car/driver needs, and multi-family stays to help
          everyone decide.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {ASIA_DESTINATION_GUIDES.map((guide) => (
          <article key={guide.name} className="card p-5 flex flex-col gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-ink">{guide.name}</h3>
              <p className="mt-1 text-xs text-slate">{guide.vibe}</p>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-start gap-2.5">
                <Bath className="mt-0.5 h-3.5 w-3.5 shrink-0 text-jade" />
                <div>
                  <span className="font-semibold text-ink">Bathtubs: </span>
                  <span className="text-slate">{guide.bathtubRating}</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Car className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" />
                <div>
                  <span className="font-semibold text-ink">Car / Driver: </span>
                  <span className="text-slate">{guide.carNeeded}</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Home className="mt-0.5 h-3.5 w-3.5 shrink-0 text-terracotta" />
                <div>
                  <span className="font-semibold text-ink">Stays: </span>
                  <span className="text-slate">{guide.stayTip}</span>
                </div>
              </div>
            </div>

            <div className="mt-auto pt-3 border-t border-sand/60">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink mb-2">
                <Sparkles className="h-3 w-3 text-terracotta" />
                Group Highlights
              </div>
              <div className="flex flex-wrap gap-1.5">
                {guide.highlights.map((h) => (
                  <span
                    key={h}
                    className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] text-slate"
                  >
                    {h}
                  </span>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
