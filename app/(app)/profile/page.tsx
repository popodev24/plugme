'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Trash2, Save, CheckCircle2 } from 'lucide-react';

interface Experience {
  title: string;
  company: string;
  startDate?: string;
  endDate?: string;
  description: string;
}

interface Education {
  degree: string;
  institution: string;
  year?: string;
}

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [summary, setSummary] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [certificationsText, setCertificationsText] = useState('');
  const [experience, setExperience] = useState<Experience[]>([]);
  const [education, setEducation] = useState<Education[]>([]);
  const [completion, setCompletion] = useState(0);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/profile');
        const data = await res.json();
        if (data.success) {
          setSummary(data.profile?.summary ?? '');
          setSkillsText((data.profile?.skills ?? []).join(', '));
          setCertificationsText((data.profile?.certifications ?? []).join(', '));
          setExperience(data.profile?.experience ?? []);
          setEducation(data.profile?.education ?? []);
          setCompletion(data.completion ?? 0);
        }
      } catch {
        setErrorMessage('Could not load your profile. Try refreshing the page.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const addExperience = () => {
    setExperience([...experience, { title: '', company: '', startDate: '', endDate: '', description: '' }]);
  };

  const removeExperience = (index: number) => {
    setExperience(experience.filter((_, i) => i !== index));
  };

  const updateExperience = (index: number, field: keyof Experience, value: string) => {
    const next = [...experience];
    next[index] = { ...next[index], [field]: value };
    setExperience(next);
  };

  const addEducation = () => {
    setEducation([...education, { degree: '', institution: '', year: '' }]);
  };

  const removeEducation = (index: number) => {
    setEducation(education.filter((_, i) => i !== index));
  };

  const updateEducation = (index: number, field: keyof Education, value: string) => {
    const next = [...education];
    next[index] = { ...next[index], [field]: value };
    setEducation(next);
  };

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    setErrorMessage(null);

    try {
      const skills = skillsText.split(',').map((s) => s.trim()).filter(Boolean);
      const certifications = certificationsText.split(',').map((s) => s.trim()).filter(Boolean);

      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ summary, skills, experience, education, certifications }),
      });
      const data = await res.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to save profile.');
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 2500);

      const statusRes = await fetch('/api/profile');
      const statusData = await statusRes.json();
      if (statusData.success) {
        setCompletion(statusData.completion ?? 0);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#07090E] text-slate-100 flex items-center justify-center">
        <Loader2 className="h-6 w-6 text-rose-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 p-4 sm:p-6 space-y-6 max-w-4xl mx-auto pb-24">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">My Profile</h1>
          <p className="text-sm text-slate-400 mt-1">
            Keep this up to date so PlugMe can find the best matches for you.
          </p>
        </div>
        <span className="rounded-xl bg-slate-900 border border-slate-800 px-3 py-1.5 text-sm font-bold text-rose-400">
          {completion}% Complete
        </span>
      </div>

      {errorMessage && (
        <div className="bg-red-950/40 border border-red-800/60 rounded-xl p-3 text-sm text-red-300">
          {errorMessage}
        </div>
      )}

      <section className="bg-[#0D121F] border border-slate-800 rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-white">Professional Summary</h2>
        <textarea
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          rows={4}
          placeholder="A short summary of your experience and what you're looking for..."
          className="w-full rounded-xl bg-[#07090E] border border-slate-800 p-3 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-rose-600/60"
        />
      </section>

      <section className="bg-[#0D121F] border border-slate-800 rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-white">Skills</h2>
        <p className="text-xs text-slate-500">Separate each skill with a comma.</p>
        <input
          value={skillsText}
          onChange={(e) => setSkillsText(e.target.value)}
          placeholder="React, TypeScript, Node.js, SQL..."
          className="w-full rounded-xl bg-[#07090E] border border-slate-800 p-3 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-rose-600/60"
        />
      </section>

      <section className="bg-[#0D121F] border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Experience</h2>
          <button
            onClick={addExperience}
            className="flex items-center gap-1.5 text-xs font-semibold text-rose-400 hover:text-rose-300"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>

        {experience.length === 0 && (
          <p className="text-xs text-slate-500">No experience added yet.</p>
        )}

        <div className="space-y-4">
          {experience.map((exp, i) => (
            <div key={i} className="border border-slate-800 rounded-xl p-4 space-y-3 relative">
              <button
                onClick={() => removeExperience(i)}
                className="absolute top-3 right-3 text-slate-500 hover:text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={exp.title}
                  onChange={(e) => updateExperience(i, 'title', e.target.value)}
                  placeholder="Job title"
                  className="rounded-lg bg-[#07090E] border border-slate-800 p-2.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-rose-600/60"
                />
                <input
                  value={exp.company}
                  onChange={(e) => updateExperience(i, 'company', e.target.value)}
                  placeholder="Company"
                  className="rounded-lg bg-[#07090E] border border-slate-800 p-2.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-rose-600/60"
                />
                <input
                  value={exp.startDate ?? ''}
                  onChange={(e) => updateExperience(i, 'startDate', e.target.value)}
                  placeholder="Start date (e.g. Jan 2022)"
                  className="rounded-lg bg-[#07090E] border border-slate-800 p-2.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-rose-600/60"
                />
                <input
                  value={exp.endDate ?? ''}
                  onChange={(e) => updateExperience(i, 'endDate', e.target.value)}
                  placeholder="End date (or 'Present')"
                  className="rounded-lg bg-[#07090E] border border-slate-800 p-2.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-rose-600/60"
                />
              </div>
              <textarea
                value={exp.description}
                onChange={(e) => updateExperience(i, 'description', e.target.value)}
                rows={2}
                placeholder="What did you do in this role?"
                className="w-full rounded-lg bg-[#07090E] border border-slate-800 p-2.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-rose-600/60"
              />
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#0D121F] border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Education</h2>
          <button
            onClick={addEducation}
            className="flex items-center gap-1.5 text-xs font-semibold text-rose-400 hover:text-rose-300"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>

        {education.length === 0 && (
          <p className="text-xs text-slate-500">No education added yet.</p>
        )}

        <div className="space-y-4">
          {education.map((edu, i) => (
            <div key={i} className="border border-slate-800 rounded-xl p-4 space-y-3 relative">
              <button
                onClick={() => removeEducation(i)}
                className="absolute top-3 right-3 text-slate-500 hover:text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={edu.degree}
                  onChange={(e) => updateEducation(i, 'degree', e.target.value)}
                  placeholder="Degree / Qualification"
                  className="rounded-lg bg-[#07090E] border border-slate-800 p-2.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-rose-600/60"
                />
                <input
                  value={edu.institution}
                  onChange={(e) => updateEducation(i, 'institution', e.target.value)}
                  placeholder="Institution"
                  className="rounded-lg bg-[#07090E] border border-slate-800 p-2.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-rose-600/60"
                />
                <input
                  value={edu.year ?? ''}
                  onChange={(e) => updateEducation(i, 'year', e.target.value)}
                  placeholder="Year completed"
                  className="rounded-lg bg-[#07090E] border border-slate-800 p-2.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-rose-600/60 sm:col-span-2"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#0D121F] border border-slate-800 rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-white">Certifications</h2>
        <p className="text-xs text-slate-500">Separate each certification with a comma.</p>
        <input
          value={certificationsText}
          onChange={(e) => setCertificationsText(e.target.value)}
          placeholder="AWS Certified Developer, Google Data Analytics..."
          className="w-full rounded-xl bg-[#07090E] border border-slate-800 p-3 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-rose-600/60"
        />
      </section>

      <div className="fixed bottom-0 left-0 right-0 md:left-64 bg-[#07090E]/95 backdrop-blur border-t border-slate-800 p-4 flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-900/30 transition-all"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : saved ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>{saving ? 'Saving...' : saved ? 'Saved' : 'Save Profile'}</span>
        </button>
      </div>
    </div>
  );
}
