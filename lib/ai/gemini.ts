import { GoogleGenAI } from '@google/genai';
import { AIService } from './ai.interface';

export class GeminiService implements AIService {
  public name = 'Gemini';
  private ai: GoogleGenAI;
  private readonly modelName = 'gemini-embedding-2';
  private readonly targetDimension = 768;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is missing from environment variables.');
    }
    this.ai = new GoogleGenAI({ apiKey });
  }

  /**
   * Generates a 768-dimensional vector embedding for text using gemini-embedding-2.
   */
  public async generateEmbedding(text: string): Promise<number[]> {
    if (!text || text.trim().length === 0) {
      throw new Error('Cannot generate embedding for empty text input.');
    }

    const response = await this.ai.models.embedContent({
      model: this.modelName,
      contents: text,
      config: {
        outputDimensionality: this.targetDimension,
      },
    });

    const values = response.embeddings?.[0]?.values;

    if (!values || !Array.isArray(values)) {
      throw new Error(
        `Gemini API returned an invalid response structure for model '${this.modelName}'.`
      );
    }

    if (values.length !== this.targetDimension) {
      throw new Error(
        `Embedding dimension mismatch: expected exactly ${this.targetDimension} dimensions from '${this.modelName}', but received ${values.length}.`
      );
    }

    return values;
  }
}