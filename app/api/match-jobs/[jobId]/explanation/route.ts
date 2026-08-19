import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { withGeminiConcurrencyLimit } from '@/lib/ai/gemini-concurrency';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

async function generateExplanationWithRetry(prompt: string, maxRetries = 2) {
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      responseMimeType: 'application/json',
    },
  });

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      });

      const responseText = result.response.text();
      const cleaned = responseText.replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(cleaned);
    } catch (err: any) {
      const isLastAttempt = attempt === maxRetries;
      if (isLastAttempt) throw err;

      const backoffMs = (attempt + 1) * 3000;
      await delay(backoffMs);
    }
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await params;
    const body = await request.json();
    const { prompt } = body;

    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      );
    }

    const data = await withGeminiConcurrencyLimit(() =>
      generateExplanationWithRetry(prompt)
    );

    return NextResponse.json(data);
  } catch (err: any) {
    const isQuotaError =
      err?.status === 429 ||
      err?.message?.includes('429') ||
      err?.message?.includes('RESOURCE_EXHAUSTED') ||
      err?.message?.includes('quota');

    if (isQuotaError) {
      return NextResponse.json(
        { error: 'Daily AI explanation limit reached. Free tier quota resets daily at 00:00 UTC (02:00 SAST).' },
        { status: 429 }
      );
    }

    return NextResponse.json(
      { error: 'Could not generate an explanation right now. Please try again in a moment.' },
      { status: 500 }
    );
  }
}
