import 'server-only';
import { createAuthServerClient } from '../auth/supabase-server';
import { MasterCVRecord, UploadCVResult } from './types';
import { CanvasFactory } from 'pdf-parse/worker';
import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB limit

/**
 * Sanitizes a filename by keeping alphanumeric characters, dots, dashes, and underscores.
 */
function sanitizeFilename(filename: string): string {
  return filename.replace(/[^a-zA-Z0-9.-]/g, '_');
}



/**
 * Extracts raw text from PDF and DOCX files.
 */
async function extractTextFromFile(file: File, buffer: Buffer): Promise<string> {
  const fileType = file.type;
  const fileName = file.name.toLowerCase();

  const isPdf = fileType === 'application/pdf' || fileName.endsWith('.pdf');
  const isDocx =
    fileType ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    fileName.endsWith('.docx');

  if (isPdf) {
  const parser = new PDFParse({ data: buffer, CanvasFactory });
  const result = await parser.getText();
  await parser.destroy();

  return result.text || '';
}

  if (isDocx) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value || '';
  }

  throw new Error('Unsupported file format for text extraction.');
}

/**
 * Uploads a candidate's master CV into private Supabase storage
 * and extracts raw text for future AI processing.
 */
export async function uploadMasterCV(formData: FormData): Promise<UploadCVResult> {
  try {
    const supabase = await createAuthServerClient();

    // 1. Verify authenticated user session using SSR client
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        message: 'Authentication required.',
        error: 'User must be logged in to upload a CV.',
      };
    }

    // 2. Read and validate uploaded file
    const file = formData.get('cv') as File | null;
    if (!file) {
      return {
        success: false,
        message: 'Upload failed.',
        error: 'No CV file provided in request.',
      };
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return {
        success: false,
        message: 'File too large.',
        error: 'CV file size must be less than 10MB.',
      };
    }

    const fileNameLower = file.name.toLowerCase();
    const isPdf =
      file.type === 'application/pdf' || fileNameLower.endsWith('.pdf');
    const isDocx =
      file.type ===
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      fileNameLower.endsWith('.docx');

    if (!isPdf && !isDocx) {
      return {
        success: false,
        message: 'Invalid file type.',
        error: 'Only PDF (.pdf) and DOCX (.docx) files are supported.',
      };
    }

    // 3. Extract text properly based on document type
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    let rawText = '';

    try {
      rawText = await extractTextFromFile(file, buffer);
    } catch (parseError: unknown) {
      const parseMessage =
        parseError instanceof Error ? parseError.message : 'Parsing error';
      return {
        success: false,
        message: 'Failed to extract text from document.',
        error: parseMessage,
      };
    }

    // 4. Construct user-isolated private storage path
    const safeFilename = sanitizeFilename(file.name);
    const filePath = `${user.id}/${Date.now()}-${safeFilename}`;

    // 5. Upload file into private 'cv_uploads' bucket
    const { error: storageError } = await supabase.storage
      .from('cv_uploads')
      .upload(filePath, buffer, {
        contentType:
          file.type ||
          (isPdf
            ? 'application/pdf'
            : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
        upsert: true,
      });

    if (storageError) {
      return {
        success: false,
        message: 'Storage upload failed.',
        error: storageError.message,
      };
    }

    // 6. Upsert metadata in public.master_cvs table
    const { data: cvRecord, error: dbError } = await supabase
      .from('master_cvs')
      .upsert(
        {
          user_id: user.id,
          file_path: filePath,
          file_name: file.name,
          file_type: isPdf
            ? 'application/pdf'
            : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          raw_text: rawText,
          is_parsed: false,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      )
      .select()
      .single();

    if (dbError) {
      return {
        success: false,
        message: 'Failed to save CV record metadata.',
        error: dbError.message,
      };
    }

    return {
      success: true,
      record: cvRecord as MasterCVRecord,
      message: 'Master CV uploaded and raw text extracted successfully.',
    };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred.';
    return {
      success: false,
      message: 'CV upload process failed.',
      error: message,
    };
  }
}