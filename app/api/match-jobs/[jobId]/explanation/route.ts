import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { withGeminiConcurrencyLimit } from '@/lib/ai/gemini-concurrency';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

async function generateExplanationWithRetry(prompt: string, maxRetries = 2) {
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
      console.log('[explanation] raw responseText:', JSON.stringify(responseText));
      const cleaned = responseText.replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(cleaned);
    } catch (err: any) {
      console.error(`[explanation] Gemini attempt ${attempt} failed:`, err?.message || err);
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

    const structuredPrompt = prompt + `

Respond ONLY with a JSON object in exactly this shape, no extra fields, no nested objects:
{
  "overallExplanation": "one paragraph summary of the overall fit",
  "scoreReason": "one paragraph explaining specifically why the score is what it is",
  "strongMatches": ["short bullet", "short bullet", "short bullet"],
  "partialMatches": ["short bullet", "short bullet"],
  "missingAreas": ["short bullet", "short bullet"],
  "skillsAssessment": "strong" | "partial" | "weak",
  "experienceAssessment": "strong" | "partial" | "weak",
  "educationAssessment": "strong" | "partial" | "weak"
}`;

    const data = await withGeminiConcurrencyLimit(() =>
      generateExplanationWithRetry(structuredPrompt)
    );
    return NextResponse.json(data);
  } catch (err: any) {
    console.error('[explanation] Final error:', err?.message || err, err?.status);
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