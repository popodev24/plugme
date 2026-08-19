import { NextResponse } from 'next/server';
import { createAuthServerClient } from '@/lib/auth/supabase-server';
import { calculateProfileCompletion, buildProfileChecklist } from '@/lib/profile-utils';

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

  const { data: masterCV } = await supabase
    .from('master_cvs')
    .select('*')
    .eq('user_id', user.id)
    .single();

  const { data: candidateProfile } = await supabase
    .from('candidate_profiles')
    .select('*')
    .eq('user_id', user.id)
    .single();

  const completion = calculateProfileCompletion(candidateProfile ?? null, masterCV ?? null);
  const checklist = buildProfileChecklist(candidateProfile ?? null, masterCV ?? null);

  return NextResponse.json({
    success: true,
    profile: candidateProfile ?? null,
    masterCV: masterCV ?? null,
    completion,
    checklist,
  });
}

export async function PATCH(request: Request) {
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
  const { summary, skills, experience, education, certifications } = body;

  const { data, error } = await supabase
    .from('candidate_profiles')
    .upsert(
      {
        user_id: user.id,
        summary: typeof summary === 'string' ? summary : null,
        skills: Array.isArray(skills) ? skills : [],
        experience: Array.isArray(experience) ? experience : [],
        education: Array.isArray(education) ? education : [],
        certifications: Array.isArray(certifications) ? certifications : [],
      },
      { onConflict: 'user_id' }
    )
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { success: false, error: `Failed to save profile: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true, profile: data });
}
