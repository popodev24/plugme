import { NextResponse } from 'next/server';
import { createAuthServerClient } from '@/lib/auth/supabase-server';

export async function POST(request: Request) {
  const supabase = await createAuthServerClient();
  await supabase.auth.signOut();

  const { origin } = new URL(request.url);
  return NextResponse.redirect(`${origin}/login`, { status: 302 });
}