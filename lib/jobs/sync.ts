import 'server-only';
import { JobProvider } from './providers/provider.interface';
import { AIService } from '../ai/ai.interface';
import { createServerAdminClient } from '../db/supabase-server';
import { JobSearchParams, SyncResult } from './types';

/**
 * Helper to safely extract error message from unknown catch blocks.
 */
function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return 'An unknown error occurred.';
}

/**
 * Orchestrates the full job synchronization pipeline:
 * 1. Fetches normalized jobs from the given provider.
 * 2. Generates 768-d vector embeddings using the given AI service (sequentially).
 * 3. Persists/upserts records into the Supabase `vacancies` table on (title, company_name).
 */
export async function syncJobs(
  provider: JobProvider,
  aiService: AIService,
  searchParams: JobSearchParams = {}
): Promise<SyncResult> {
  try {
    // 1. Fetch normalized jobs from the provider
    const jobs = await provider.fetchJobs(searchParams);

    if (!jobs || jobs.length === 0) {
      return {
        success: true,
        processedCount: 0,
        message: `No jobs returned from provider: ${provider.name}`,
      };
    }

    const supabase = createServerAdminClient();
    let processedCount = 0;

    // 2. Process records sequentially to respect AI API rate limits
    for (const job of jobs) {
      const contentToEmbed = `${job.title} at ${job.companyName}. Location: ${job.location}. Description: ${job.description}`;

      // Generate 768-d embedding
      await new Promise((resolve) => setTimeout(resolve, 700));
      const embedding = await aiService.generateEmbedding(contentToEmbed);

      // Upsert record into Supabase `vacancies` table
      const { error } = await supabase.from('vacancies').upsert(
        {
          title: job.title,
          company_name: job.companyName,
          description: job.description,
          location: job.location,
          salary_range: job.salaryRange,
          redirect_url: job.redirectUrl,
          adzuna_id: job.adzunaId,
          embedding: embedding,
          last_seen_at: new Date().toISOString(),
        },
        {
          onConflict: 'adzuna_id',
        }
      );

      if (error) {
        console.error(`Failed to upsert job "${job.title}" from ${provider.name}:`, error.message);
      } else {
        processedCount++;
      }
    }

    return {
      success: true,
      processedCount,
      message: `Successfully processed ${processedCount} out of ${jobs.length} jobs from ${provider.name}.`,
    };
  } catch (error: unknown) {
    const errorMessage = getErrorMessage(error);
    return {
      success: false,
      processedCount: 0,
      message: `Sync failed for provider ${provider.name}.`,
      error: errorMessage,
    };
  }
}