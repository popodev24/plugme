import { NextResponse } from 'next/server';
import { AdzunaProvider } from '@/lib/jobs/providers/adzuna';
import { GeminiService } from '@/lib/ai/gemini';
import { syncJobs } from '@/lib/jobs/sync';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // 1. Initialize modular providers & services
    const provider = new AdzunaProvider();
    const aiService = new GeminiService();

    // 2. Execute synchronization pipeline for South African developer jobs
    const result = await syncJobs(provider, aiService, {
      country: 'za',
      query: 'developer',
      limit: 10,
    });

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          processedCount: result.processedCount,
          message: result.message,
          error: result.error || 'Pipeline execution failed.',
        },
        { status: 500 }
      );
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : 'An unexpected server error occurred during route execution.';

    console.error('Unhandled Route Error in /api/sync-jobs:', errorMessage);

    return NextResponse.json(
      {
        success: false,
        processedCount: 0,
        message: 'Failed to execute job sync endpoint.',
        error: errorMessage,
      },
      { status: 500 }
    );
  }
}