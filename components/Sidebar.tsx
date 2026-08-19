'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Briefcase, FileCheck, FileText, User, Sparkles, LogOut } from 'lucide-react';

export default function Sidebar() {
  const pathname = usePathname();

  const navItems = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Find Jobs', href: '/', icon: Briefcase },
    { name: 'Applications', href: '/applications', icon: FileCheck },
    { name: 'My CV', href: '/cv', icon: FileText },
    { name: 'My Profile', href: '/profile', icon: User },
  ];

  return (
    <aside className="w-64 bg-[#07090C] border-r border-slate-800/60 min-h-screen p-4 flex flex-col justify-between shrink-0">
      <div className="space-y-6">
        <div className="px-3 py-2 flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-rose-600 flex items-center justify-center font-bold text-white shadow-lg shadow-rose-600/20">
            <Sparkles className="h-4 w-4 text-white fill-white" />
          </div>
          <span className="font-bold text-lg text-slate-100 tracking-tight">PlugMe</span>
        </div>

        <div className="space-y-1">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
            Workspace
          </p>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-rose-950/40 text-rose-400 border border-rose-800/40 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? 'text-rose-400' : 'text-slate-400'}`} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="space-y-3">
        <div className="bg-[#0D1117] border border-slate-800/80 rounded-xl p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-400">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Your AI career assistant</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-snug">
            Match with jobs, improve your CV and discover opportunities tailored to you.
          </p>
        </div>

        <form action="/auth/signout" method="POST">
          <button
            type="submit"
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-rose-400 hover:bg-slate-900/60 transition-all"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </form>
      </div>
    </aside>
  );
}
