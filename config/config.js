import OpenAI from 'openai';
import 'dotenv/config';

if (!process.env.OPENAI_API_KEY) {
  throw new Error('OPENAI_API_KEY is missing. Add it to your .env file.');
}

export const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
export const chatModel = process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini';
export const embeddingModel = process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small';
