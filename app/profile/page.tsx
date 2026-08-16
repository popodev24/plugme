'use client';

import React, { useState } from 'react';
import { User, Mail, Phone, Briefcase, MapPin, DollarSign, Sparkles, Save, CheckCircle2 } from 'lucide-react';

export default function ProfilePage() {
  const [formData, setFormData] = useState({
    fullName: 'Itumeleng Mbele',
    email: 'itumeleng@example.com',
    phone: '+27 82 123 4567',
    targetRole: 'Software Engineer',
    preferredLocation: 'Johannesburg / Remote',
    expectedSalary: 'R45,000 / month',
  });

  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#07090C] via-[#0A0E14] to-[#07090C] text-slate-100 font-sans pb-12">
      <header className="h-14 border-b border-slate-800/60 px-4 lg:px-8 flex items-center justify-between sticky top-0 bg-[#07090C]/90 backdrop-blur z-30">
        <h1 className="text-base font-semibold">My Profile</h1>
        <div className="h-8 w-8 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-xs font-bold text-rose-500">
          MP
        </div>
      </header>

      <main className="px-4 lg:px-8 py-6 max-w-4xl mx-auto space-y-5">
        <form onSubmit={handleSave} className="space-y-5">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Card 1: Personal Details */}
            <div className="bg-[#0B0E14]/80 border border-slate-800/80 rounded-2xl p-5 space-y-4 shadow-md">
              <div className="flex items-center gap-2 border-b border-slate-800/80 pb-3">
                <User className="h-4 w-4 text-rose-400" />
                <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Personal Details
                </h2>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-[11px] font-medium text-slate-400 block mb-1">Full Name</label>
                  <div className="relative flex items-center">
                    <User className="h-3.5 w-3.5 absolute left-3 text-slate-500 pointer-events-none" />
                    <input
                      type="text"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      className="w-full bg-[#05070A] border border-slate-800 focus:border-rose-500/80 rounded-xl py-2 pl-9 pr-3 text-xs text-slate-100 focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-medium text-slate-400 block mb-1">Email Address</label>
                  <div className="relative flex items-center">
                    <Mail className="h-3.5 w-3.5 absolute left-3 text-slate-500 pointer-events-none" />
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full bg-[#05070A] border border-slate-800 focus:border-rose-500/80 rounded-xl py-2 pl-9 pr-3 text-xs text-slate-100 focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-medium text-slate-400 block mb-1">Phone Number</label>
                  <div className="relative flex items-center">
                    <Phone className="h-3.5 w-3.5 absolute left-3 text-slate-500 pointer-events-none" />
                    <input
                      type="text"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full bg-[#05070A] border border-slate-800 focus:border-rose-500/80 rounded-xl py-2 pl-9 pr-3 text-xs text-slate-100 focus:outline-none transition-colors"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Career Preferences */}
            <div className="bg-[#0B0E14]/80 border border-slate-800/80 rounded-2xl p-5 space-y-4 shadow-md">
              <div className="flex items-center gap-2 border-b border-slate-800/80 pb-3">
                <Briefcase className="h-4 w-4 text-rose-400" />
                <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Career Preferences
                </h2>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-[11px] font-medium text-slate-400 block mb-1">Target Job Title</label>
                  <div className="relative flex items-center">
                    <Briefcase className="h-3.5 w-3.5 absolute left-3 text-slate-500 pointer-events-none" />
                    <input
                      type="text"
                      value={formData.targetRole}
                      onChange={(e) => setFormData({ ...formData, targetRole: e.target.value })}
                      className="w-full bg-[#05070A] border border-slate-800 focus:border-rose-500/80 rounded-xl py-2 pl-9 pr-3 text-xs text-slate-100 focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-medium text-slate-400 block mb-1">Preferred Location</label>
                  <div className="relative flex items-center">
                    <MapPin className="h-3.5 w-3.5 absolute left-3 text-slate-500 pointer-events-none" />
                    <input
                      type="text"
                      value={formData.preferredLocation}
                      onChange={(e) => setFormData({ ...formData, preferredLocation: e.target.value })}
                      className="w-full bg-[#05070A] border border-slate-800 focus:border-rose-500/80 rounded-xl py-2 pl-9 pr-3 text-xs text-slate-100 focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-medium text-slate-400 block mb-1">Expected Monthly Salary</label>
                  <div className="relative flex items-center">
                    <DollarSign className="h-3.5 w-3.5 absolute left-3 text-slate-500 pointer-events-none" />
                    <input
                      type="text"
                      value={formData.expectedSalary}
                      onChange={(e) => setFormData({ ...formData, expectedSalary: e.target.value })}
                      className="w-full bg-[#05070A] border border-slate-800 focus:border-rose-500/80 rounded-xl py-2 pl-9 pr-3 text-xs text-slate-100 focus:outline-none transition-colors"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: AI Matching Status & Save Action */}
          <div className="bg-[#0B0E14]/60 border border-slate-800/80 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-md">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">AI Profile Readiness</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Your profile preferences are synced with the AI job matcher to prioritize accurate recommendations.
                </p>
              </div>
            </div>

            <button
              type="submit"
              className="w-full md:w-auto shrink-0 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg shadow-rose-600/20"
            >
              {saved ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-white" />
                  <span>Changes Saved!</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Save Profile</span>
                </>
              )}
            </button>
          </div>

        </form>
      </main>
    </div>
  );
}
