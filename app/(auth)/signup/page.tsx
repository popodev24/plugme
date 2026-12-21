'use client';
import PasswordInput from '@/components/PasswordInput';

import { createBrowserClient } from '@supabase/ssr';
import Link from 'next/link';
import { useState } from 'react';
import { Sparkles } from 'lucide-react';

export default function SignUpPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: {
          full_name: fullName.trim(),
        },
      },
    });

    setLoading(false);

    if (signUpError) {
      setError(signUpError.message);
    } else {
      setMessage('Check your email inbox for a confirmation link to complete registration!');
    }
  };

  return (
    <div className="min-h-screen bg-[#07090C] text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-2.5 justify-center mb-8">
          <div className="h-9 w-9 rounded-lg bg-rose-600 flex items-center justify-center shadow-lg shadow-rose-600/20">
            <Sparkles className="h-4.5 w-4.5 text-white fill-white" />
          </div>
          <span className="font-bold text-xl text-slate-100 tracking-tight">PlugMe</span>
        </div>

        <div className="bg-[#0D121F] border border-slate-800 rounded-2xl p-6 shadow-xl">
          <h2 className="mb-1 text-xl font-bold text-white">Create your account</h2>
          <p className="mb-5 text-sm text-slate-400">Start matching with AI-powered job opportunities.</p>

          {error && (
            <div className="mb-4 rounded-xl bg-red-950/40 border border-red-800/60 p-3 text-sm text-red-300">
              {error}
            </div>
          )}

          {message && (
            <div className="mb-4 rounded-xl bg-emerald-950/40 border border-emerald-800/60 p-3 text-sm text-emerald-300">
              {message}
            </div>
          )}

          <form onSubmit={handleSignUp} className="space-y-3">
            <input
              type="text"
              placeholder="Full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-800 bg-[#05070A] p-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-rose-500/60 transition-colors"
            />
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-800 bg-[#05070A] p-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-rose-500/60 transition-colors"
            />
            <PasswordInput
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-800 bg-[#05070A] p-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-rose-500/60 transition-colors"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-rose-600 hover:bg-rose-700 p-2.5 font-semibold text-sm text-white transition-colors shadow-lg shadow-rose-900/30 disabled:opacity-50"
            >
              {loading ? 'Creating Account...' : 'Sign Up'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-400">
            Already have an account?{' '}
            <Link href="/login" className="font-semibold text-rose-400 hover:text-rose-300">
              Log in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
