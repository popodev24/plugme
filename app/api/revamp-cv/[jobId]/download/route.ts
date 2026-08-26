import { NextResponse } from 'next/server';
import { createAuthServerClient } from '@/lib/auth/supabase-server';
import { createServerAdminClient } from '@/lib/db/supabase-server';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await params;

    const authSupabase = await createAuthServerClient();
    const {
      data: { user },
      error: userError,
    } = await authSupabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { success: false, message: 'You must be signed in.' },
        { status: 401 }
      );
    }

    const supabase = createServerAdminClient();

    const { data: updated, error: updateError } = await supabase
      .from('cv_revamps')
      .update({ downloaded_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .eq('vacancy_id', jobId)
      .select('id, downloaded_at')
      .maybeSingle();

    if (updateError) {
      console.error('[revamp-cv/download] update failed:', updateError.message);
      return NextResponse.json(
        { success: false, message: 'Could not record download.' },
        { status: 500 }
      );
    }

    if (!updated) {
      return NextResponse.json(
        { success: false, message: 'No revamp found for this vacancy to mark as downloaded.' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, downloadedAt: updated.downloaded_at },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unexpected error marking CV as downloaded.';
    console.error('Unhandled /api/revamp-cv/[jobId]/download error:', message);
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
