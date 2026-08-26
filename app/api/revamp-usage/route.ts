import { NextResponse } from 'next/server';
import { createAuthServerClient } from '@/lib/auth/supabase-server';
import { createServerAdminClient } from '@/lib/db/supabase-server';
import { getDeviceIdFromRequest, hashIp, getClientIp } from '@/lib/abuse/device-tracking';

export const dynamic = 'force-dynamic';

const FREE_REVAMP_LIMIT = 3;

export async function GET(request: Request) {
  try {
    const { deviceId } = getDeviceIdFromRequest(request);
    const ipHash = hashIp(getClientIp(request));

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

    const { count: used, error: quotaError } = await supabase
      .from('device_revamp_quota')
      .select('id', { count: 'exact', head: true })
      .or(`device_id.eq.${deviceId},ip_hash.eq.${ipHash},user_id.eq.${user.id}`);

    if (quotaError) {
      console.error('[revamp-usage] quota count failed:', quotaError.message);
    }

    const { data: revamps, error: revampsError } = await supabase
      .from('cv_revamps')
      .select('vacancy_id, downloaded_at')
      .eq('user_id', user.id);

    if (revampsError) {
      console.error('[revamp-usage] revamps lookup failed:', revampsError.message);
    }

    const revampedVacancyIds = (revamps ?? []).map((r) => r.vacancy_id);
    const downloadedVacancyIds = (revamps ?? [])
      .filter((r) => r.downloaded_at)
      .map((r) => r.vacancy_id);

    const usedCount = used ?? 0;

    return NextResponse.json(
      {
        success: true,
        used: usedCount,
        limit: FREE_REVAMP_LIMIT,
        remaining: Math.max(0, FREE_REVAMP_LIMIT - usedCount),
        revampedVacancyIds,
        downloadedVacancyIds,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unexpected error fetching revamp usage.';
    console.error('Unhandled /api/revamp-usage error:', message);
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
