import { NextRequest, NextResponse } from 'next/server';
import { createAuthServerClient } from '@/lib/auth/supabase-server';
import { createServerAdminClient } from '@/lib/db/supabase-server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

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
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const supabaseAdmin = createServerAdminClient();

    const { data: profile, error: profileError } =
      await supabaseAdmin
        .from('candidate_profiles')
        .select(
          'summary, skills, experience, education, certifications'
        )
        .eq('user_id', user.id)
        .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { error: 'Candidate profile not found' },
        { status: 404 }
      );
    }

    const { data: job, error: jobError } =
      await supabaseAdmin
        .from('jobs')
        .select(
          'title, company, description, requirements'
        )
        .eq('id', jobId)
        .single();

    if (jobError || !job) {
      return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 }
      );
    }

    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
    });

    const finalScore = Number(matchScore ?? 0);

    const prompt = `
You are an AI match analyst for PlugMe.

IMPORTANT:
The PlugMe match score is already calculated by PlugMe's scoring algorithm.

The final score is FIXED at ${finalScore}%.

DO NOT recalculate the score.
DO NOT change the score.
DO NOT invent another score.

Your job is ONLY to explain why PlugMe produced this exact score.

PLUGME SCORE BREAKDOWN:

Final Score: ${finalScore}%

Scoring Method:
${scoreBreakdown?.scoringMethod || 'Standard'}

Semantic Score:
${scoreBreakdown?.semanticScore ?? 'N/A'}%

Keyword Overlap:
${scoreBreakdown?.keywordOverlap ?? 'N/A'}%

Technical Overlap:
${scoreBreakdown?.technicalOverlap ?? 'N/A'}%

Matching Technical Terms:
${JSON.stringify(
  scoreBreakdown?.matchingTechnicalTerms || []
)}

Keyword Overlap Count:
${scoreBreakdown?.overlapCount ?? 'N/A'}

Technical Job:
${scoreBreakdown?.isTechnicalJob ?? false}

Administrative Job:
${scoreBreakdown?.isAdminJob ?? false}

Candidate Has Technical Background:
${scoreBreakdown?.candidateHasTechnicalBackground ?? false}

Candidate Has Administrative Background:
${scoreBreakdown?.candidateHasAdminBackground ?? false}


CANDIDATE PROFILE:
${JSON.stringify(profile, null, 2)}


JOB:
Title: ${job.title}

Company: ${job.company}

Description:
${job.description || ''}

Requirements:
${JSON.stringify(job.requirements || [], null, 2)}


YOUR TASK:

Explain the existing ${finalScore}% score in simple language.

The explanation must be based ONLY on:

1. The supplied PlugMe score breakdown.
2. The candidate's actual profile.
3. The actual job information.

Do not invent skills, experience, education or certifications.

If something is not present in the candidate profile, treat it as missing or unclear.

Return ONLY valid JSON.

Use exactly this structure:

{
  "overallExplanation": "Short human-readable explanation of why the candidate received ${finalScore}%.",
  "scoreReason": "Explain specifically how the supplied scoring factors contributed to the existing ${finalScore}% score. Do not calculate a different score.",
  "strongMatches": ["Actual strong match"],
  "partialMatches": ["Actual partial match"],
  "missingAreas": ["Actual missing or weak requirement"],
  "recommendations": ["Practical recommendation based on the candidate's existing information"],
  "skillsAssessment": "strong",
  "experienceAssessment": "partial",
  "educationAssessment": "weak"
}

The assessment values MUST be exactly one of:

strong
partial
weak
`;

    const result = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
      },
    });

    const responseText = result.response.text()?.trim();

    console.log(
      'Gemini explanation response:',
      responseText
    );

    if (!responseText) {
      return NextResponse.json(
        {
          error:
            'Gemini returned an empty explanation response.',
        },
        { status: 502 }
      );
    }

    let explanationData;

    try {
      explanationData = JSON.parse(responseText);
    } catch (parseError) {
      console.error(
        'Failed to parse Gemini explanation JSON:',
        parseError
      );

      console.error(
        'Raw Gemini response:',
        responseText
      );

      return NextResponse.json(
        {
          error:
            'Gemini returned an invalid explanation response.',
        },
        { status: 502 }
      );
    }

    return NextResponse.json(explanationData);
  } catch (error) {
    console.error(
      'Explanation generation error:',
      error
    );

    return NextResponse.json(
      {
        error:
          'Failed to generate explanation. Check server logs.',
      },
      { status: 500 }
    );
  }
}