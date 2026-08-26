import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { createAuthServerClient } from '@/lib/auth/supabase-server';
import { createServerAdminClient } from '@/lib/db/supabase-server';
import { GeminiService } from '@/lib/ai/gemini';
import { withGeminiConcurrencyLimit } from '@/lib/ai/gemini-concurrency';
import {
  buildCandidateText,
  classifyJob,
  classifyCandidate,
  countTermMatches,
  calculateKeywordOverlap,
  calculateRealisticScore,
  similarityToPercentage,
} from '@/app/api/match-jobs/route';

export const dynamic = 'force-dynamic';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

type CandidateProfile = {
  id: string;
  summary: string | null;
  skills: string[] | null;
  experience: unknown;
  education: unknown;
  certifications: string[] | null;
};

type Vacancy = {
  id: string;
  title: string;
  company_name: string;
  description: string;
};

async function generateRevampWithRetry(prompt: string, maxRetries = 2) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });
      const responseText = result.text ?? '';
      const cleaned = responseText.replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(cleaned);
    } catch (err: any) {
      console.error(`[revamp-cv] Gemini attempt ${attempt} failed:`, err?.message || err);
      const isLastAttempt = attempt === maxRetries;
      if (isLastAttempt) throw err;
      const backoffMs = (attempt + 1) * 3000;
      await delay(backoffMs);
    }
  }
}

function scoreCandidateAgainstJob(
  candidateText: string,
  job: { title: string; description: string },
  rawSimilarity: number
) {
  const jobText = `${job.title}\n${job.description}`.toLowerCase();
  const semanticScore = similarityToPercentage(rawSimilarity);
  const { isTechnicalJob, isAdminJob } = classifyJob({
    title: job.title,
    description: job.description,
  } as any);
  const { candidateHasTechnicalBackground, candidateHasAdminBackground } =
    classifyCandidate(candidateText);

  const matchingTechnicalTerms = isTechnicalJob
    ? countTermMatches(candidateText, [
        'javascript','typescript','python','java','react','node','sql','aws','docker',
        'kubernetes','api','backend','frontend','developer','engineer','software',
        'programming','coding','database','cloud','devops','git','linux','c++','c#',
        'php','ruby','golang','rust','machine learning','data science','algorithm',
        'architecture','microservices','ci/cd','agile','scrum','testing','qa',
        'security','network','infrastructure','systems','technical','it support',
        'html','css','framework','library','repository','debugging',
      ]).filter((term) => jobText.includes(term))
    : [];

  const overlapCount = calculateKeywordOverlap(candidateText, jobText);

  return calculateRealisticScore(
    semanticScore,
    isTechnicalJob,
    isAdminJob,
    candidateHasTechnicalBackground,
    candidateHasAdminBackground,
    matchingTechnicalTerms,
    overlapCount
  );
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await params;

    const authSupabase = await createAuthServerClient();
    const {
      data: { user },
      error: userError,
    } = await authSupabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { success: false, message: 'You must be signed in to revamp your CV.' },
        { status: 401 }
      );
    }

    const supabase = createServerAdminClient();

    // 1. Load candidate profile
    const { data: profile, error: profileError } = await supabase
      .from('candidate_profiles')
      .select('id, summary, skills, experience, education, certifications')
      .eq('user_id', user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return NextResponse.json(
        { success: false, message: 'Could not load your candidate profile.' },
        { status: 400 }
      );
    }

    const candidateProfile = profile as CandidateProfile;

    // 2. Load the job
    const { data: job, error: jobError } = await supabase
      .from('vacancies')
      .select('id, title, company_name, description')
      .eq('id', jobId)
      .maybeSingle();

    if (jobError || !job) {
      return NextResponse.json(
        { success: false, message: 'Job not found.' },
        { status: 404 }
      );
    }

    const vacancy = job as Vacancy;

    // 3. Score the ORIGINAL CV against this job first
    const aiService = new GeminiService();
    const originalCandidateText = buildCandidateText(candidateProfile as any);
    const originalEmbedding = await aiService.generateEmbedding(originalCandidateText);

    const { data: originalSimilarity, error: simError } = await supabase.rpc(
      'match_single_job',
      { job_id: vacancy.id, query_embedding: originalEmbedding }
    );

    if (simError) {
      console.error('[revamp-cv] original similarity failed:', simError.message);
      return NextResponse.json(
        { success: false, message: 'Could not score your current CV against this job.' },
        { status: 500 }
      );
    }

    const originalScoring = scoreCandidateAgainstJob(
      originalCandidateText,
      vacancy,
      originalSimilarity ?? 0
    );

    // 4. Ask Gemini to rewrite the CV tailored to this job
    const revampPrompt = `You are a professional CV writer helping a candidate tailor their CV to a specific job, without inventing experience they don't have.

CANDIDATE'S CURRENT CV DATA:
Summary: ${candidateProfile.summary ?? 'None'}
Skills: ${(candidateProfile.skills ?? []).join(', ') || 'None'}
Experience: ${JSON.stringify(candidateProfile.experience ?? [])}
Education: ${JSON.stringify(candidateProfile.education ?? [])}
Certifications: ${(candidateProfile.certifications ?? []).join(', ') || 'None'}

TARGET JOB:
Title: ${vacancy.title}
Company: ${vacancy.company_name}
Description: ${vacancy.description}

Rewrite the summary, reorder/reword skills, and rephrase experience bullet points to emphasize genuine relevance to this specific job. Do NOT invent new jobs, qualifications, skills, or experience the candidate does not already have. Only rephrase, reorder, and re-emphasize what is already true.

Respond ONLY with a JSON object in exactly this shape:
{
  "summary": "rewritten summary text",
  "skills": ["reordered/reworded skill", "..."],
  "experience": [ /* same structure as input experience, but with reworded bullet points/descriptions */ ],
  "education": [ /* same structure as input education, unchanged unless wording genuinely improves clarity */ ],
  "certifications": ["unchanged unless wording improves clarity", "..."],
  "changesExplanation": "one short paragraph explaining what was changed and why"
}`;

    const revamped = await withGeminiConcurrencyLimit(() =>
      generateRevampWithRetry(revampPrompt)
    );

    if (!revamped) {
      return NextResponse.json(
        { success: false, message: 'Could not generate a revamped CV right now. Please try again.' },
        { status: 500 }
      );
    }

    // 5. Score the REVAMPED CV against the same job
    const revampedCandidateText = buildCandidateText({
      summary: revamped.summary,
      skills: revamped.skills,
      experience: revamped.experience,
      education: revamped.education,
      certifications: revamped.certifications,
    } as any);

    const revampedEmbedding = await aiService.generateEmbedding(revampedCandidateText);

    const { data: revampedSimilarity, error: revSimError } = await supabase.rpc(
      'match_single_job',
      { job_id: vacancy.id, query_embedding: revampedEmbedding }
    );

    if (revSimError) {
      console.error('[revamp-cv] revamped similarity failed:', revSimError.message);
      return NextResponse.json(
        { success: false, message: 'Could not score your revamped CV.' },
        { status: 500 }
      );
    }

    const revampedScoring = scoreCandidateAgainstJob(
      revampedCandidateText,
      vacancy,
      revampedSimilarity ?? 0
    );

    // 6. Save the revamp to cv_revamps
    const { data: savedRevamp, error: saveError } = await supabase
      .from('cv_revamps')
      .insert({
        user_id: user.id,
        candidate_profile_id: candidateProfile.id,
        vacancy_id: vacancy.id,
        original_score: originalScoring.score,
        revamped_score: revampedScoring.score,
        original_summary: candidateProfile.summary,
        revamped_summary: revamped.summary,
        original_skills: candidateProfile.skills,
        revamped_skills: revamped.skills,
        original_experience: candidateProfile.experience,
        revamped_experience: revamped.experience,
        original_education: candidateProfile.education,
        revamped_education: revamped.education,
      })
      .select()
      .single();

    if (saveError) {
      console.error('[revamp-cv] Failed to save revamp:', saveError.message);
      return NextResponse.json(
        { success: false, message: 'Revamp generated but could not be saved.', error: saveError.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        candidate: {
          fullName: user.user_metadata?.full_name || user.user_metadata?.first_name || user.user_metadata?.name || '',
          email: user.email || '',
        },
        revamp: {
          id: savedRevamp.id,
          originalScore: originalScoring.score,
          revampedScore: revampedScoring.score,
          changesExplanation: revamped.changesExplanation,
          original: {
            summary: candidateProfile.summary,
            skills: candidateProfile.skills,
            experience: candidateProfile.experience,
            education: candidateProfile.education,
            certifications: candidateProfile.certifications,
          },
          revamped: {
            summary: revamped.summary,
            skills: revamped.skills,
            experience: revamped.experience,
            education: revamped.education,
            certifications: revamped.certifications,
          },
        },
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : 'An unexpected error occurred while revamping your CV.';
    console.error('Unhandled /api/revamp-cv error:', errorMessage);
    return NextResponse.json(
      { success: false, message: 'Failed to revamp CV.', error: errorMessage },
      { status: 500 }
    );
  }
}
