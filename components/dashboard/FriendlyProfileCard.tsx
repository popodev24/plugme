import Link from 'next/link';
import { ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import { ChecklistItem } from '@/lib/profile-utils';

interface FriendlyProfileCardProps {
  percentage: number;
  checklist: ChecklistItem[];
}

export function FriendlyProfileCard({
  percentage,
  checklist,
}: FriendlyProfileCardProps) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Profile Health
            </h3>

            <p className="text-xs text-slate-500">
              How complete your PlugMe profile is
            </p>
          </div>

          <span className="rounded-xl bg-slate-100 px-3 py-1 text-lg font-black text-slate-900">
            {percentage}%
          </span>
        </div>

        <div className="mb-5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-orange-500 transition-all duration-700 ease-out"
            style={{
              width: `${Math.min(Math.max(percentage, 0), 100)}%`,
            }}
          />
        </div>

        <div className="space-y-2.5">
          {checklist.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-2.5 text-xs"
            >
              {item.completed ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <Circle className="h-4 w-4 shrink-0 text-slate-300" />
              )}

              <span
                className={
                  item.completed
                    ? 'font-medium text-slate-800'
                    : 'text-slate-400'
                }
              >
                {item.label}
              </span>
            </div>
          ))}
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
  );
}