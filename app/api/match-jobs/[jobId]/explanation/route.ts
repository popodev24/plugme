import { NextRequest, NextResponse } from 'next/server';
import { createAuthServerClient } from '@/lib/auth/supabase-server';
import { createServerAdminClient } from '@/lib/db/supabase-server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { withGeminiConcurrencyLimit } from '@/lib/ai/gemini-concurrency';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

interface ExplanationData {
  overallExplanation: string;
  scoreReason: string;
  strongMatches: string[];
  partialMatches: string[];
  missingAreas: string[];
  skillsAssessment: 'strong' | 'partial' | 'weak';
  experienceAssessment: 'strong' | 'partial' | 'weak';
  educationAssessment: 'strong' | 'partial' | 'weak';
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Extracts the first balanced JSON object from a string, ignoring any
 * trailing garbage characters Gemini sometimes appends after the valid
 * JSON (e.g. a stray extra closing brace).
 */
function extractJsonObject(text: string): string {
  const start = text.indexOf('{');
  if (start === -1) throw new Error('No JSON object found in response.');

  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === '{') depth++;
    if (text[i] === '}') depth--;
    if (depth === 0) {
      return text.slice(start, i + 1);
    }
  }

  throw new Error('No balanced JSON object found in response.');
}

function isOverloadOrTimeoutError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return (
    message.includes('503') ||
    message.includes('UNAVAILABLE') ||
    message.includes('high demand') ||
    message.includes('429') ||
    message.includes('QuotaFailure')
  );
}

/**
 * Generates the explanation and retries automatically if Gemini is
 * overloaded/rate-limited, OR if Gemini's response fails to parse as
 * valid JSON (which happens intermittently - a retry almost always
 * succeeds since Gemini is nondeterministic). This means the user
 * only sees a failure if every attempt fails.
 */
async function generateExplanationWithRetry(
  model: ReturnType<GoogleGenerativeAI['getGenerativeModel']>,
  prompt: string,
  maxRetries = 2
): Promise<ExplanationData> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      });

      const responseText = result.response.text()?.trim();

      if (!responseText) {
        throw new Error('Gemini returned an empty response.');
      }

      const cleanJson = extractJsonObject(responseText);
      return JSON.parse(cleanJson) as ExplanationData;
    } catch (error: unknown) {
      lastError = error;
      const isParseFailure =
        error instanceof SyntaxError ||
        (error instanceof Error && error.message.includes('JSON'));
      const isOverload = isOverloadOrTimeoutError(error);

      console.warn(
        `Explanation generation attempt ${attempt + 1}/${maxRetries + 1} failed (${
          isParseFailure ? 'parse error' : isOverload ? 'overload/rate-limit' : 'other'
        }):`,
        error instanceof Error ? error.message : error
      );

      if (attempt === maxRetries) {
        throw lastError;
      }

      // Small delay before retrying, longer if it was an overload/rate-limit
      const delayMs = isOverload ? 1500 * (attempt + 1) : 300;
      await sleep(delayMs);
    }
  }

  throw lastError;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await params;

    const body = await req.json().catch(() => ({}));
    const { scoreBreakdown, matchScore } = body;

    const supabaseAuth = await createAuthServerClient();

    const {
      data: { user },
      error: authError,
    } = await supabaseAuth.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabaseAdmin = createServerAdminClient();

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('candidate_profiles')
      .select('summary, skills, experience, education, certifications')
      .eq('user_id', user.id)
      .single();

    if (profileError || !profile) {
      return NextResponse.json({ error: 'Candidate profile not found' }, { status: 404 });
    }

    const { data: job, error: jobError } = await supabaseAdmin
      .from('vacancies')
      .select('title, company_name, description')
      .eq('id', jobId)
      .single();

    if (jobError || !job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    const model = genAI.getGenerativeModel({
      model: 'gemini-3.5-flash',
    });

    const finalScore = Number(matchScore ?? 0);

    const prompt = `
You are an AI match analyst for PlugMe, explaining a match score to a job candidate in a friendly, plain-language way.

IMPORTANT:
The PlugMe match score is already calculated by PlugMe's scoring algorithm.

The final score is FIXED at ${finalScore}%.

DO NOT recalculate the score.
DO NOT change the score.
DO NOT invent another score.

Your job is ONLY to explain, in plain human language, why PlugMe produced this score.

CRITICAL STYLE RULES:
- Never mention internal system terms like "semantic score", "keyword overlap", "technical overlap", "isTechnicalJob", "isAdminJob", or any true/false booleans.
- Never state things like "administrative job: false" or similar debug-style phrasing.
- Speak the way a helpful career advisor would, in natural sentences, not like a system reporting internal variables.
- Do NOT provide specific step-by-step improvement advice, courses to take, or detailed action plans. That guidance is handled elsewhere in the app. You may include ONE brief, general, encouraging closing thought if natural, but do not give a tactical improvement plan.

PLUGME INTERNAL SCORE BREAKDOWN (for your understanding only — do not repeat these labels or numbers verbatim):

Final Score: ${finalScore}%
Scoring Method: ${scoreBreakdown?.scoringMethod || 'Standard'}
Role/Semantic Score: ${scoreBreakdown?.semanticScore ?? 'N/A'}%
Keyword/Skills Overlap: ${scoreBreakdown?.keywordOverlap ?? 'N/A'}%
Technical Overlap: ${scoreBreakdown?.technicalOverlap ?? 'N/A'}%
Matching Technical Terms: ${JSON.stringify(scoreBreakdown?.matchingTechnicalTerms || [])}
Is Technical Job: ${scoreBreakdown?.isTechnicalJob ?? false}
Is Administrative Job: ${scoreBreakdown?.isAdminJob ?? false}
Candidate Has Technical Background: ${scoreBreakdown?.candidateHasTechnicalBackground ?? false}
Candidate Has Administrative Background: ${scoreBreakdown?.candidateHasAdminBackground ?? false}

CANDIDATE PROFILE:
${JSON.stringify(profile, null, 2)}

JOB:
Title: ${job.title}
Company: ${job.company_name}
Description:
${job.description || ''}

YOUR TASK:

Explain the existing ${finalScore}% score in simple, natural language, based ONLY on:
1. The internal score breakdown above (for context, not to be echoed literally).
2. The candidate's actual profile.
3. The actual job information.

Do not invent skills, experience, education or certifications.
If something is not present in the candidate profile, treat it as missing or unclear.

Return ONLY valid JSON, and nothing else — no text before or after the JSON object. Use exactly this structure:

{
  "overallExplanation": "1-2 sentence plain-language summary of why the candidate received ${finalScore}%, with no technical jargon.",
  "scoreReason": "A short, natural-language paragraph explaining what contributed to the score, without naming internal metrics or using debug-style true/false language.",
  "strongMatches": ["Actual strong match, in plain language"],
  "partialMatches": ["Actual partial match, in plain language"],
  "missingAreas": ["Actual missing or weak requirement, in plain language"],
  "skillsAssessment": "strong",
  "experienceAssessment": "partial",
  "educationAssessment": "weak"
}

The assessment values MUST be exactly one of:
strong
partial
weak
`;

    let explanationData: ExplanationData;

    try {
      explanationData = await withGeminiConcurrencyLimit(() =>
        generateExplanationWithRetry(model, prompt, 2)
      );
    } catch (error) {
      console.error('Explanation generation failed after all retries:', error);
      return NextResponse.json(
        { error: 'Could not generate an explanation right now. Please try again in a moment.' },
        { status: 502 }
      );
    }

    return NextResponse.json(explanationData);
  } catch (error) {
    console.error('Explanation generation error:', error);

    return NextResponse.json(
      { error: 'Failed to generate explanation. Check server logs.' },
      { status: 500 }
    );
  }
}
