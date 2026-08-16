import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { CandidateGuidance } from '@/lib/profile-utils';

interface GuidanceBannerProps {
  greeting: string;
  displayName: string;
  guidance: CandidateGuidance;
}

export function GuidanceBanner({
  greeting,
  displayName,
  guidance,
}: GuidanceBannerProps) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 p-6 text-white shadow-xl sm:p-8">
      <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-orange-500/10 blur-3xl" />

      <div className="pointer-events-none absolute -bottom-20 left-1/3 h-64 w-64 rounded-full bg-orange-500/5 blur-3xl" />

      <div className="relative z-10 max-w-3xl">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs font-medium text-orange-400">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Your personal AI career assistant</span>
        </div>

        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl md:text-4xl">
          {greeting}, {displayName} 👋
        </h1>

        <p className="mt-1 text-sm text-slate-300 sm:text-base">
          Let&apos;s get you closer to your next opportunity.
        </p>

        <p className="mt-4 max-w-xl text-xs leading-relaxed text-slate-400 sm:text-sm">
          PlugMe uses your CV and real experience to help you discover job
          opportunities that actually fit you.
        </p>

        <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-slate-700/90 bg-slate-800/90 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-orange-400">
              Your recommended next step
            </span>

            <h2 className="text-base font-semibold text-white">
              {guidance.headline}
            </h2>

            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {guidance.subtext}
            </p>
          </div>

          <Link
            href={guidance.actionHref}
            className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-xs font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:bg-orange-600 sm:text-sm"
          >
            <span>{guidance.actionText}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}