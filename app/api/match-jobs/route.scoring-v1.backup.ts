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

type JobScore = {
  score: number;
  reason: string;
};

function buildCandidateText(profile: CandidateProfile): string {
  const sections: string[] = [];

  if (profile.summary?.trim()) {
    sections.push(`Professional Summary:\n${profile.summary.trim()}`);
  }

  if (profile.skills && profile.skills.length > 0) {
    sections.push(
      `Skills:\n${profile.skills.filter(Boolean).join(', ')}`
    );
  }

  if (profile.experience) {
    sections.push(
      `Work Experience:\n${JSON.stringify(profile.experience)}`
    );
  }

  if (profile.education) {
    sections.push(
      `Education:\n${JSON.stringify(profile.education)}`
    );
  }

  if (profile.certifications && profile.certifications.length > 0) {
    sections.push(
      `Certifications:\n${profile.certifications.filter(Boolean).join(', ')}`
    );
  }

  return sections.join('\n\n');
}

function similarityToPercentage(similarity: number): number {
  return Math.min(Math.max(Math.round(similarity * 100), 0), 100);
}

/**
 * Calculates a realistic suitability score.
 *
 * Vector similarity is used only as one signal.
 * It is NOT treated as the final match percentage.
 */
function calculateRealisticScore(
  profile: CandidateProfile,
  job: MatchedJob
): JobScore {
  const jobText = `${job.title}\n${job.description}`.toLowerCase();

  const candidateSkills = (profile.skills ?? [])
    .filter(Boolean)
    .map((skill) => skill.toLowerCase().trim())
    .filter((skill) => skill.length >= 2);

  const candidateExperienceText = profile.experience
    ? JSON.stringify(profile.experience).toLowerCase()
    : '';

  const candidateSummary = (profile.summary ?? '').toLowerCase();

  const candidateText = `
    ${candidateSummary}
    ${candidateSkills.join(' ')}
    ${candidateExperienceText}
  `.toLowerCase();

  /*
   * ---------------------------------------------------------
   * 1. Skill relevance
   * ---------------------------------------------------------
   *
   * We look for actual candidate skills in the vacancy.
   */
  let matchedSkills = 0;

  for (const skill of candidateSkills) {
    if (jobText.includes(skill)) {
      matchedSkills++;
    }
  }

  const skillScore =
    candidateSkills.length > 0
      ? Math.min(matchedSkills / Math.min(candidateSkills.length, 8), 1)
      : 0;

  /*
   * ---------------------------------------------------------
   * 2. Role relevance
   * ---------------------------------------------------------
   *
   * Compare important words from the job title against the
   * candidate's actual profile.
   */
  const titleWords = job.title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(
      (word) =>
        word.length >= 4 &&
        ![
          'senior',
          'junior',
          'developer',
          'engineer',
          'specialist',
          'manager',
          'consultant',
          'assistant',
          'officer',
          'coordinator',
        ].includes(word)
    );

  let roleMatches = 0;

  for (const word of titleWords) {
    if (candidateText.includes(word)) {
      roleMatches++;
    }
  }

  const roleScore =
    titleWords.length > 0
      ? Math.min(roleMatches / titleWords.length, 1)
      : 0;

  /*
   * ---------------------------------------------------------
   * 3. Experience relevance
   * ---------------------------------------------------------
   */
  const experienceScore =
    candidateExperienceText.length > 0
      ? calculateExperienceRelevance(
          candidateExperienceText,
          jobText
        )
      : 0;

  /*
   * ---------------------------------------------------------
   * 4. Education relevance
   * ---------------------------------------------------------
   */
  const educationText = profile.education
    ? JSON.stringify(profile.education).toLowerCase()
    : '';

  const educationScore =
    educationText.length > 0 &&
    jobText.includes('degree') &&
    educationText.includes('degree')
      ? 1
      : jobText.includes('grade 12') &&
          educationText.includes('grade 12')
        ? 1
        : 0;

  /*
   * ---------------------------------------------------------
   * 5. Original vector similarity
   * ---------------------------------------------------------
   *
   * Keep it, but give it a small influence.
   */
  const semanticScore = Math.min(
    Math.max(job.similarity, 0),
    1
  );

  /*
   * ---------------------------------------------------------
   * Final score
   * ---------------------------------------------------------
   *
   * Role       25%
   * Skills     35%
   * Experience 25%
   * Education  10%
   * Semantic    5%
   */
  const rawScore =
    roleScore * 0.25 +
    skillScore * 0.35 +
    experienceScore * 0.25 +
    educationScore * 0.10 +
    semanticScore * 0.05;

  let score = Math.round(rawScore * 100);

  /*
   * Prevent semantically similar but obviously unrelated jobs
   * from receiving misleadingly high scores.
   *
   * If there is effectively no role, skill, or experience
   * relevance, cap the score aggressively.
   */
  const practicalRelevance =
    roleScore * 0.45 +
    skillScore * 0.35 +
    experienceScore * 0.20;

  if (practicalRelevance < 0.10) {
    score = Math.min(score, 15);
  } else if (practicalRelevance < 0.20) {
    score = Math.min(score, 30);
  } else if (practicalRelevance < 0.35) {
    score = Math.min(score, 45);
  }

  return {
    score: Math.min(Math.max(score, 0), 100),
    reason: `role=${Math.round(roleScore * 100)}%, skills=${Math.round(skillScore * 100)}%, experience=${Math.round(experienceScore * 100)}%, education=${Math.round(educationScore * 100)}%, semantic=${similarityToPercentage(job.similarity)}%`,
  };
}

function calculateExperienceRelevance(
  experienceText: string,
  jobText: string
): number {
  const importantJobWords = jobText
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(
      (word) =>
        word.length >= 5 &&
        ![
          'about',
          'role',
          'responsibilities',
          'experience',
          'required',
          'requirements',
          'successful',
          'company',
          'develop',
          'development',
          'working',
          'knowledge',
          'skills',
          'position',
          'candidate',
          'including',
          'business',
          'support',
          'provide',
          'maintain',
          'services',
        ].includes(word)
    );

  const uniqueWords = [...new Set(importantJobWords)].slice(0, 40);

  if (uniqueWords.length === 0) {
    return 0;
  }

  let matches = 0;

  for (const word of uniqueWords) {
    if (experienceText.includes(word)) {
      matches++;
    }
  }

  return Math.min(matches / 8, 1);
}

export async function GET() {
  try {
    // ---------------------------------------------------------
    // 1. Get authenticated PlugMe user
    // ---------------------------------------------------------
    const authSupabase = await createAuthServerClient();

    const {
      data: { user },
      error: userError,
    } = await authSupabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        {
          success: false,
          message: 'You must be signed in to find matching jobs.',
        },
        { status: 401 }
      );
    }

    // ---------------------------------------------------------
    // 2. Load candidate profile
    // ---------------------------------------------------------
    const supabase = createServerAdminClient();

    const { data: profile, error: profileError } = await supabase
      .from('candidate_profiles')
      .select(
        'summary, skills, experience, education, certifications'
      )
      .eq('user_id', user.id)
      .maybeSingle();

    if (profileError) {
      console.error(
        'Failed to load candidate profile:',
        profileError.message
      );

      return NextResponse.json(
        {
          success: false,
          message: 'Could not load your candidate profile.',
          error: profileError.message,
        },
        { status: 500 }
      );
    }

    if (!profile) {
      return NextResponse.json(
        {
          success: false,
          message:
            'Your candidate profile has not been created yet. Please complete your profile or upload your CV first.',
        },
        { status: 400 }
      );
    }

    const candidateProfile = profile as CandidateProfile;

    // ---------------------------------------------------------
    // 3. Build candidate representation
    // ---------------------------------------------------------
    const candidateText = buildCandidateText(candidateProfile);

    if (!candidateText.trim()) {
      return NextResponse.json(
        {
          success: false,
          message:
            'Your profile does not contain enough information to calculate job matches yet.',
        },
        { status: 400 }
      );
    }

    // ---------------------------------------------------------
    // 4. Generate candidate embedding
    // ---------------------------------------------------------
    const aiService = new GeminiService();

    const candidateEmbedding =
      await aiService.generateEmbedding(candidateText);

    // ---------------------------------------------------------
    // 5. Retrieve semantically relevant jobs
    // ---------------------------------------------------------
    const { data: matchedJobs, error: matchError } =
      await supabase.rpc('match_jobs', {
        query_embedding: candidateEmbedding,
        match_threshold: 0.20,
        match_count: 20,
      });

    if (matchError) {
      console.error(
        'Job matching RPC failed:',
        matchError.message
      );

      return NextResponse.json(
        {
          success: false,
          message: 'Could not calculate job matches.',
          error: matchError.message,
        },
        { status: 500 }
      );
    }

    // ---------------------------------------------------------
    // 6. Calculate REAL suitability score
    // ---------------------------------------------------------
    const jobs = ((matchedJobs ?? []) as MatchedJob[])
      .map((job) => {
        const scoring = calculateRealisticScore(
          candidateProfile,
          job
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
          semanticSimilarity: similarityToPercentage(
            job.similarity
          ),
        };
      })
      .sort((a, b) => b.matchScore - a.matchScore);

    // ---------------------------------------------------------
    // 7. Return results
    // ---------------------------------------------------------
    return NextResponse.json(
      {
        success: true,
        count: jobs.length,
        jobs,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error
        ? error.message
        : 'An unexpected error occurred while matching jobs.';

    console.error(
      'Unhandled /api/match-jobs error:',
      errorMessage
    );

    return NextResponse.json(
      {
        success: false,
        message: 'Failed to calculate job matches.',
        error: errorMessage,
      },
      { status: 500 }
    );
  }
}
