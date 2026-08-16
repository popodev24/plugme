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

  const { data: masterCv, error: cvError } = await supabase
    .from('master_cvs')
    .select('file_name, is_parsed, updated_at')
    .eq('user_id', user.id)
    .single();

  if (cvError || !masterCv) {
    return NextResponse.json(
      { success: true, hasCv: false },
      { status: 200 }
    );
  }

  // If not parsed yet, no point checking candidate_profiles completeness
  if (!masterCv.is_parsed) {
    return NextResponse.json(
      {
        success: true,
        hasCv: true,
        fileName: masterCv.file_name,
        isParsed: false,
        missingSections: [],
      },
      { status: 200 }
    );
  }

  const { data: profile, error: profileError } = await supabase
    .from('candidate_profiles')
    .select('skills, experience, education')
    .eq('user_id', user.id)
    .single();

  const missingSections: string[] = [];

  if (!profileError && profile) {
    if (!profile.skills || profile.skills.length === 0) missingSections.push('Skills');
    if (!profile.experience || profile.experience.length === 0) missingSections.push('Experience');
    if (!profile.education || profile.education.length === 0) missingSections.push('Education');
  }

  return NextResponse.json(
    {
      success: true,
      hasCv: true,
      fileName: masterCv.file_name,
      isParsed: true,
      missingSections,
    },
    { status: 200 }
  );
}
