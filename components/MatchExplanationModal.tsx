'use client';

import React, { useEffect, useState } from 'react';
import { X, Info, CheckCircle2, AlertCircle, XCircle, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

export interface ScoreBreakdown {
  scoringMethod: string;
  semanticScore: number;
  keywordOverlap?: number;
  technicalOverlap?: number;
  matchingTechnicalTerms?: string[];
  overlapCount?: number;
  isTechnicalJob: boolean;
  isAdminJob: boolean;
  candidateHasTechnicalBackground: boolean;
  candidateHasAdminBackground: boolean;
}

export interface Job {
  id: string;
  title: string;
  company: string;
  matchScore: number;
  scoreBreakdown?: ScoreBreakdown;
}

interface ExplanationResponse {
  overallExplanation: string;
  scoreReason: string;
  strongMatches: string[];
  partialMatches: string[];
  missingAreas: string[];
  skillsAssessment: 'strong' | 'partial' | 'weak';
  experienceAssessment: 'strong' | 'partial' | 'weak';
  educationAssessment: 'strong' | 'partial' | 'weak';
}

interface MatchExplanationModalProps {
  job: Job;
  onClose: () => void;
  onApplyOriginal?: (job: Job) => void;
}

function strengthLabel(value: number): { label: string; color: string } {
  if (value >= 70) return { label: 'Strong', color: 'bg-emerald-500' };
  if (value >= 40) return { label: 'Moderate', color: 'bg-amber-500' };
  return { label: 'Limited', color: 'bg-slate-500' };
}

export const MatchExplanationModal: React.FC<MatchExplanationModalProps> = ({
  job,
  onClose,
  onApplyOriginal,
}) => {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ExplanationResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    async function fetchExplanation() {
      try {
        setLoading(true);
        setErrorMessage(null);

        const res = await fetch(`/api/match-jobs/${job.id}/explanation`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
          prompt: `Explain match breakdown for ${job.title} at ${job.company} with score ${job.matchScore}%`,
            matchScore: job.matchScore,
            scoreBreakdown: job.scoreBreakdown,
          }),
        });

        const rawText = await res.text();
        const json = rawText ? JSON.parse(rawText) : null;

        if (!res.ok) {
          throw new Error(json?.error || `Server error (${res.status})`);
        }

        if (json) {
          setData(json);
        } else {
          throw new Error('Received empty response from server.');
        }
      } catch (err: any) {
        console.error('Failed to fetch explanation:', err);
        setErrorMessage(err.message || 'An unexpected error occurred.');
      } finally {
        setLoading(false);
      }
    }
    fetchExplanation();
  }, [job]);

  const bd = job.scoreBreakdown;

  const roleRelevance = bd?.semanticScore !== undefined ? strengthLabel(bd.semanticScore) : null;
  const skillsRelevance =
    bd?.keywordOverlap !== undefined ? strengthLabel(bd.keywordOverlap) : null;
  const technicalFit =
    bd?.technicalOverlap !== undefined ? strengthLabel(bd.technicalOverlap) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl w-full max-w-2xl text-zinc-100 shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between p-6 border-b border-zinc-800 bg-zinc-900/50">
          <div>
            <h2 className="text-2xl font-bold text-white">Why {job.matchScore}%?</h2>
            <p className="text-xs text-zinc-400 mt-1">   AI Match Explanation for {job.title}{job.company && job.company !== 'Unknown Company' ? ` at ${job.company}` : ''}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          <div className="space-y-4 bg-zinc-950/60 p-4 rounded-lg border border-zinc-800/80">
            <h3 className="text-sm font-semibold text-zinc-300 uppercase tracking-wider">
              How your score was formed
            </h3>

            {bd?.isTechnicalJob && !bd?.candidateHasTechnicalBackground ? (
              <div className="p-3 bg-red-950/30 border border-red-900/50 rounded-lg text-red-300 text-sm">
                <span className="font-semibold">Career alignment:</span> Your profile doesn't yet show a technical background typically expected for this role.
              </div>
            ) : null}

            {roleRelevance && (
              <div>
                <div className="flex justify-between text-xs mb-1 text-zinc-400">
                  <span>Role relevance</span>
                  <span className="font-medium text-zinc-200">{roleRelevance.label}</span>
                </div>
                <div className="w-full bg-zinc-800 rounded-full h-2">
                  <div
                    className={`${roleRelevance.color} h-2 rounded-full`}
                    style={{ width: `${Math.min(100, Math.max(8, bd!.semanticScore))}%` }}
                  />
                </div>
              </div>
            )}

            {skillsRelevance && (
              <div>
                <div className="flex justify-between text-xs mb-1 text-zinc-400">
                  <span>Skills relevance</span>
                  <span className="font-medium text-zinc-200">{skillsRelevance.label}</span>
                </div>
                <div className="w-full bg-zinc-800 rounded-full h-2">
                  <div
                    className={`${skillsRelevance.color} h-2 rounded-full`}
                    style={{ width: `${Math.min(100, Math.max(8, bd!.keywordOverlap!))}%` }}
                  />
                </div>
              </div>
            )}

            {technicalFit && (
              <div>
                <div className="flex justify-between text-xs mb-1 text-zinc-400">
                  <span>Technical fit</span>
                  <span className="font-medium text-zinc-200">{technicalFit.label}</span>
                </div>
                <div className="w-full bg-zinc-800 rounded-full h-2">
                  <div
                    className={`${technicalFit.color} h-2 rounded-full`}
                    style={{ width: `${Math.min(100, Math.max(8, bd!.technicalOverlap!))}%` }}
                  />
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-zinc-800/60 flex justify-between items-center text-sm">
              <span className="font-medium text-zinc-300">Final PlugMe match</span>
              <span className="text-lg font-bold text-white font-mono">{job.matchScore}%</span>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-8 space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
              <p className="text-sm text-zinc-400">Analyzing job alignment...</p>
            </div>
          ) : errorMessage ? (
            <div className="p-4 bg-red-950/40 border border-red-800/60 rounded-lg text-red-300 text-sm text-center">
              {errorMessage}
            </div>
          ) : data ? (
            <>
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-zinc-300 flex items-center gap-2">
                  <Info className="w-4 h-4 text-blue-400" />
                  Why this score
                </h4>
                <p className="text-sm text-zinc-300 bg-zinc-800/40 p-3 rounded-lg border border-zinc-800">
                  {data.scoreReason}
                </p>
              </div>

              {data.strongMatches?.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-emerald-400 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    Strong Matches
                  </h4>
                  <ul className="space-y-1">
                    {data.strongMatches.map((item, idx) => (
                      <li key={idx} className="text-xs text-zinc-300 flex items-start gap-2">
                        <span className="text-emerald-500">✓</span> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {data.partialMatches?.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-amber-400 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    Partial Matches
                  </h4>
                  <ul className="space-y-1">
                    {data.partialMatches.map((item, idx) => (
                      <li key={idx} className="text-xs text-zinc-300 flex items-start gap-2">
                        <span className="text-amber-500">•</span> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {data.missingAreas?.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-rose-400 flex items-center gap-2">
                    <XCircle className="w-4 h-4" />
                    Missing / Weak Areas
                  </h4>
                  <ul className="space-y-1">
                    {data.missingAreas.map((item, idx) => (
                      <li key={idx} className="text-xs text-zinc-300 flex items-start gap-2">
                        <span className="text-rose-500">×</span> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : null}
        </div>

        <div className="p-6 border-t border-zinc-800 bg-zinc-900/50 flex flex-col sm:flex-row gap-3 justify-end">
          <button
            onClick={() => onApplyOriginal?.(job)}
            className="px-4 py-2 text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg transition"
          >
            View & Apply on Their Site
          </button>
          <button
            onClick={() => router.push('/cv')}
            className="px-4 py-2 text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg transition"
          >
            Revamp Manually
          </button>
          <button
            onClick={() => alert('AI Revamp placeholder mode')}
            className="px-4 py-2 text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition"
          >
            Revamp with AI
          </button>
        </div>
      </div>
    </div>
  );
};



