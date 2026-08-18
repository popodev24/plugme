import { NextResponse } from 'next/server';
import { createAuthServerClient } from '@/lib/auth/supabase-server';

export async function POST() {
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

  // Get the file path first so we can also clean up storage
  const { data: masterCv } = await supabase
    .from('master_cvs')
    .select('file_path')
    .eq('user_id', user.id)
    .single();

  // Delete candidate_profiles row (if it exists)
  const { error: profileDeleteError } = await supabase
    .from('candidate_profiles')
    .delete()
    .eq('user_id', user.id);

  if (profileDeleteError) {
    console.warn('Failed to delete candidate_profiles:', profileDeleteError.message);
  }

  // Delete master_cvs row
  const { error: cvDeleteError } = await supabase
    .from('master_cvs')
    .delete()
    .eq('user_id', user.id);

  if (cvDeleteError) {
    return NextResponse.json(
      { success: false, error: `Failed to remove CV record: ${cvDeleteError.message}` },
      { status: 500 }
    );
  }

  // Best-effort: remove the actual file from storage too
  if (masterCv?.file_path) {
    const { error: storageError } = await supabase.storage
      .from('cv_uploads')
      .remove([masterCv.file_path]);

    if (storageError) {
      console.warn('Failed to remove CV file from storage:', storageError.message);
    }
  }

  return NextResponse.json({ success: true, message: 'CV and profile removed successfully.' });
}
