import 'server-only';
import { GoogleGenAI, Type, Schema } from '@google/genai';
import { createAuthServerClient } from '../auth/supabase-server';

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

/**
 * Sleeps for a given number of milliseconds.
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Races a promise against a timeout. Rejects with a timeout error if the
 * promise doesn't resolve in time.
 */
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
    message.includes('timed out')
  );
}

/**
 * Calls Gemini's generateContent with retry-with-backoff for transient
 * 503 "model overloaded" errors, and a per-attempt timeout so a hung
 * request fails fast instead of blocking indefinitely.
 */
async function callGeminiWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0],
  maxRetries = 3,
  attemptTimeoutMs = 25000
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

      const delayMs = 1000 * Math.pow(2, attempt); // 1s, 2s, 4s
      console.warn(
        `${params.model} ${isTimeout ? 'timed out' : 'overloaded'} (attempt ${attempt + 1}/${maxRetries + 1}), retrying in ${delayMs}ms...`
      );
      await sleep(delayMs);
    }
  }

  throw lastError;
}

/**
 * Sends raw CV text to Gemini to extract structured JSON data.
 * Tries the primary model first (with retries); if it's still overloaded
 * or timing out after all retries, falls back once to a lighter model
 * rather than failing outright.
 */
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

  let response;
  try {
    response = await callGeminiWithRetry(ai, { model: PRIMARY_MODEL, ...baseParams });
  } catch (primaryError: unknown) {
    if (!isOverloadOrTimeoutError(primaryError)) {
      throw primaryError;
    }

    console.warn(
      `${PRIMARY_MODEL} exhausted retries due to overload/timeout — falling back to ${FALLBACK_MODEL}...`
    );

    try {
      response = await callGeminiWithRetry(ai, { model: FALLBACK_MODEL, ...baseParams });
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

  // 1. Authenticate user session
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

  // 2. Retrieve master CV record for the user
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

  // 3. Extract structured profile using Gemini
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

  // 4. Upsert into public.candidate_profiles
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

  // 5. Update master_cvs table (mark is_parsed = true)
  const { error: updateCvError } = await supabase
    .from('master_cvs')
    .update({
      is_parsed: true,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', user.id);

  if (updateCvError) {
    // Non-fatal error log warning, profile record was already saved
    console.warn('Failed to update master_cvs is_parsed flag:', updateCvError.message);
  }

  return {
    success: true,
    data: profileRecord,
    message: 'Candidate profile structured and saved successfully.',
  };
}
