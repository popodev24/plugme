'use client';

import React, { useEffect, useState } from 'react';
import { X, Sparkles, Loader2, ArrowRight, Download, Lock } from 'lucide-react';
import { pdf } from '@react-pdf/renderer';
import { RevampedCvPdf, StructuredCv } from '@/components/cv/RevampedCvPdf';

interface CVSection {
  summary: string;
  skills: string[];
  experience: any[];
  education: any[];
  certifications?: string[];
}

interface CandidateInfo {
  fullName: string;
  email: string;
}

interface RevampData {
  id: string;
  originalScore: number;
  revampedScore: number;
  changesExplanation: string;
  original: CVSection;
  revamped: CVSection;
}

interface RevampModalProps {
  jobId: string;
  jobTitle: string;
  company: string;
  onClose: () => void;
  onDownloaded?: () => void;
}

function scoreColor(score: number) {
  if (score >= 80) return 'text-emerald-400';
  if (score >= 60) return 'text-amber-400';
  if (score >= 40) return 'text-orange-400';
  return 'text-slate-400';
}

export const RevampModal: React.FC<RevampModalProps> = ({ jobId, jobTitle, company, onClose, onDownloaded }) => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<RevampData | null>(null);
  const [candidate, setCandidate] = useState<CandidateInfo | null>(null);
  const [alreadyDownloaded, setAlreadyDownloaded] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    async function runRevamp() {
      try {
        setLoading(true);
        setErrorMessage(null);
        setQuotaExceeded(false);

        const res = await fetch(`/api/revamp-cv/${jobId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        });

        const json = await res.json();

        if (res.status === 403 && json.quotaExceeded) {
          setQuotaExceeded(true);
          setErrorMessage(json.message || 'You have used all your free AI CV revamps.');
          return;
        }

        if (!res.ok || !json.success) {
          throw new Error(json?.message || `Server error (${res.status})`);
        }

        setData(json.revamp);
        setCandidate(json.candidate ?? null);
        setAlreadyDownloaded(Boolean(json.downloaded));
      } catch (err: any) {
        console.error('Revamp failed:', err);
        setErrorMessage(err.message || 'Could not generate your revamped CV.');
      } finally {
        setLoading(false);
      }
    }
    runRevamp();
  }, [jobId]);

  const addedSkills = data
    ? data.revamped.skills.filter((s) => !data.original.skills.includes(s))
    : [];

  async function handleDownload() {
    if (!data) return;
    setDownloading(true);
    setDownloadError(null);
    try {
      const cv: StructuredCv = {
        fullName: candidate?.fullName || 'Candidate',
        email: candidate?.email || undefined,
        summary: data.revamped.summary,
        skills: data.revamped.skills,
        experience: data.revamped.experience as StructuredCv['experience'],
        education: data.revamped.education as StructuredCv['education'],
        certifications: data.revamped.certifications,
      };

      const blob = await pdf(<RevampedCvPdf cv={cv} />).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safeName = (cv.fullName || 'CV').replace(/\s+/g, '_');
      const safeJob = jobTitle.replace(/\s+/g, '_');
      a.href = url;
      a.download = `${safeName}_CV_${safeJob}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      await fetch(`/api/revamp-cv/${jobId}/download`, { method: 'POST' });
      setAlreadyDownloaded(true);
      onDownloaded?.();
    } catch (err: any) {
      console.error('CV PDF download failed:', err);
      setDownloadError('Could not generate the PDF. Please try again.');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl w-full max-w-2xl text-zinc-100 shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between p-6 border-b border-zinc-800 bg-zinc-900/50">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-400" />
              AI Revamp Preview
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Tailored for {jobTitle}{company && company !== 'Unknown Company' ? ` at ${company}` : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
              <p className="text-sm text-zinc-400">Rewriting your CV for this role...</p>
              <p className="text-xs text-zinc-600">This can take up to 15-20 seconds</p>
            </div>
          ) : quotaExceeded ? (
            <div className="flex flex-col items-center justify-center py-10 space-y-3 text-center">
              <Lock className="w-8 h-8 text-amber-400" />
              <p className="text-sm text-zinc-200 font-medium">You're out of free AI Revamps</p>
              <p className="text-xs text-zinc-500 max-w-sm">{errorMessage}</p>
            </div>
          ) : errorMessage ? (
            <div className="p-4 bg-red-950/40 border border-red-800/60 rounded-lg text-red-300 text-sm text-center">
              {errorMessage}
            </div>
          ) : data ? (
            <>
              {/* Score comparison */}
              <div className="bg-zinc-950/60 p-4 rounded-lg border border-zinc-800/80 flex items-center justify-center gap-4">
                <div className="text-center">
                  <div className="text-xs text-zinc-500 uppercase tracking-wide mb-1">Before</div>
                  <div className={`text-3xl font-bold font-mono ${scoreColor(data.originalScore)}`}>
                    {data.originalScore}%
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-zinc-600" />
                <div className="text-center">
                  <div className="text-xs text-zinc-500 uppercase tracking-wide mb-1">After</div>
                  <div className={`text-3xl font-bold font-mono ${scoreColor(data.revampedScore)}`}>
                    {data.revampedScore}%
                  </div>
                </div>
              </div>

              {/* What changed */}
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-zinc-300">What changed</h4>
                <p className="text-sm text-zinc-300 bg-zinc-800/40 p-3 rounded-lg border border-zinc-800">
                  {data.changesExplanation}
                </p>
              </div>

              {/* Summary before/after */}
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-zinc-300">Summary</h4>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="bg-zinc-950/40 p-3 rounded-lg border border-zinc-800/60">
                    <div className="text-[10px] text-zinc-500 uppercase mb-1">Original</div>
                    <p className="text-xs text-zinc-400">{data.original.summary}</p>
                  </div>
                  <div className="bg-emerald-950/20 p-3 rounded-lg border border-emerald-900/40">
                    <div className="text-[10px] text-emerald-500 uppercase mb-1">Revamped</div>
                    <p className="text-xs text-zinc-200">{data.revamped.summary}</p>
                  </div>
                </div>
              </div>

              {/* Skills */}
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-zinc-300">Skills</h4>
                <div className="flex flex-wrap gap-1.5">
                  {data.revamped.skills.map((skill, idx) => (
                    <span
                      key={idx}
                      className={`text-[11px] px-2 py-1 rounded-full border ${
                        addedSkills.includes(skill)
                          ? 'bg-emerald-950/30 border-emerald-800/60 text-emerald-300'
                          : 'bg-zinc-800/60 border-zinc-700/60 text-zinc-300'
                      }`}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
                {addedSkills.length > 0 && (
                  <p className="text-[11px] text-zinc-500">Highlighted skills were surfaced or reworded for this role.</p>
                )}
              </div>

              {alreadyDownloaded && (
                <p className="text-[11px] text-emerald-500 flex items-center gap-1.5">
                  <Download className="w-3 h-3" /> Already downloaded for this job — you can download again anytime.
                </p>
              )}

              {downloadError && (
                <div className="p-3 bg-red-950/40 border border-red-800/60 rounded-lg text-red-300 text-xs text-center">
                  {downloadError}
                </div>
              )}
            </>
          ) : null}
        </div>

        <div className="p-6 border-t border-zinc-800 bg-zinc-900/50 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg transition"
          >
            Close
          </button>
          {data && (
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="px-4 py-2 text-xs font-medium bg-blue-600 hover:bg-blue-500 disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-lg transition flex items-center gap-2"
            >
              {downloading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Preparing PDF...
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  Download CV
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
