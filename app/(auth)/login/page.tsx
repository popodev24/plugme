'use client';
import PasswordInput from '@/components/PasswordInput';

import { createBrowserClient } from '@supabase/ssr';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Sparkles } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (loginError) {
      if (loginError.message.includes('Email not confirmed')) {
        setError('Please check your email inbox and click the confirmation link before logging in.');
      } else {
        setError(loginError.message);
      }
    } else {
      router.push('/dashboard');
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
          <h2 className="mb-1 text-xl font-bold text-white">Welcome back</h2>
          <p className="mb-5 text-sm text-slate-400">Log in to continue your job search.</p>

          {error && (
            <div className="mb-4 rounded-xl bg-red-950/40 border border-red-800/60 p-3 text-sm text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-3">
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
            <Link href="/forgot-password" className="block text-right text-sm text-rose-400">Forgot password?</Link>
            <button
              type="submit"
              className="w-full rounded-xl bg-rose-600 hover:bg-rose-700 p-2.5 font-semibold text-sm text-white transition-colors shadow-lg shadow-rose-900/30"
            >
              Log In
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-400">
            Don&apos;t have an account?{' '}
            <Link href="/signup" className="font-semibold text-rose-400 hover:text-rose-300">
              Sign up here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
