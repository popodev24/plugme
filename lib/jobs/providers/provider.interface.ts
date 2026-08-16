import { NormalizedJob, JobSearchParams } from '../types';

/**
 * Interface contract that all job sources must implement.
 */
export interface JobProvider {
  name: string;
  fetchJobs(params: JobSearchParams): Promise<NormalizedJob[]>;
}