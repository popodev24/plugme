'use client';

import PasswordInput from '@/components/PasswordInput';
import { createBrowserClient } from '@supabase/ssr';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    const { error } = await supabase.auth.updateUser({ password });
    if (error) setError(error.message);
    else router.push('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#07090C] text-slate-100 flex items-center justify-center p-6">
      <form onSubmit={handleSubmit} className="w-full max-w-md space-y-3 bg-[#0D121F] border border-slate-800 rounded-2xl p-6">
        <h2 className="text-xl font-bold">Choose a new password</h2>
        {error && <p className="text-sm text-red-300">{error}</p>}
        <PasswordInput required minLength={8} placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-xl border border-slate-800 bg-[#05070A] p-2.5 text-sm" />
        <button type="submit" className="w-full rounded-xl bg-rose-600 hover:bg-rose-700 p-2.5 font-semibold text-sm">Save password</button>
      </form>
    </div>
  );
}
