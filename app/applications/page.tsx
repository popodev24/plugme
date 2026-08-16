'use client';

import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  MapPin,
  Building2,
  CheckCircle2,
  Clock,
  Sparkles,
  FileText
} from 'lucide-react';

interface Application {
  id: string;
  title: string;
  company: string;
  location: string;
  appliedDate: string;
  matchScore: number;
  appliedWithRevamp: boolean;
  status: 'Submitted' | 'Under Review' | 'Interview';
}

const defaultApplications: Application[] = [
  {
    id: 'job-1',
    title: 'Senior Frontend Engineer',
    company: 'Paystack',
    location: 'Johannesburg, South Africa · Remote',
    appliedDate: 'Applied 2 days ago',
    matchScore: 64,
    appliedWithRevamp: false,
    status: 'Submitted',
  },
  {
    id: 'job-2',
    title: 'Full Stack Developer',
    company: 'Flutterwave',
    location: 'Nairobi, Kenya · Hybrid',
    appliedDate: 'Applied 1 day ago',
    matchScore: 88,
    appliedWithRevamp: true,
    status: 'Under Review',
  },
  {
    id: 'job-3',
    title: 'Mobile Engineer (React Native)',
    company: 'Yoco',
    location: 'Cape Town, South Africa',
    appliedDate: 'Applied 3 days ago',
    matchScore: 45,
    appliedWithRevamp: false,
    status: 'Submitted',
  },
];

function scoreColor(score: number): string {
  if (score >= 80) return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
  if (score >= 60) return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
  return 'text-slate-400 bg-slate-800 border-slate-700/50';
}

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>(defaultApplications);

  useEffect(() => {
    const savedApplied = localStorage.getItem('plugme_applied_jobs');
    if (savedApplied) {
      try {
        const appliedMap: Record<string, boolean> = JSON.parse(savedApplied);
        setApplications((prev) =>
          prev.filter((app) => appliedMap[app.id] !== false)
        );
      } catch {
        // Retain default list on parse error
      }
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#0B0F14] text-slate-100 font-sans">
      <header className="h-14 border-b border-slate-800/80 px-4 lg:px-8 flex items-center justify-between sticky top-0 bg-[#0B0F14]/95 backdrop-blur z-30">
        <h1 className="text-base font-semibold">Applications</h1>
        <div className="h-8 w-8 rounded-full bg-slate-800 flex items-center justify-center text-xs font-semibold text-emerald-400">
          MP
        </div>
      </header>

      <main className="px-4 lg:px-8 py-6 max-w-4xl mx-auto flex flex-col space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-100">Your Submitted Applications</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Overview of all job applications submitted through PlugMe.
            </p>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300 font-medium">
            {applications.length} Applied
          </span>
        </div>

        <div className="space-y-3 pb-8">
          {applications.length === 0 ? (
            <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-8 text-center space-y-3">
              <Briefcase className="h-8 w-8 text-slate-600 mx-auto" />
              <p className="text-sm font-medium text-slate-300">No applications submitted yet</p>
              <p className="text-xs text-slate-500">
                When you apply for roles under Find Jobs, they will be listed here.
              </p>
            </div>
          ) : (
            applications.map((app) => (
              <div
                key={app.id}
                className="bg-slate-900/40 border border-slate-800 rounded-xl p-4 transition-colors hover:border-slate-700/80"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-sm font-semibold text-slate-100 truncate">{app.title}</h3>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                      <span className="flex items-center gap-1 font-medium text-slate-300">
                        <Building2 className="h-3 w-3 text-slate-500" />
                        {app.company}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-slate-500" />
                        {app.location}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <span className="flex items-center gap-1 text-[11px] text-slate-400">
                        <Clock className="h-3 w-3 text-slate-500" />
                        {app.appliedDate}
                      </span>
                    </div>
                  </div>

                  {/* Match percentage badge on the right */}
                  <div className="text-right shrink-0">
                    <div
                      className={`inline-flex flex-col items-center justify-center px-3 py-1.5 rounded-lg border text-xs font-bold ${scoreColor(
                        app.matchScore
                      )}`}
                    >
                      <span className="text-sm leading-none">{app.matchScore}%</span>
                      <span className="text-[9px] uppercase tracking-wider font-medium opacity-80 mt-0.5">
                        MATCH
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom section showing CV version used */}
                <div className="mt-3.5 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-slate-300 font-medium">
                    {app.appliedWithRevamp ? (
                      <>
                        <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Applied with AI-revamped CV</span>
                      </>
                    ) : (
                      <>
                        <FileText className="h-3.5 w-3.5 text-slate-400" />
                        <span>Applied with original CV</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1 text-emerald-400 font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{app.status}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
