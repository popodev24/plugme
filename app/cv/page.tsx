'use client';

import React, { useState } from 'react';
import {
  FileText,
  UploadCloud,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Zap,
  ArrowRight,
  Trash2
} from 'lucide-react';

export default function MyCvPage() {
  const [cvFile, setCvFile] = useState<{ name: string; size: string } | null>({
    name: "Itumeleng's CV.pdf",
    size: "1.2 MB",
  });

  const sections = [
    { name: 'Contact & Details', percent: 100, note: 'Complete' },
    { name: 'Work Experience', percent: 100, note: 'Complete' },
    { name: 'Skills & Tech Stack', percent: 60, note: 'Requirement short: add 2 more core technical skills to boost match score.' },
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCvFile({
        name: file.name,
        size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
      });
    }
  };

  const handleRemoveCv = () => {
    setCvFile(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#07090C] via-[#0A0E14] to-[#07090C] text-slate-100 font-sans pb-12">
      <header className="h-14 border-b border-slate-800/60 px-4 lg:px-8 flex items-center justify-between sticky top-0 bg-[#07090C]/90 backdrop-blur z-30">
        <h1 className="text-base font-semibold">My CV</h1>
        <div className="h-8 w-8 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-xs font-bold text-rose-500">
          MP
        </div>
      </header>

      <main className="px-4 lg:px-8 py-6 max-w-4xl mx-auto space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          {/* Card 1: CV Status / Upload / Replace / Remove */}
          <div className="bg-[#0B0E14]/80 border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between min-h-[220px] shadow-md">
            <div className="space-y-3">
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 w-fit">
                <FileText className="h-5 w-5" />
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-100 truncate">
                  {cvFile ? cvFile.name : 'No CV Uploaded'}
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {cvFile
                    ? `${cvFile.size} · Used to calculate job matches & AI revamps`
                    : 'Upload your CV in PDF or DOCX format to get started.'}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800/60 flex items-center gap-2">
              {cvFile ? (
                <>
                  <label className="cursor-pointer flex-1 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 border border-slate-800">
                    <RefreshCw className="h-3.5 w-3.5 text-rose-400" />
                    <span>Replace CV</span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>

                  <button
                    onClick={handleRemoveCv}
                    className="py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 border border-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                </>
              ) : (
                <label className="cursor-pointer w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 shadow-lg shadow-rose-600/20">
                  <UploadCloud className="h-4 w-4" />
                  <span>Upload CV</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>

          {/* Card 2: CV Completeness */}
          <div className="bg-[#0B0E14]/80 border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between min-h-[220px] shadow-md">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">CV Completeness</h3>
                <span className="text-[11px] font-semibold text-rose-400 bg-rose-500/10 px-2.5 py-0.5 rounded-full border border-rose-500/20">
                  {cvFile ? '86% Overall' : '0% Overall'}
                </span>
              </div>

              <div className="space-y-3">
                {sections.map((sec, i) => {
                  const currentPercent = cvFile ? sec.percent : 0;
                  return (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-medium text-slate-300">{sec.name}</span>
                        <span className={currentPercent === 100 ? 'text-rose-400 font-semibold' : 'text-amber-400 font-semibold'}>
                          {currentPercent}%
                        </span>
                      </div>

                      <div className="h-1.5 w-full bg-[#05070A] rounded-full overflow-hidden border border-slate-800">
                        <div
                          className={`h-full transition-all duration-500 rounded-full ${
                            currentPercent === 100 ? 'bg-rose-500' : 'bg-amber-400'
                          }`}
                          style={{ width: `${currentPercent}%` }}
                        />
                      </div>

                      {cvFile && currentPercent < 100 && (
                        <p className="text-[10px] text-amber-400/90 leading-tight flex items-start gap-1 pt-0.5">
                          <AlertCircle className="h-3 w-3 shrink-0 mt-0.5" />
                          <span>{sec.note}</span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="text-[10px] text-slate-500 mt-2">
              Complete all sections to maximize your AI match accuracy.
            </p>
          </div>
        </div>

        {/* Card 3: AI Banner */}
        <div className="bg-gradient-to-r from-[#0E131A] via-[#0B0F15] to-[#0E131A] border border-slate-800/80 rounded-2xl p-5 md:p-6 space-y-4 shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[11px] font-semibold">
                <Sparkles className="h-3 w-3" />
                <span>PlugMe Premium Engine</span>
              </div>

              <h2 className="text-lg md:text-xl font-bold text-slate-100">
                Use our premium AI feature to make things easy for you
              </h2>

              <p className="text-xs text-slate-400 leading-relaxed">
                Unlock automated CV revamping tailored to job descriptions, AI vector keyword matching, and targeted job searches with one click.
              </p>
            </div>

            <button className="shrink-0 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white px-5 py-3 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg shadow-rose-600/20">
              <Zap className="h-4 w-4" />
              <span>Revamp with AI</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
