'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/auth/supabase-browser';
import { Briefcase, Sparkles, UserCog } from 'lucide-react';

export default function DashboardPage() {
  const [userName, setUserName] = useState<string | null>(null);
  const [profileCompletion, setProfileCompletion] = useState<number | null>(null);

  useEffect(() => {
    async function getUserProfile() {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const name =
            user.user_metadata?.full_name ||
            user.user_metadata?.first_name ||
            user.user_metadata?.name ||
            user.email?.split('@')[0];

          if (name) {
            setUserName(name.charAt(0).toUpperCase() + name.slice(1));
          }
        }
      } catch (err) {
        console.error('Failed to fetch user state:', err);
      }
    }

    async function getProfileCompletion() {
      try {
        const res = await fetch('/api/profile');
        const data = await res.json();
        if (data.success) {
          setProfileCompletion(data.completion ?? 0);
        }
      } catch (err) {
        console.error('Failed to fetch profile completion:', err);
      }
    }

    getUserProfile();
    getProfileCompletion();
  }, []);

  const displayName = userName ? userName : '';

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0D121F] p-5 sm:p-8 shadow-xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-400 mb-4">
          <Sparkles className="h-3.5 w-3.5" /> PlugMe AI Career Engine
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white mb-3">
          Hello{displayName ? ` ${displayName}` : ''}, welcome to <span className="text-rose-600">PlugMe</span>!
        </h1>
        <p className="text-slate-400 text-sm max-w-2xl leading-relaxed">
          What would you like to do today? Choose a quick action below to kickstart your job search or optimize your CV with AI.
        </p>
      </div>

      {/* Main Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: Apply for a Job */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0D121F] p-6 shadow-md transition-all hover:border-slate-700">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-600/20 text-rose-500 border border-rose-500/20">
                <Briefcase className="h-6 w-6" />
              </div>
              <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-400">
                High Matches Available
              </span>
            </div>
            <div>
              <h3 className="text-lg font-bold text-white mb-1">Apply for a Job</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Browse top AI-matched roles tailored to your target skills and preferences.
              </p>
            </div>
          </div>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white transition-all shadow-lg shadow-rose-900/30"
            >
              Find Jobs &rarr;
            </Link>
          </div>
        </div>

        {/* Card 2: Revamp CV with AI */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0D121F] p-6 shadow-md transition-all hover:border-slate-700">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-600/20 text-rose-500 border border-rose-500/20">
                <Sparkles className="h-6 w-6" />
              </div>
              <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-400">
                3 Free Left
              </span>
            </div>
            <div>
              <h3 className="text-lg font-bold text-white mb-1">Revamp CV with AI</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Tailor your existing resume with AI vector keywords to pass ATS filters.
              </p>
            </div>
          </div>
          <div className="mt-6">
            <Link
              href="/cv"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white transition-all shadow-lg shadow-rose-900/30"
            >
              Manage CV &rarr;
            </Link>
          </div>
        </div>

        {/* Card 3: Update Profile */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0D121F] p-6 shadow-md transition-all hover:border-slate-700">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-600/20 text-rose-500 border border-rose-500/20">
                <UserCog className="h-6 w-6" />
              </div>
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-400">
                {profileCompletion === null ? 'Checking...' : `Profile ${profileCompletion}% Complete`}
              </span>
            </div>
            <div>
              <h3 className="text-lg font-bold text-white mb-1">Update Profile</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Refine target job titles, work mode, and expected salary preferences.
              </p>
            </div>
          </div>
          <div className="mt-6">
            <Link
              href="/profile"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white transition-all shadow-lg shadow-rose-900/30"
            >
              Edit Profile &rarr;
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom AI Auto-Tailor Banner */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#0D121F] p-5 shadow-lg">
        <div className="flex items-center gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-600/20 text-rose-500 border border-rose-500/20">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white">Ready to apply for jobs directly with AI?</h4>
            <p className="text-xs text-slate-400">Let AI auto-tailor your CV to match your top job match right now.</p>
          </div>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <Link
            href="/"
            className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-md shadow-rose-900/30 transition-all flex items-center gap-1.5"
          >
            <Sparkles className="h-3.5 w-3.5" /> Use AI
          </Link>
        </div>
      </div>
    </div>
  );
}
