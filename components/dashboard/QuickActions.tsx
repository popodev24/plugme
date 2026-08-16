import Link from 'next/link';
import {
  ArrowUpRight,
  FileText,
  FolderKanban,
  Search,
  User,
} from 'lucide-react';

const ACTIONS = [
  {
    title: '📄 My CV',
    description: 'Upload or replace your CV',
    href: '/dashboard/cv',
    icon: FileText,
  },
  {
    title: '👤 My Profile',
    description: 'Update your information',
    href: '/dashboard/profile',
    icon: User,
  },
  {
    title: '🔎 Find Jobs',
    description: 'Discover opportunities',
    href: '/dashboard/jobs',
    icon: Search,
  },
  {
    title: '📋 Applications',
    description: 'Track your applications',
    href: '/dashboard/applications',
    icon: FolderKanban,
  },
];

export function QuickActions() {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-bold text-slate-900">
        Quick actions
      </h3>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
        {ACTIONS.map((action) => {
          const Icon = action.icon;

          return (
            <Link
              key={action.href}
              href={action.href}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 transition-all hover:border-orange-200 hover:shadow-md"
            >
              <div className="mb-3 flex items-center justify-between">
                <Icon className="h-5 w-5 text-slate-700 transition-colors group-hover:text-orange-500" />

                <ArrowUpRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-orange-500" />
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-900">
                  {action.title}
                </h4>

                <p className="mt-0.5 text-[11px] text-slate-500">
                  {action.description}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}