import { JobProvider } from './provider.interface';
import { NormalizedJob, JobSearchParams } from '../types';

/**
 * Internal interfaces representing the raw JSON structure returned by the Adzuna API.
 */
interface AdzunaCompany {
  display_name?: string;
}

interface AdzunaLocation {
  display_name?: string;
  area?: string[];
}

interface AdzunaJobItem {
  id?: string;
  title?: string;
  description?: string;
  company?: AdzunaCompany;
  location?: AdzunaLocation;
  salary_min?: number;
  salary_max?: number;
  redirect_url?: string;
}

interface AdzunaSearchResponse {
  results?: AdzunaJobItem[];
  count?: number;
}

export class AdzunaProvider implements JobProvider {
  public name = 'Adzuna';

  private appId: string;
  private appKey: string;

  constructor() {
    this.appId = process.env.ADZUNA_APP_ID || '';
    this.appKey = process.env.ADZUNA_APP_KEY || '';
  }

  public async fetchJobs(params: JobSearchParams = {}): Promise<NormalizedJob[]> {
    if (!this.appId || !this.appKey) {
      throw new Error('Adzuna credentials (ADZUNA_APP_ID / ADZUNA_APP_KEY) missing in environment variables.');
    }

    const country = params.country || 'za';
    const query = encodeURIComponent(params.query || 'developer');
    const limit = params.limit || 50;
    const page = params.page || 1;

    const url = `https://api.adzuna.com/v1/api/jobs/${country}/search/${page}?app_id=${this.appId}&app_key=${this.appKey}&results_per_page=${limit}&what=${query}`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Adzuna API Error: ${response.statusText} (${response.status})`);
    }

    const data: AdzunaSearchResponse = await response.json();

    if (!data.results || !Array.isArray(data.results)) {
      return [];
    }

    // Safely map raw Adzuna job items into the standardized NormalizedJob format
    return data.results.map((job: AdzunaJobItem): NormalizedJob => {
      const salaryMin = typeof job.salary_min === 'number' ? `R${Math.round(job.salary_min).toLocaleString()}` : null;
      const salaryMax = typeof job.salary_max === 'number' ? `R${Math.round(job.salary_max).toLocaleString()}` : null;
      const salaryRange = salaryMin && salaryMax ? `${salaryMin} - ${salaryMax}` : 'Competitive / Not specified';

      return {
        title: job.title || 'Untitled Position',
        companyName: job.company?.display_name || 'Unknown Company',
        description: job.description || '',
        location: job.location?.display_name || 'South Africa',
        salaryRange: salaryRange,
        redirectUrl: job.redirect_url || '',
        adzunaId: job.id || undefined
      };
    });
  }
}
