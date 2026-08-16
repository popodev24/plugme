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
  const percentage = Math.round(similarity * 100);

  return Math.min(Math.max(percentage, 0), 100);
}

export async function GET() {
  try {
    // ---------------------------------------------------------
    // 1. Get the currently authenticated PlugMe user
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
    // 2. Get the candidate profile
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

    // ---------------------------------------------------------
    // 3. Build a searchable representation of the candidate
    // ---------------------------------------------------------
    const candidateText = buildCandidateText(
      profile as CandidateProfile
    );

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
    // 4. Generate the candidate's 768-dimensional embedding
    //    using the existing Gemini service
    // ---------------------------------------------------------
    const aiService = new GeminiService();

    const candidateEmbedding =
      await aiService.generateEmbedding(candidateText);

    // ---------------------------------------------------------
    // 5. Ask PostgreSQL/pgvector to find similar vacancies
    // ---------------------------------------------------------
    const { data: matchedJobs, error: matchError } =
      await supabase.rpc('match_jobs', {
        query_embedding: candidateEmbedding,
        match_threshold: 0.3,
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
    // 6. Convert similarity into a dashboard-friendly match score
    // ---------------------------------------------------------
    const jobs = ((matchedJobs ?? []) as MatchedJob[]).map((job) => ({
      id: job.id,
      title: job.title,
      company: job.company_name,
      location: job.location,
      salaryRange: job.salary_range,
      description: job.description,
      redirectUrl: job.redirect_url,
      matchScore: similarityToPercentage(job.similarity),
    }));

    // ---------------------------------------------------------
    // 7. Return the real matching jobs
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