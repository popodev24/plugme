'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Trash2, ExternalLink, Briefcase } from 'lucide-react';

interface Application {
  id: string;
  job_title: string;
  company_name: string;
  redirect_url: string;
  applied_at: string;
}

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function loadApplications() {
    try {
      setLoading(true);
      const res = await fetch('/api/applications');
      const data = await res.json();
      if (data.success) {
        setApplications(data.applications);
      }
    } catch {
      setErrorMessage('Could not load your applications.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApplications();
  }, []);

  const handleRemove = async (id: string) => {
    setRemovingId(id);
    try {
      const res = await fetch(`/api/applications/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setApplications((prev) => prev.filter((a) => a.id !== id));
      } else {
        setErrorMessage(data.error || 'Failed to remove application.');
      }
    } catch {
      setErrorMessage('Failed to remove application.');
    } finally {
      setRemovingId(null);
    }
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-ZA', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 p-4 sm:p-6 space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-white">My Applications</h1>
        <p className="text-sm text-slate-400 mt-1">
          Jobs you've applied to are tracked here automatically.
        </p>
      </div>

      {errorMessage && (
        <div className="bg-red-950/40 border border-red-800/60 rounded-xl p-3 text-sm text-red-300">
          {errorMessage}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 text-rose-400 animate-spin" />
        </div>
      ) : applications.length === 0 ? (
        <div className="bg-[#0D121F] border border-slate-800 rounded-2xl p-8 text-center space-y-3">
          <Briefcase className="h-8 w-8 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400">
            You haven't applied to any jobs yet. When you click Apply on a job, it'll show up here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => (
            <div
              key={app.id}
              className="bg-[#0D121F] border border-slate-800 rounded-2xl p-5 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white truncate">{app.job_title}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{app.company_name}</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Applied {formatDate(app.applied_at)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={app.redirect_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800"
                  title="View job posting"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
                <button
                  onClick={() => handleRemove(app.id)}
                  disabled={removingId === app.id}
                  className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 disabled:opacity-50"
                  title="Remove"
                >
                  {removingId === app.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

