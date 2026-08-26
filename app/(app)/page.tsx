'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Search,
  MapPin,
  Building2,
  Sparkles,
  Send,
  Loader2,
  Info,
  Lock,
} from 'lucide-react';
import { MatchExplanationModal, ScoreBreakdown } from '@/components/MatchExplanationModal';
import { RevampModal } from '@/components/RevampModal';

interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  salaryRange?: string;
  description?: string;
  redirectUrl: string;
  semanticSimilarity?: number;
  matchScore: number;
  scoreBreakdown?: ScoreBreakdown;
}

interface RevampUsage {
  used: number;
  limit: number;
  remaining: number;
  revampedVacancyIds: string[];
  downloadedVacancyIds: string[];
}

async function logApplication(job: Job) {
  try {
    await fetch('/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobId: job.id,
        jobTitle: job.title,
        companyName: job.company,
        redirectUrl: job.redirectUrl,
      }),
    });
  } catch (err) {
    console.error('Failed to log application:', err);
  }
}

export default function FindJobsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [explanationJob, setExplanationJob] = useState<Job | null>(null);
  const [revampJob, setRevampJob] = useState<Job | null>(null);
  const [usage, setUsage] = useState<RevampUsage | null>(null);

  const fetchUsage = useCallback(async () => {
    try {
      const res = await fetch('/api/revamp-usage', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.success) {
        setUsage({
          used: json.used,
          limit: json.limit,
          remaining: json.remaining,
          revampedVacancyIds: json.revampedVacancyIds || [],
          downloadedVacancyIds: json.downloadedVacancyIds || [],
        });
      }
    } catch (err) {
      console.error('Failed to load revamp usage:', err);
    }
  }, []);

  useEffect(() => {
    async function loadJobs() {
      try {
        setLoading(true);
        setError('');

        const response = await fetch('/api/match-jobs', {
          method: 'GET',
          cache: 'no-store',
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || 'Failed to load matching jobs.'
          );
        }

        setJobs(data.jobs || []);
      } catch (err) {
        console.error('Failed to load jobs:', err);
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load matching jobs.'
        );
      } finally {
        setLoading(false);
      }
    }

    loadJobs();
    fetchUsage();
  }, [fetchUsage]);

  const filteredJobs = jobs.filter((job) => {
    const search = searchQuery.toLowerCase();
    const location = locationQuery.toLowerCase();

    const matchesSearch =
      !search ||
      job.title.toLowerCase().includes(search) ||
      job.company.toLowerCase().includes(search);

    const matchesLocation =
      !location ||
      job.location.toLowerCase().includes(location);

    return matchesSearch && matchesLocation;
  });

  function scoreColor(score: number) {
    if (score >= 80) return 'text-emerald-400';
    if (score >= 60) return 'text-amber-400';
    if (score >= 40) return 'text-orange-400';
    return 'text-slate-400';
  }

  return (
    <div className="min-h-screen bg-[#0B0F14] text-slate-100">
      <header className="h-14 border-b border-slate-800/80 px-4 lg:px-8 flex items-center justify-between sticky top-0 
bg-[#0B0F14]/95 backdrop-blur z-30">
        <h1 className="text-base font-semibold">Find Jobs</h1>

        <div className="h-8 w-8 rounded-full bg-slate-800 flex items-center justify-center text-xs font-semibold text-emerald-400">
          MP
        </div>
      </header>

      <main className="px-4 lg:px-8 py-6 max-w-4xl mx-auto space-y-6">

        {usage && (
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-300">
                {usage.remaining > 0
                  ? `${usage.remaining} of ${usage.limit} free AI Revamps left`
                  : `You've used all ${usage.limit} free AI Revamps`}
              </span>
              {usage.remaining === 0 && (
                <span className="text-[10px] text-amber-400 font-semibold uppercase tracking-wide">
                  Upgrade to continue
                </span>
              )}
            </div>
            <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  usage.remaining === 0 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${(usage.used / usage.limit) * 100}%` }}
              />
            </div>
          </div>
        )}

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
          <div className="flex flex-col md:flex-row gap-3">

            <div className="flex-1 relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />

              <input
                type="text"
                placeholder="Job title, keywords, or company..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-lg text-sm text-slate-100 
placeholder-slate-500 focus:outline-none focus:border-emerald-500/60"
              />
            </div>

            <div className="md:w-64 relative">
              <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />

              <input
                type="text"
                placeholder="Location or 'Remote'..."
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-lg text-sm text-slate-100 
placeholder-slate-500 focus:outline-none focus:border-emerald-500/60"
              />
            </div>

          </div>
        </div>

        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-200">
            Available Jobs
          </h2>

          {!loading && (
            <span className="text-xs text-slate-500">
              {filteredJobs.length} {filteredJobs.length === 1 ? 'match' : 'matches'}
            </span>
          )}
        </div>

        {loading ? (
          <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-10 flex flex-col items-center justify-center gap-3">
            <Loader2 className="h-6 w-6 text-emerald-400 animate-spin" />
            <p className="text-sm text-slate-400">
              Finding jobs that match your profile...
            </p>
          </div>
        ) : error ? (
          <div className="bg-slate-900/40 border border-red-900/40 rounded-xl p-6 text-center">
            <p className="text-sm text-red-400">{error}</p>
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-8 text-center">
            <p className="text-sm font-medium text-slate-300">
              No matching jobs found
            </p>

            <p className="text-xs text-slate-500 mt-2">
              Try changing your search or location.
            </p>
          </div>
        ) : (
          <div className="space-y-3 pb-8">

            {filteredJobs.map((job) => {
              const isDownloaded = usage?.downloadedVacancyIds.includes(job.id) ?? false;
              const isRevampedNotDownloaded =
                (usage?.revampedVacancyIds.includes(job.id) ?? false) && !isDownloaded;
              const quotaExhausted = usage ? usage.remaining <= 0 : false;
              const revampBlocked = quotaExhausted && !isRevampedNotDownloaded && !isDownloaded;

              return (
                <div
                  key={job.id}
                  className="bg-slate-900/40 border border-slate-800 rounded-xl p-4 hover:border-slate-700 transition-colors"
                >

                  <div className="flex items-start justify-between gap-4">

                    <div className="min-w-0">

                      <h3 className="text-sm font-semibold text-slate-100">
                        {job.title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 mt-1.5">

                        {job.company && job.company !== 'Unknown Company' && (
                          <span className="flex items-center gap-1">
                            <Building2 className="h-3 w-3 text-slate-500" />
                            {job.company}
                          </span>
                        )}

                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-slate-500" />
                          {job.location}
                        </span>

                      </div>

                    </div>

                    <div className="text-right shrink-0">

                      <div className="flex items-center gap-1.5 justify-end">
                        <div
                          className={`text-xl font-bold leading-none ${scoreColor(
                            job.matchScore
                          )}`}
                        >
                          {job.matchScore}%
                        </div>

                        <button
                          type="button"
                          onClick={() => setExplanationJob(job)}
                          className="text-slate-500 hover:text-slate-300 transition-colors rounded-full p-0.5"
                          aria-label={`Why ${job.matchScore}%?`}
                        >
                          <Info className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="text-[10px] text-slate-500 uppercase tracking-wide mt-1">
                        match
                      </div>

                    </div>

                  </div>

                  <div className="mt-4 flex flex-col sm:flex-row gap-2">
                      <a
                      href={job.redirectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => logApplication(job)}
                      className="text-xs font-semibold bg-slate-800 text-slate-200 rounded-lg px-3 py-2 hover:bg-slate-700 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Send className="h-3 w-3" />
                      View & Apply on Their Site
                    </a>

                    {isDownloaded ? (
                      <div className="text-xs font-medium rounded-lg px-3 py-2 flex items-center justify-center gap-1.5 text-slate-500 border border-slate-800 bg-slate-900/60">
                        <Lock className="h-3 w-3" />
                        CV already revamped &amp; downloaded for this vacancy
                      </div>
                    ) : revampBlocked ? (
                      <div className="text-xs font-medium rounded-lg px-3 py-2 flex items-center justify-center gap-1.5 text-amber-400/80 border border-amber-500/20 bg-amber-500/5">
                        <Lock className="h-3 w-3" />
                        Free AI Revamps used — upgrade to continue
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setRevampJob(job)}
                        className="text-xs font-semibold rounded-lg px-3 py-2 flex items-center justify-center gap-1.5 text-emerald-400 
border border-emerald-500/30 hover:bg-emerald-500/10 transition-colors"
                      >
                        <Sparkles className="h-3 w-3" />
                        AI Revamp
                      </button>
                    )}

                  </div>

                </div>
              );
            })}

          </div>
        )}

      </main>

      {explanationJob && (
        <MatchExplanationModal
          job={explanationJob}
          onClose={() => setExplanationJob(null)}
          onApplyOriginal={() => {
            if (explanationJob) {
              logApplication(explanationJob);
              window.open(explanationJob.redirectUrl, '_blank', 'noopener,noreferrer');
            }
          }}
        />
      )}

      {revampJob && (
        <RevampModal
          jobId={revampJob.id}
          jobTitle={revampJob.title}
          company={revampJob.company}
          onClose={() => {
            setRevampJob(null);
            fetchUsage();
          }}
          onDownloaded={fetchUsage}
        />
      )}
    </div>
  );
}
