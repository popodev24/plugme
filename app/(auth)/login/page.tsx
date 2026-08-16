'use client';

import { createBrowserClient } from '@supabase/ssr';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function LoginPage() {
  // 🔍 Temporary checks for environment variables:
  console.log('SUPABASE URL:', process.env.NEXT_PUBLIC_SUPABASE_URL);
  console.log('SUPABASE KEY EXISTS?:', !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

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
    <div className="mx-auto max-w-md p-6">
      <h2 className="mb-4 text-2xl font-bold text-slate-900">Log In</h2>

      {error && (
        <div className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-4">
        <input
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full rounded border p-2 text-slate-900"
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="w-full rounded border p-2 text-slate-900"
        />
        <button
          type="submit"
          className="w-full rounded bg-orange-600 p-2 font-semibold text-white hover:bg-orange-700"
        >
          Log In
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        Don't have an account?{' '}
        <Link href="/signup" className="font-semibold text-orange-600 hover:underline">
          Sign up here
        </Link>
      </p>
    </div>
  );
}