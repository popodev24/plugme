import { NextResponse } from 'next/server';
import { uploadMasterCV } from '@/lib/cv/upload';

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const result = await uploadMasterCV(formData);

    if (!result.success) {
      return NextResponse.json(result, { status: 400 });
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Internal server error.';
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to process CV upload request.',
        error: message,
      },
      { status: 500 }
    );
  }
}