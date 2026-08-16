export interface MasterCVRecord {
  id: string;
  user_id: string;
  file_path: string;
  file_name: string;
  file_type: string;
  raw_text?: string;
  is_parsed: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface UploadCVResult {
  success: boolean;
  record?: MasterCVRecord;
  message: string;
  error?: string;
}