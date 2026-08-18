'use client';

import React, { useState, useMemo } from 'react';
import {
  Search,
  MapPin,
  Building2,
  Sparkles,
  Check,
  X,
  Filter,
  Eye,
  Briefcase
} from 'lucide-react';

interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  posted: string;
  matchScore: number;
  type: string;
  applied?: boolean;
  appliedWithRevamp?: boolean;
  revamping?: boolean;
  revampedScore?: number;
  revampNotes?: string[];
  showingRevampedCv?: boolean;
}

const initialJobs: Job[] = [
  {
    id: 'job-1',
    title: 'Senior Frontend Engineer',
    company: 'Paystack',
    location: 'Lagos, Nigeria · Remote',
    posted: '2 days ago',
    matchScore: 64,
    type: 'Full-time',
  },
  {
    id: 'job-2',
    title: 'Full Stack Developer',
    company: 'Flutterwave',
    location: 'Nairobi, Kenya · Hybrid',
    posted: '1 day ago',
    matchScore: 88,
    type: 'Full-time',
  },
  {
    id: 'job-3',
    title: 'Mobile Engineer (React Native)',
    company: 'Yoco',
    location: 'Cape Town, South Africa',
    posted: '3 days ago',
    matchScore: 45,
    type: 'Full-time',
  },
  {
    id: 'job-4',
    title: 'Backend Software Engineer',
    company: 'Moniepoint',
    location: 'Johannesburg, South Africa · Remote',
    posted: '4 days ago',
    matchScore: 78,
    type: 'Full-time',
  },
  {
    id: 'job-5',
    title: 'UI/UX Frontend Developer',
    company: 'Takealot',
    location: 'Cape Town, South Africa · Hybrid',
    posted: 'Just now',
    matchScore: 92,
    type: 'Contract',
  },
];

const revampNotesFor = (job: Job): string[] => [
  `Added keywords recruiters at ${job.company} search for`,
  'Rewrote 2 bullet points with measurable outcomes',
];

function scoreColor(score: number): string {
  if (score >= 80) return 'text-emerald-400';
  if (score >= 60) return 'text-amber-400';
  return 'text-slate-400';
}

export default function FindJobsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [jobs, setJobs] = useState<Job[]>(initialJobs);

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const matchesSearch =
        job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        job.company.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesLocation =
        job.location.toLowerCase().includes(locationQuery.toLowerCase());
      return matchesSearch && matchesLocation;
    });
  }, [jobs, searchQuery, locationQuery]);

  const handleRevamp = (jobId: string) => {
    setJobs((prev) =>
      prev.map((j) => (j.id === jobId ? { ...j, revamping: true } : j))
    );
    setTimeout(() => {
      setJobs((prev) =>
        prev.map((j) =>
          j.id === jobId
            ? {
                ...j,
                revamping: false,
                revampedScore: Math.min(j.matchScore + 18 + Math.floor(Math.random() * 12), 97),
                revampNotes: revampNotesFor(j),
              }
            : j
        )
      );
    }, 1400);
  };

  const toggleRevampedCv = (jobId: string) => {
    setJobs((prev) =>
      prev.map((j) => (j.id === jobId ? { ...j, showingRevampedCv: !j.showingRevampedCv } : j))
    );
  };

  const handleApply = (jobId: string, withRevamp: boolean) => {
    setJobs((prev) => {
      const updated = prev.map((j) =>
        j.id === jobId ? { ...j, applied: true, appliedWithRevamp: withRevamp } : j
      );

      const appliedMap: Record<string, boolean> = JSON.parse(
        localStorage.getItem('plugme_applied_jobs') || '{}'
      );
      appliedMap[jobId] = true;
      localStorage.setItem('plugme_applied_jobs', JSON.stringify(appliedMap));

      return updated;
    });
  };

  const clearFilters = () => {
    setSearchQuery('');
    setLocationQuery('');
  };

  return (
    <div className="min-h-screen bg-[#0B0F14] text-slate-100 font-sans">
      <header className="h-14 border-b border-slate-800/80 px-4 lg:px-8 flex items-center justify-between sticky top-0 bg-[#0B0F14]/95 backdrop-blur z-30">
        <h1 className="text-base font-semibold">Find Jobs</h1>
        <div className="h-8 w-8 rounded-full bg-slate-800 flex items-center justify-center text-xs font-semibold text-emerald-400">
          MP
        </div>
      </header>

      <main className="px-4 lg:px-8 py-6 max-w-4xl mx-auto flex flex-col space-y-6">
        {/* Search Header Bar */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Job title, keywords, or company..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500/60 transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="md:w-64 relative">
              <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Location or 'Remote'..."
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500/60 transition-colors"
              />
              {locationQuery && (
                <button
                  onClick={() => setLocationQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {(searchQuery || locationQuery) && (
            <div className="flex items-center justify-between pt-1 border-t border-slate-800/60 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <Filter className="h-3.5 w-3.5 text-emerald-400" />
                <span>Filtered by active criteria</span>
              </div>
              <button
                onClick={clearFilters}
                className="text-emerald-400 hover:underline font-medium"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>

        {/* Results Info */}
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-200">
            Available Positions
          </h2>
          <span className="text-xs text-slate-500">
            Showing {filteredJobs.length} of {jobs.length} roles
          </span>
        </div>

        {/* Jobs List */}
        <div className="space-y-3 pb-8">
          {filteredJobs.length === 0 ? (
            <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-8 text-center space-y-3">
              <Briefcase className="h-8 w-8 text-slate-600 mx-auto" />
              <p className="text-sm font-medium text-slate-300">No matching jobs found</p>
              <p className="text-xs text-slate-500">
                Try adjusting your search terms or location filter.
              </p>
              <button
                onClick={clearFilters}
                className="text-xs text-emerald-400 font-semibold hover:underline mt-2 inline-block"
              >
                Reset search filters
              </button>
            </div>
          ) : (
            filteredJobs.map((job) => (
              <div
                key={job.id}
                className="bg-slate-900/40 border border-slate-800 rounded-xl p-4 transition-colors hover:border-slate-700/80"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold truncate">{job.title}</h3>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700/50">
                        {job.type}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 mt-1.5">
                      <span className="flex items-center gap-1">
                        <Building2 className="h-3 w-3 text-slate-500" />
                        {job.company}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-slate-500" />
                        {job.location}
                      </span>
                      <span>{job.posted}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`text-lg font-bold leading-none ${scoreColor(
                        job.revampedScore ?? job.matchScore
                      )}`}
                    >
                      {job.revampedScore ?? job.matchScore}%
                    </div>
                    <div className="text-[10px] text-slate-500 uppercase tracking-wide mt-0.5">
                      match
                    </div>
                  </div>
                </div>

                {job.revamping && (
                  <div className="mt-3 flex items-center gap-2 text-xs text-slate-400 bg-slate-800/50 rounded-lg px-3 py-2.5">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-400 animate-pulse" />
                    Rewriting your CV to match this role…
                  </div>
                )}

                {job.revampedScore && !job.revamping && !job.applied && (
                  <div className="mt-3 bg-slate-800/40 border border-slate-700/60 rounded-lg p-3">
                    <div className="flex items-center gap-2 text-xs font-medium text-emerald-400 mb-1.5">
                      <Sparkles className="h-3.5 w-3.5" />
                      {job.matchScore}% → {job.revampedScore}% after revamp
                    </div>
                    <ul className="space-y-1 mb-3">
                      {job.revampNotes?.map((n, i) => (
                        <li key={i} className="text-xs text-slate-400 flex gap-1.5">
                          <Check className="h-3 w-3 text-emerald-400 shrink-0 mt-0.5" />
                          {n}
                        </li>
                      ))}
                    </ul>

                    <button
                      onClick={() => toggleRevampedCv(job.id)}
                      className="text-xs font-medium text-slate-300 hover:text-white flex items-center gap-1.5 mb-3"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {job.showingRevampedCv ? 'Hide Revamped CV' : 'View Revamped CV'}
                    </button>

                    {job.showingRevampedCv && (
                      <div className="mb-3 bg-slate-950/60 border border-slate-700/60 rounded-lg p-3 text-xs text-slate-400 leading-relaxed">
                        <p className="text-slate-300 font-medium mb-1">
                          {job.title} -tailored CV preview
                        </p>
                        <p>
                          Summary and experience bullets rewritten with {job.company}-relevant
                          keywords and measurable outcomes.
                        </p>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleApply(job.id, true)}
                        className="text-xs font-semibold bg-emerald-400 text-slate-950 rounded-lg px-3 py-1.5"
                      >
                        Apply with revamped CV
                      </button>
                      <button
                        onClick={() => handleApply(job.id, false)}
                        className="text-xs font-medium text-slate-400 hover:text-slate-200 px-3 py-1.5"
                      >
                        Keep original
                      </button>
                    </div>
                  </div>
                )}

                {job.applied ? (
                  <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                    <Check className="h-3.5 w-3.5" />
                    Applied {job.appliedWithRevamp ? 'with revamped CV' : 'with original CV'}
                  </div>
                ) : !job.revampedScore && !job.revamping ? (
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => handleApply(job.id, false)}
                      className="text-xs font-semibold bg-slate-800 text-slate-200 rounded-lg px-3 py-1.5 hover:bg-slate-700 transition-colors"
                    >
                      Apply now
                    </button>
                    <button
                      onClick={() => handleRevamp(job.id)}
                      className="text-xs font-semibold rounded-lg px-3 py-1.5 flex items-center gap-1.5 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/10 transition-colors"
                    >
                      <Sparkles className="h-3 w-3" />
                      Revamp CV for this job
                    </button>
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
