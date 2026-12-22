import { NextResponse } from 'next/server';
import { createAuthServerClient } from '@/lib/auth/supabase-server';
import { createServerAdminClient } from '@/lib/db/supabase-server';
import { GeminiService } from '@/lib/ai/gemini';

export const dynamic = 'force-dynamic';

type CandidateProfile = {
  summary: string | null;
  skills: string[] | null;
  experience: unknown;
  education: unknown;
  certifications: string[] | null;
};

type MatchedJob = {
  id: string;
  title: string;
  company_name: string;
  description: string;
  location: string;
  salary_range: string;
  redirect_url: string;
  similarity: number;
};

export interface ScoreBreakdown {
  scoringMethod: string;
  semanticScore: number;
  normalizedSemanticScore: number;
  keywordOverlap?: number;
  technicalOverlap?: number;
  matchingTechnicalTerms?: string[];
  overlapCount?: number;
  isTechnicalJob: boolean;
  isAdminJob: boolean;
  candidateHasTechnicalBackground: boolean;
  candidateHasAdminBackground: boolean;
}

export interface DetailedScoreResult {
  score: number;
  breakdown: ScoreBreakdown;
}

const TECHNICAL_TERMS = [
  'javascript', 'typescript', 'python', 'java', 'react', 'node', 'sql',
  'aws', 'docker', 'kubernetes', 'api', 'backend', 'frontend', 'developer',
  'engineer', 'software', 'programming', 'coding', 'database', 'cloud',
  'devops', 'git', 'linux', 'c++', 'c#', 'php', 'ruby', 'golang', 'rust',
  'machine learning', 'data science', 'algorithm', 'architecture',
  'microservices', 'ci/cd', 'agile', 'scrum', 'testing', 'qa', 'security',
  'network', 'infrastructure', 'systems', 'technical', 'it support',
  'html', 'css', 'framework', 'library', 'repository', 'debugging',
];

const ADMIN_TERMS = [
  'admin', 'administrative', 'receptionist', 'clerk', 'clerical',
  'office', 'scheduling', 'filing', 'data capture', 'dataentry',
  'correspondence', 'bookkeeping', 'payroll', 'invoicing', 'documentation',
  'coordinator', 'assistant', 'secretary', 'front desk', 'customer service',
  'diary management', 'calendar', 'crm', 'excel', 'word','powerpoint',
  'microsoft office', 'general office', 'support staff',
];

export function similarityToPercentage(similarity: number): number {
  return Math.min(Math.max(Math.round(similarity * 100), 0), 100);
}

// Raw cosine similarity between a CV and ANY job description tends to sit
// around 0.60-0.67 regardless of actual relevance (embedding-space noise
// floor for same-genre professional text). This stretches the score so
// that noise-floor similarity reads near 0, and only genuinely higher
// similarity counts. Calibrated from real observed data - adjust FLOOR/
// CEILING as you gather more score distribution data over time.
export function normalizeSemanticScore(rawPercentage: number): number {
  const FLOOR = 60;
  const CEILING = 90;
  const normalized = ((rawPercentage - FLOOR) / (CEILING - FLOOR)) * 100;
  return Math.min(Math.max(Math.round(normalized), 0), 100);
}

function hasContent(value: unknown): boolean {
  if (Array.isArray(value)) return value.length > 0;
  if (value && typeof value === 'object') return Object.keys(value).length > 0;
  return false;
}

export function buildCandidateText(profile: CandidateProfile): string {
  const sections: string[] = [];

  if (profile.summary?.trim()) sections.push(profile.summary.trim());

  if (profile.skills && profile.skills.length > 0) {
    sections.push(profile.skills.filter(Boolean).join(', '));
  }

  if (hasContent(profile.experience)) sections.push(JSON.stringify(profile.experience));
  if (hasContent(profile.education)) sections.push(JSON.stringify(profile.education));

  if (profile.certifications && profile.certifications.length > 0) {
    sections.push(profile.certifications.filter(Boolean).join(', '));
  }

  return sections.join('\n\n');
}

export function countTermMatches(text: string, terms: string[]): string[] {
  const lowerText = text.toLowerCase();
  return terms.filter((term) => lowerText.includes(term));
}

export function classifyJob(job: MatchedJob): {
  isTechnicalJob: boolean;
  isAdminJob: boolean;
} {
  const jobText = `${job.title}\n${job.description}`.toLowerCase();

  const technicalHits = countTermMatches(jobText, TECHNICAL_TERMS).length;
  const adminHits = countTermMatches(jobText, ADMIN_TERMS).length;

  return {
    isTechnicalJob: technicalHits >= 2 && technicalHits > adminHits,
    isAdminJob: adminHits >= 2 && adminHits >= technicalHits,
  };
}

export function classifyCandidate(candidateText: string): {
  candidateHasTechnicalBackground: boolean;
  candidateHasAdminBackground: boolean;
} {
  const technicalHits = countTermMatches(candidateText, TECHNICAL_TERMS).length;
  const adminHits = countTermMatches(candidateText, ADMIN_TERMS).length;

  return {
    candidateHasTechnicalBackground: technicalHits >= 2,
    candidateHasAdminBackground: adminHits >= 2,
  };
}

export function calculateKeywordOverlap(
  candidateText: string,
  jobText: string
): number {
  const STOPWORDS = new Set([
    'about', 'role', 'responsibilities', 'experience', 'required',
    'requirements', 'successful', 'company', 'develop', 'development',
    'working', 'knowledge', 'skills', 'position', 'candidate', 'including',
    'business', 'support', 'provide', 'maintain', 'services', 'ability',
    'team', 'work', 'years', 'strong', 'excellent', 'good', 'must',
  ]);

  const jobWords = jobText
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 5 && !STOPWORDS.has(w));

  const uniqueJobWords = [...new Set(jobWords)].slice(0, 40);
  const lowerCandidateText = candidateText.toLowerCase();

  let overlapCount = 0;
  for (const word of uniqueJobWords) {
    if (lowerCandidateText.includes(word)) overlapCount++;
  }

  return overlapCount;
}

export function calculateRealisticScore(
  semanticScore: number,
  isTechnicalJob: boolean,
  isAdminJob: boolean,
  candidateHasTechnicalBackground: boolean,
  candidateHasAdminBackground: boolean,
  matchingTechnicalTerms: string[] = [],
  overlapCount: number = 0
): DetailedScoreResult {
  const normalizedSemanticScore = normalizeSemanticScore(semanticScore);

  if (isTechnicalJob && !candidateHasTechnicalBackground) {
    const score = Math.min(Math.round(normalizedSemanticScore * 0.25), 20);
    return {
      score,
      breakdown: {
        scoringMethod: 'Technical job without technical background',
        semanticScore,
        normalizedSemanticScore,
        isTechnicalJob,
        isAdminJob,
        candidateHasTechnicalBackground,
        candidateHasAdminBackground,
      },
    };
  }

  if (isAdminJob && candidateHasAdminBackground) {
    const score = Math.min(100, Math.round(normalizedSemanticScore * 0.65 + 25));
    return {
      score,
      breakdown: {
        scoringMethod: 'Administrative job with administrative background',
        semanticScore,
        normalizedSemanticScore,
        isTechnicalJob,
        isAdminJob,
        candidateHasTechnicalBackground,
        candidateHasAdminBackground,
      },
    };
  }

  if (isTechnicalJob && candidateHasTechnicalBackground) {
    const technicalOverlap = Math.min(matchingTechnicalTerms.length / 5, 1) * 100;
    const score = Math.min(100, Math.round(normalizedSemanticScore * 0.60 + technicalOverlap * 0.40));
    return {
      score,
      breakdown: {
        scoringMethod: 'Technical job with technical background',
        semanticScore,
        normalizedSemanticScore,
        technicalOverlap,
        matchingTechnicalTerms,
        isTechnicalJob,
        isAdminJob,
        candidateHasTechnicalBackground,
        candidateHasAdminBackground,
      },
    };
  }

  const keywordOverlap = Math.min(overlapCount / 12, 1) * 100;
  const score = Math.min(100, Math.round(normalizedSemanticScore * 0.40 + keywordOverlap * 0.60));
  return {
    score,
    breakdown: {
      scoringMethod: 'General job matching',
      semanticScore,
      normalizedSemanticScore,
      keywordOverlap,
      overlapCount,
      isTechnicalJob,
      isAdminJob,
      candidateHasTechnicalBackground,
      candidateHasAdminBackground,
    },
  };
}

export async function GET() {
  try {
    // 1. Get authenticated PlugMe user
    const authSupabase = await createAuthServerClient();
    const {
      data: { user },
      error: userError,
    } = await authSupabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { success: false, message: 'You must be signed into find matching jobs.' },
        { status: 401 }
      );
    }

    const supabase = createServerAdminClient();

    // 2. Require a real, parsed CV before matching at all
    const { data: masterCv, error: masterCvError } = await supabase
      .from('master_cvs')
      .select('id, is_parsed')
      .eq('user_id', user.id)
      .maybeSingle();

    if (masterCvError) {
      console.error('Failed to load master CV:', masterCvError.message);
      return NextResponse.json(
        { success: false, message: 'Could not verify your CV status.', error: masterCvError.message },
        { status: 500 }
      );
    }

    if (!masterCv) {
      return NextResponse.json(
        {
          success: false,
          message: 'Upload your CV before we can match you to jobs.',
        },
        { status: 400 }
      );
    }

    if (!masterCv.is_parsed) {
      return NextResponse.json(
        {
          success: false,
          message: 'Your CV is still being processed. Please try again shortly.',
        },
        { status: 400 }
      );
    }

    // 3. Load candidate profile
    const { data: profile, error: profileError } = await supabase
      .from('candidate_profiles')
      .select('summary, skills, experience, education, certifications')
      .eq('user_id', user.id)
      .maybeSingle();

    if (profileError) {
      console.error('Failed to load candidate profile:', profileError.message);
      return NextResponse.json(
        { success: false, message: 'Could not load your candidate profile.', error: profileError.message },
        { status: 500 }
      );
    }

    if (!profile) {
      return NextResponse.json(
        {
          success: false,
          message: 'Your candidate profile has not been created yet. Please complete your profile or upload your CV first.',
        },
        { status: 400 }
      );
    }

    const candidateProfile = profile as CandidateProfile;
    const candidateText = buildCandidateText(candidateProfile);

    if (!candidateText.trim()) {
      return NextResponse.json(
        { success: false, message: 'Your profile does not contain enough information to calculate job matches yet.' },
        { status: 400 }
      );
    }

    // 4. Generate candidate embedding
    const aiService = new GeminiService();
    const candidateEmbedding = await aiService.generateEmbedding(candidateText);

    // 5. Retrieve semantically relevant jobs
    const { data: matchedJobs, error: matchError } = await supabase.rpc('match_fresh_jobs', {
      query_embedding: candidateEmbedding,
      match_threshold: 0.20,
      match_count: 20,
    });

    if (matchError) {
      console.error('Job matching RPC failed:', matchError.message);
      return NextResponse.json(
        { success: false, message: 'Could not calculate job matches.', error: matchError.message },
        { status: 500 }
      );
    }

    // 6. Classify candidate background once (same for every job)
    const { candidateHasTechnicalBackground, candidateHasAdminBackground } =
      classifyCandidate(candidateText);

    // 7. Score each job using the real scoring formulas
    const jobs = ((matchedJobs ?? []) as MatchedJob[])
      .map((job) => {
        const jobText = `${job.title}\n${job.description}`.toLowerCase();
        const semanticScore = similarityToPercentage(job.similarity);
        const { isTechnicalJob, isAdminJob } = classifyJob(job);

        const matchingTechnicalTerms = isTechnicalJob
          ? countTermMatches(candidateText, TECHNICAL_TERMS).filter((term) =>
              jobText.includes(term)
            )
          : [];

        const overlapCount = calculateKeywordOverlap(candidateText, jobText);

        const scoring = calculateRealisticScore(
          semanticScore,
          isTechnicalJob,
          isAdminJob,
          candidateHasTechnicalBackground,
          candidateHasAdminBackground,
          matchingTechnicalTerms,
          overlapCount
        );

        return {
          id: job.id,
          title: job.title,
          company: job.company_name,
          location: job.location,
          salaryRange: job.salary_range,
          description: job.description,
          redirectUrl: job.redirect_url,
          matchScore: scoring.score,
          semanticSimilarity: semanticScore,
          scoreBreakdown: scoring.breakdown,
        };
      })
      .sort((a, b) => b.matchScore - a.matchScore);

    // 8. Return results
    return NextResponse.json({ success: true, count: jobs.length, jobs }, { status: 200 });
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : 'An unexpected error occurred while matching jobs.';
    console.error('Unhandled /api/match-jobs error:', errorMessage);
    return NextResponse.json(
      { success: false, message: 'Failed to calculate job matches.', error: errorMessage },
      { status: 500 }
    );
  }
}
