'use client';

import { createBrowserClient } from '@supabase/ssr';
import Link from 'next/link';
import { useState } from 'react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setMessage(error ? error.message : 'If that email has an account, a reset link is on its way. Check spam too.');
  };

  return (
    <div className="min-h-screen bg-[#07090C] text-slate-100 flex items-center justify-center p-6">
      <form onSubmit={handleSubmit} className="w-full max-w-md space-y-3 bg-[#0D121F] border border-slate-800 rounded-2xl p-6">
        <h2 className="text-xl font-bold">Forgot your password?</h2>
        {message && <p className="text-sm text-slate-300">{message}</p>}
        <input type="email" required placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-xl border border-slate-800 bg-[#05070A] p-2.5 text-sm" />
        <button type="submit" className="w-full rounded-xl bg-rose-600 hover:bg-rose-700 p-2.5 font-semibold text-sm">Send reset link</button>
        <Link href="/login" className="block text-center text-sm text-rose-400">Back to log in</Link>
      </form>
    </div>
  );
}
