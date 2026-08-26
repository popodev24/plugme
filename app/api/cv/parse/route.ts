import { NextResponse } from 'next/server';
import { processAndSaveCandidateProfile } from '@/lib/cv/parse';

export const maxDuration = 60;

export async function POST() {
  try {
    const result = await processAndSaveCandidateProfile();

    if (!result.success) {
      return NextResponse.json(result, { status: 400 });
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Internal server error during CV parsing.';
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}