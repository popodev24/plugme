export interface MasterCV {
  id: string;
  user_id: string;
  file_path: string;
  file_name: string;
  file_type: string;
  raw_text?: string | null;
  is_parsed: boolean;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface Experience {
  title: string;
  company: string;
  startDate?: string;
  endDate?: string;
  description: string;
  highlights?: string[];
}

export interface Education {
  degree: string;
  institution: string;
  year?: string;
}

export interface CandidateProfile {
  id: string;
  user_id: string;
  summary?: string | null;
  skills: string[];
  experience: Experience[];
  education: Education[];
  certifications: string[];
  raw_cv_text?: string | null;
  parsed_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface DashboardData {
  masterCV: MasterCV | null;
  candidateProfile: CandidateProfile | null;
  profileCompletion: number;
}