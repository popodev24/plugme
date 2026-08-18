import { NextRequest, NextResponse } from 'next/server';
import { AdzunaProvider } from '@/lib/jobs/providers/adzuna';
import { GeminiService } from '@/lib/ai/gemini';
import { syncJobs } from '@/lib/jobs/sync';

export const dynamic = 'force-dynamic';

const JOB_CATEGORIES: string[] = [
  'developer',
  'retail',
  'engineering',
  'teacher',
  'administrator',
  'sales',
  'customer service',
  'healthcare',
  'hospitality',
  'finance',
  'accounting',
  'logistics',
  'marketing',
  'construction',
  'graduate',
];

export async function GET(req: NextRequest) {
  // Protect this endpoint so only the scheduled cron job (or you,
  // manually, with the secret) can trigger a sync - prevents random
  // internet traffic from burning through the Adzuna free-tier quota.
  const authHeader = req.headers.get('authorization');
  const expectedSecret = process.env.CRON_SECRET;

  if (!expectedSecret) {
    console.error('CRON_SECRET is not set in environment variables.');
    return NextResponse.json({ error: 'Server misconfiguration.' }, { status: 500 });
  }

  if (authHeader !== `Bearer ${expectedSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const provider = new AdzunaProvider();
  const aiService = new GeminiService();

  const results: Array<{
    category: string;
    success: boolean;
    processedCount: number;
    message: string;
    error?: string;
  }> = [];

  let totalProcessed = 0;
  let anyFailure = false;

  for (const category of JOB_CATEGORIES) {
    try {
      const result = await syncJobs(provider, aiService, {
        country: 'za',
        query: category,
        limit: 10,
      });

      results.push({
        category,
        success: result.success,
        processedCount: result.processedCount,
        message: result.message,
        error: result.error,
      });

      if (result.success) {
        totalProcessed += result.processedCount;
      } else {
        anyFailure = true;
      }
    } catch (error: unknown) {
      anyFailure = true;
      const errorMessage =
        error instanceof Error ? error.message : 'Unexpected error during category sync.';

      results.push({
        category,
        success: false,
        processedCount: 0,
        message: `Sync failed for category "${category}".`,
        error: errorMessage,
      });

      console.error(`Unhandled error syncing category "${category}":`, errorMessage);
    }
  }

  return NextResponse.json(
    {
      success: !anyFailure,
      totalProcessed,
      categoriesProcessed: JOB_CATEGORIES.length,
      results,
    },
    { status: anyFailure ? 207 : 200 }
  );
}
