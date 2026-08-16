import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { CandidateProfile, MasterCV } from '@/types/dashboard';

interface FriendlyCVCardProps {
  cv: MasterCV | null;
  profile: CandidateProfile | null;
}

export function FriendlyCVCard({
  cv,
  profile,
}: FriendlyCVCardProps) {
  const isParsed = profile?.parsed_at
    ? true
    : (cv?.is_parsed ?? false);

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
      <div>
        <div className="mb-4 flex items-center gap-3">
          <div className="rounded-xl bg-orange-50 p-2.5 text-orange-600">
            <FileText className="h-5 w-5" />
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900">
              My Master CV
            </h3>

            <p className="text-xs text-slate-500">
              Your core application document
            </p>
          </div>
        </div>

        {cv ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-900">
                    {cv.file_name}
                  </p>

                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Uploaded{' '}
                    {cv.created_at
                      ? new Date(cv.created_at).toLocaleDateString('en-ZA', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })
                      : 'Date unavailable'}
                  </p>
                </div>

                <span className="shrink-0 rounded-lg bg-emerald-100 p-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                </span>
              </div>
            </div>

            {isParsed ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50 p-3 text-xs text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Ready for PlugMe AI job matching</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50 p-3 text-xs text-amber-900">
                <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Your CV is uploaded safely. PlugMe AI is preparing your
                  profile.
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-5 text-center">
            <p className="text-xs font-semibold text-slate-800">
              Your CV is the first step
            </p>

            <p className="text-[11px] leading-relaxed text-slate-500">
              Upload your CV and PlugMe will use it to understand your
              experience and help find better opportunities.
            </p>
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
        {cv ? (
          <>
            <Link
              href="/dashboard/profile"
              className="group flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
            >
              <span>
                {isParsed ? 'View my profile' : 'Check my profile'}
              </span>

              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>

            <Link
              href="/dashboard/cv"
              className="flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Replace CV</span>
            </Link>
          </>
        ) : (
          <Link
            href="/dashboard/cv"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-center text-xs font-medium text-white transition-colors hover:bg-slate-800"
          >
            <Upload className="h-4 w-4" />
            <span>Upload CV →</span>
          </Link>
        )}
      </div>
    </div>
  );
}