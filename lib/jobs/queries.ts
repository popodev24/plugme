import 'server-only';
import { createServerAdminClient } from '../db/supabase-server';

export interface VacancyRecord {
  id: string;
  title: string;
  company_name: string;
  description: string;
  location: string;
  salary_range: string;
  redirect_url: string;
  created_at?: string;
}

export async function getVacancies(limit: number = 20): Promise<VacancyRecord[]> {
  try {
    const supabase = createServerAdminClient();

    const { data, error } = await supabase
      .from('vacancies')
      .select(
        'id, title, company_name, description, location, salary_range, redirect_url, created_at'
      )
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching vacancies from Supabase:', error.message);
      return [];
    }

    return (data as VacancyRecord[]) || [];
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Unknown error';

    console.error('Failed to execute getVacancies query:', message);
    return [];
  }
}