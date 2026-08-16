import Link from 'next/link';
import {
  ArrowRight,
  Briefcase,
  FolderKanban,
} from 'lucide-react';

export function FriendlyOpportunities() {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
        <div>
          <div className="mb-3 flex items-center gap-2.5">
            <Briefcase className="h-5 w-5 text-slate-700" />

            <h3 className="text-base font-bold text-slate-900">
              Your opportunities
            </h3>
          </div>

          <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50 p-5 text-center">
            <p className="text-xs font-bold text-slate-800">
              Your best matches will appear here
            </p>

            <p className="mx-auto max-w-sm text-[11px] leading-relaxed text-slate-500">
              Once your profile is ready, PlugMe will help you discover
              opportunities that fit your experience.
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-slate-100 pt-4">
          <Link
            href="/dashboard/profile"
            className="group flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
          >
            <span>Complete my profile</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>

      <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
        <div>
          <div className="mb-3 flex items-center gap-2.5">
            <FolderKanban className="h-5 w-5 text-slate-700" />

            <h3 className="text-base font-bold text-slate-900">
              Applications
            </h3>
          </div>

          <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50 p-5 text-center">
            <p className="text-xs font-bold text-slate-800">
              Keep track of every opportunity in one place
            </p>

            <p className="mx-auto max-w-sm text-[11px] leading-relaxed text-slate-500">
              Your applications will appear here as you start applying to
              matched vacancies.
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-slate-100 pt-4">
          <Link
            href="/dashboard/applications"
            className="group flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
          >
            <span>View applications</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}