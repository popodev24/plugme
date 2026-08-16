'use client';

import React from 'react';
import Link from 'next/link';
import { Sparkles, Briefcase, FileText, User, ArrowRight, Zap } from 'lucide-react';

export default function DashboardPage() {
  const quickActions = [
    {
      title: 'Apply for a Job',
      description: 'Browse top AI-matched roles tailored to your target skills and preferences.',
      href: '/',
      icon: Briefcase,
      badge: 'High Matches Available',
      badgeColor: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
      actionText: 'Find Jobs',
    },
    {
      title: 'Revamp CV with AI',
      description: 'Tailor your existing resume with AI vector keywords to pass ATS filters.',
      href: '/cv',
      icon: FileText,
      badge: '3 Free Left',
      badgeColor: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
      actionText: 'Manage CV',
    },
    {
      title: 'Update Profile',
      description: 'Refine target job titles, work mode, and expected salary preferences.',
      href: '/profile',
      icon: User,
      badge: 'Profile 86% Complete',
      badgeColor: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
      actionText: 'Edit Profile',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#07090C] via-[#0A0E14] to-[#07090C] text-slate-100 font-sans pb-12">
      {/* Header Bar */}
      <header className="h-14 border-b border-slate-800/60 px-4 lg:px-8 flex items-center justify-between sticky top-0 bg-[#07090C]/90 backdrop-blur z-30">
        <h1 className="text-base font-semibold">Dashboard</h1>
        <div className="h-8 w-8 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-xs font-bold text-rose-500">
          MP
        </div>
      </header>

      <main className="px-4 lg:px-8 py-6 max-w-4xl mx-auto space-y-6">
        
        {/* Welcome Hero Banner */}
        <div className="bg-gradient-to-r from-[#0E131A] via-[#0B0F15] to-[#0E131A] border border-slate-800/80 rounded-2xl p-6 space-y-3 shadow-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5 text-rose-400" />
            <span>PlugMe AI Career Engine</span>
          </div>

          <h2 className="text-xl md:text-2xl font-extrabold text-slate-100 tracking-tight">
            Hello there, welcome to <span className="text-rose-500">PlugMe</span>!
          </h2>
          
          <p className="text-sm text-slate-400 max-w-xl leading-relaxed">
            What would you like to do today? Choose a quick action below to kickstart your job search or optimize your CV with AI.
          </p>
        </div>

        {/* Quick Action Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {quickActions.map((action, i) => {
            const Icon = action.icon;
            return (
              <div
                key={i}
                className="bg-[#0B0E14]/80 border border-slate-800/80 hover:border-slate-700 rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-all shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-rose-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${action.badgeColor}`}>
                      {action.badge}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-100">{action.title}</h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {action.description}
                    </p>
                  </div>
                </div>

                <Link
                  href={action.href}
                  className="w-full py-2.5 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 border border-slate-800"
                >
                  <span>{action.actionText}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-rose-400" />
                </Link>
              </div>
            );
          })}
        </div>

        {/* Bottom AI Prompt Bar */}
        <div className="bg-[#0B0E14]/60 border border-slate-800/80 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-200">
                Ready to apply for jobs directly with AI?
              </p>
              <p className="text-[11px] text-slate-400">
                Let AI auto-tailor your CV to match your top job match right now.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <Link
              href="/"
              className="flex-1 sm:flex-none text-center py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 font-semibold text-xs transition-colors border border-slate-800"
            >
              Continue
            </Link>

            <Link
              href="/"
              className="flex-1 sm:flex-none py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-lg shadow-rose-600/20"
            >
              <Sparkles className="h-3.5 w-3.5 fill-white text-white" />
              <span>Use AI</span>
            </Link>
          </div>
        </div>

      </main>
    </div>
  );
}
