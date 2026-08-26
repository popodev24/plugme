/**
 * Standardized Job object representation across all providers and database tables.
 */
export interface NormalizedJob {
  title: string;
  companyName: string;
  description: string;
  location: string;
  salaryRange: string;
  redirectUrl: string;
  adzunaId?: string;
}

/**
 * Parameters for querying external job providers.
 */
export interface JobSearchParams {
  country?: string;  // Country code, e.g., 'za' for South Africa
  query?: string;    // Search terms, e.g., 'developer'
  limit?: number;    // Number of results to pull
  page?: number;     // Page number for pagination (1-indexed)
}

/**
 * Standardized return type for sync pipeline execution.
 */
export interface SyncResult {
  success: boolean;
  processedCount: number;
  message: string;
  error?: string;
}