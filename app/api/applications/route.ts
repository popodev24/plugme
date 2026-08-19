import { NextResponse } from 'next/server';
import { createAuthServerClient } from '@/lib/auth/supabase-server';

export async function GET() {
  const supabase = await createAuthServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { success: false, error: 'Authentication required.' },
      { status: 401 }
    );
  }

  const { data, error } = await supabase
    .from('job_applications')
    .select('*')
    .eq('user_id', user.id)
    .order('applied_at', { ascending: false });

  if (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true, applications: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createAuthServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { success: false, error: 'Authentication required.' },
      { status: 401 }
    );
  }

  const body = await request.json();
  const { jobId, jobTitle, companyName, redirectUrl } = body;

  if (!jobTitle || !companyName || !redirectUrl) {
    return NextResponse.json(
      { success: false, error: 'jobTitle, companyName, and redirectUrl are required.' },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from('job_applications')
    .insert({
      user_id: user.id,
      job_id: jobId ?? null,
      job_title: jobTitle,
      company_name: companyName,
      redirect_url: redirectUrl,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true, application: data });
}
