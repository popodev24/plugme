/**
 * Interface contract for AI service providers.
 */
export interface AIService {
  name: string;
  generateEmbedding(text: string): Promise<number[]>;
}