import { GoogleGenAI } from '@google/genai';

// The key is read ONLY here, on the server.
export function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('missing-key');
  return new GoogleGenAI({ apiKey });
}

export function getModel() {
  const model = process.env.GEMINI_MODEL;
  if (!model || !model.trim()) throw new Error('missing-model');
  return model.trim();
}

export function isRateLimit(err) {
  const status = err?.status ?? err?.code ?? err?.error?.code;
  const msg = String(err?.message || '');
  return status === 429 || /RESOURCE_EXHAUSTED|\b429\b/.test(msg);
}

export function isModelMissing(err) {
  return err?.message === 'missing-model';
}
