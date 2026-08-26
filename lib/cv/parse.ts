import 'server-only';
import { GoogleGenAI, Type, Schema } from '@google/genai';
import { createAuthServerClient } from '../auth/supabase-server';
import { withGeminiConcurrencyLimit } from '../ai/gemini-concurrency';

export interface ParsedCVSchema {
  summary: string;
  skills: string[];
  experience: Array<{
    title: string;
    company: string;
    startDate?: string;
    endDate?: string;
    description: string;
    highlights?: string[];
  }>;
  education: Array<{
    degree: string;
    institution: string;
    year?: string;
  }>;
  certifications: string[];
}

const cvResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: 'A concise professional summary based strictly on the CV.',
    },
    skills: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Extracted technical and soft skills.',
    },
    experience: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          company: { type: Type.STRING },
          startDate: { type: Type.STRING },
          endDate: { type: Type.STRING },
          description: { type: Type.STRING },
          highlights: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['title', 'company', 'description'],
      },
    },
    education: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          degree: { type: Type.STRING },
          institution: { type: Type.STRING },
          year: { type: Type.STRING },
        },
        required: ['degree', 'institution'],
      },
    },
    certifications: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ['summary', 'skills', 'experience', 'education', 'certifications'],
};

const PRIMARY_MODEL = 'gemini-3.5-flash';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Gemini request timed out after ${ms}ms`));
    }, ms);

    promise
      .then((result) => {
        clearTimeout(timer);
        resolve(result);
      })
      .catch((error) => {
        clearTimeout(timer);
        reject(error);
      });
  });
}

function isOverloadOrTimeoutError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return (
    message.includes('503') ||
    message.includes('UNAVAILABLE') ||
    message.includes('high demand') ||
    message.includes('429') ||
    message.includes('QuotaFailure') ||
    message.includes('timed out')
  );
}

async function callGeminiWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0],
  maxRetries = 2,
  attemptTimeoutMs = 12000
): Promise<Awaited<ReturnType<GoogleGenAI['models']['generateContent']>>> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await withTimeout(ai.models.generateContent(params), attemptTimeoutMs);
    } catch (error: unknown) {
      lastError = error;
      const isTimeout =
        error instanceof Error && error.message.includes('timed out');

      if (!isOverloadOrTimeoutError(error) || attempt === maxRetries) {
        throw error;
      }

      const delayMs = 1000 * Math.pow(2, attempt);
      console.warn(
        `${params.model} ${isTimeout ? 'timed out' : 'overloaded/rate-limited'} (attempt ${attempt + 1}/${maxRetries + 1}), retrying in ${delayMs}ms...`
      );
      await sleep(delayMs);
    }
  }

  throw lastError;
}

export async function parseMasterCVWithGemini(rawText: string): Promise<ParsedCVSchema> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is missing from environment variables.');
  }

  if (!rawText || rawText.trim().length === 0) {
    throw new Error('Cannot parse empty CV text.');
  }

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `Analyze the following raw CV text and extract structured candidate information into JSON.

CRITICAL INSTRUCTIONS:
- Do NOT hallucinate information.
- Only extract information actually supported by the CV text.
- Preserve factual employment and education history.
- Do not invent companies, job titles, dates, qualifications, skills, certifications, or achievements.
- If information or a section is missing from the CV text, return an empty string or empty array.
- Cleanly structure messy or poorly formatted text.

RAW CV TEXT:
${rawText}`;

  const baseParams = {
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: cvResponseSchema,
      temperature: 0.1,
    },
  };

  const response = await withGeminiConcurrencyLimit(async () => {
    try {
      return await callGeminiWithRetry(ai, { model: PRIMARY_MODEL, ...baseParams });
    } catch (primaryError: unknown) {
      if (!isOverloadOrTimeoutError(primaryError)) {
        throw primaryError;
      }

      console.warn(
        `${PRIMARY_MODEL} exhausted retries due to overload/timeout/rate-limit - falling back to ${FALLBACK_MODEL}...`
      );

      try {
        return await callGeminiWithRetry(ai, { model: FALLBACK_MODEL, ...baseParams });
      } catch (fallbackError: unknown) {
        throw new Error(
          `Both ${PRIMARY_MODEL} and ${FALLBACK_MODEL} failed. Primary error: ${
            primaryError instanceof Error ? primaryError.message : String(primaryError)
          }. Fallback error: ${
            fallbackError instanceof Error ? fallbackError.message : String(fallbackError)
          }`
        );
      }
    }
  });

  const responseText = response.text;
  if (!responseText) {
    throw new Error('Gemini failed to generate a response for CV parsing.');
  }

  const parsedData = JSON.parse(responseText) as ParsedCVSchema;
  return parsedData;
}

/**
 * Orchestrates fetching raw text for the authenticated user, calling Gemini parsing,
 * upserting into public.candidate_profiles, and marking master_cvs.is_parsed = true.
 */
export async function processAndSaveCandidateProfile() {
  const supabase = await createAuthServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: 'Authentication required. User is not logged in.',
    };
  }

  const { data: masterCv, error: cvError } = await supabase
    .from('master_cvs')
    .select('raw_text')
    .eq('user_id', user.id)
    .single();

  if (cvError || !masterCv) {
    return {
      success: false,
      error: 'No Master CV record found for this user.',
    };
  }

  if (!masterCv.raw_text || masterCv.raw_text.trim().length === 0) {
    return {
      success: false,
      error: 'Master CV does not contain any extracted raw text to parse.',
    };
  }

  let structuredProfile: ParsedCVSchema;
  try {
    structuredProfile = await parseMasterCVWithGemini(masterCv.raw_text);
  } catch (geminiError: unknown) {
    const message =
      geminiError instanceof Error
        ? geminiError.message
        : 'Failed to process CV with Gemini.';
    return {
      success: false,
      error: message,
    };
  }

  const hasMeaningfulContent =
    (structuredProfile.summary && structuredProfile.summary.trim().length > 0) ||
    (structuredProfile.skills && structuredProfile.skills.length > 0) ||
    (structuredProfile.experience && structuredProfile.experience.length > 0);

  if (!hasMeaningfulContent) {
    return {
      success: false,
      error:
        'Could not extract any meaningful information from this CV. The file may be a scanned image, corrupted, or contain no readable text - please check the file and try again.',
    };
  }

  const { data: profileRecord, error: upsertError } = await supabase
    .from('candidate_profiles')
    .upsert(
      {
        user_id: user.id,
        summary: structuredProfile.summary,
        skills: structuredProfile.skills,
        experience: structuredProfile.experience,
        education: structuredProfile.education,
        certifications: structuredProfile.certifications,
        raw_cv_text: masterCv.raw_text,
        parsed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )
    .select()
    .single();

  if (upsertError) {
    return {
      success: false,
      error: `Failed to save candidate profile: ${upsertError.message}`,
    };
  }

  const { error: updateCvError } = await supabase
    .from('master_cvs')
    .update({
      is_parsed: true,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', user.id);

  if (updateCvError) {
    console.warn('Failed to update master_cvs is_parsed flag:', updateCvError.message);
  }

  return {
    success: true,
    data: profileRecord,
    message: 'Candidate profile structured and saved successfully.',
  };
}
