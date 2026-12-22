import { NextRequest, NextResponse } from 'next/server';
import { AdzunaProvider } from '@/lib/jobs/providers/adzuna';
import { GeminiService } from '@/lib/ai/gemini';
import { syncJobs } from '@/lib/jobs/sync';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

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

// Stay safely under Adzuna's 250 calls/day free-tier limit.
const MAX_CALLS_PER_RUN = 20;
const PAGES_PER_CATEGORY = Math.floor(MAX_CALLS_PER_RUN / JOB_CATEGORIES.length);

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
    page: number;
    success: boolean;
    processedCount: number;
    message: string;
    error?: string;
  }> = [];

  let totalProcessed = 0;
  let totalCallsMade = 0;
  let anyFailure = false;

  const startedAt = Date.now();
  const start = (Math.floor(startedAt / 86400000) * 7) % JOB_CATEGORIES.length;
  const todaysOrder = [...JOB_CATEGORIES.slice(start), ...JOB_CATEGORIES.slice(0, start)];

  outer: for (const category of todaysOrder) {
    for (let page = 1; page <= PAGES_PER_CATEGORY; page++) {
      if (totalCallsMade >= MAX_CALLS_PER_RUN || Date.now() - startedAt > 250000) {
        break outer;
      }

      totalCallsMade++;

      try {
        const result = await syncJobs(provider, aiService, {
          country: 'za',
          query: category,
          limit: 50,
          page,
        });

        results.push({
          category,
          page,
          success: result.success,
          processedCount: result.processedCount,
          message: result.message,
          error: result.error,
        });

        if (result.success) {
          totalProcessed += result.processedCount;
          // If a page comes back with 0 jobs, this category has run dry -
          // stop paginating it and move to the next category instead of
          // burning remaining calls on empty pages.
          if (result.processedCount === 0) {
            break;
          }
        } else {
          anyFailure = true;
        }
      } catch (error: unknown) {
        anyFailure = true;
        const errorMessage =
          error instanceof Error ? error.message : 'Unexpected error during category sync.';
        results.push({
          category,
          page,
          success: false,
          processedCount: 0,
          message: `Sync failed for category "${category}", page ${page}.`,
          error: errorMessage,
        });
        console.error(`Unhandled error syncing category "${category}" page ${page}:`, errorMessage);
      }
    }
  }

  return NextResponse.json(
    {
      success: !anyFailure,
      totalProcessed,
      totalCallsMade,
      categoriesProcessed: JOB_CATEGORIES.length,
      pagesPerCategory: PAGES_PER_CATEGORY,
      results,
    },
    { status: anyFailure ? 207 : 200 }
  );
}
