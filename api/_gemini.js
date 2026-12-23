import { GoogleGenAI, ThinkingLevel } from '@google/genai';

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

// ---- Server-side logging helpers (never log the key, headers or other env vars) ----
function redact(str) {
  const key = process.env.GEMINI_API_KEY;
  return key ? String(str).split(key).join('[REDACTED]') : String(str);
}

function safeStringify(value) {
  const seen = new WeakSet();
  try {
    return redact(
      JSON.stringify(value, (k, v) => {
        if (/^(headers?|authorization|apikey|api_key|x-goog-api-key)$/i.test(k)) return '[omitted]';
        if (typeof v === 'object' && v !== null) {
          if (seen.has(v)) return '[circular]';
          seen.add(v);
        }
        return v;
      })
    );
  } catch {
    return '[unserializable]';
  }
}

export function logRequestConfig() {
  console.log('GEMINI_API_KEY set:', Boolean(process.env.GEMINI_API_KEY));
  console.log('GEMINI_MODEL:', process.env.GEMINI_MODEL);
}

export function logGeminiError(label, err) {
  console.error(`[${label}] error name:`, err?.name);
  console.error(`[${label}] error message:`, redact(err?.message));
  const status = err?.status ?? err?.code;
  if (status !== undefined) console.error(`[${label}] error status/code:`, status);
  for (const field of ['error', 'details', 'response']) {
    if (err?.[field] !== undefined) console.error(`[${label}] error.${field}:`, safeStringify(err[field]));
  }
  console.error(`[${label}] error stack:`, redact(err?.stack));
}

// ---- Resilient Gemini call: retry on overload, timeouts, optional fallback model ----
const RETRY_WAITS_MS = [1000, 2000]; // up to 2 retries after the first attempt (500/503 only)
const TOTAL_LIMIT_MS = 55000; // all attempts + fallback
const TIMEOUT_IMAGE_MS = 45000; // per attempt, request with an image
const TIMEOUT_TEXT_MS = 25000; // per attempt, text only
const MIN_ATTEMPT_MS = 3000; // don't start a new attempt with less time left than this

export function getStatus(err) {
  const s = Number(err?.status ?? err?.code ?? err?.error?.code);
  if (Number.isInteger(s) && s >= 100 && s < 600) return s;
  const m = /"code"\s*:\s*(\d{3})|\b(5\d\d)\b/.exec(String(err?.message || ''));
  return m ? Number(m[1] || m[2]) : undefined;
}

export function isTimeout(err) {
  return err?.name === 'AbortError' || err?.name === 'TimeoutError' || /aborted|timed? ?out/i.test(String(err?.message || ''));
}

const isRetryable = (err) => !isTimeout(err) && [500, 503].includes(getStatus(err));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function isUnavailable(err) {
  return !isTimeout(err) && getStatus(err) === 503;
}

function hasImage(contents) {
  const list = Array.isArray(contents) ? contents : [];
  return list.some((c) => c?.parts?.some?.((p) => p?.inlineData));
}

// Lowest/fastest thinking setting. Gemini 2.5 uses thinkingBudget (0 = off, Pro cannot be off);
// Gemini 3+ uses thinkingLevel (cannot be turned off, LOW is the lowest level all models accept).
function thinkingConfigFor(model) {
  if (/gemini-2\.5-pro/i.test(model)) return { thinkingBudget: 128 };
  if (/gemini-2\.5/i.test(model)) return { thinkingBudget: 0 };
  return { thinkingLevel: ThinkingLevel.LOW };
}

// params: { contents, config }. Model comes from GEMINI_MODEL, then GEMINI_FALLBACK_MODEL.
export async function generateWithRetry(params) {
  const ai = getClient();
  const model = getModel();
  const perAttempt = hasImage(params.contents) ? TIMEOUT_IMAGE_MS : TIMEOUT_TEXT_MS;
  const started = Date.now();
  const remaining = () => TOTAL_LIMIT_MS - (Date.now() - started);

  const attempt = async (m, withThinking = true) => {
    const t0 = Date.now();
    const limit = Math.min(perAttempt, remaining());
    const config = { ...params.config, abortSignal: AbortSignal.timeout(limit) };
    if (withThinking) config.thinkingConfig = thinkingConfigFor(m);
    try {
      const response = await ai.models.generateContent({ ...params, model: m, config });
      console.log(`Gemini attempt OK on ${m} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
      return response;
    } catch (err) {
      console.warn(`Gemini attempt FAILED on ${m} after ${((Date.now() - t0) / 1000).toFixed(1)}s (${isTimeout(err) ? 'timeout' : getStatus(err) ?? err?.name})`);
      // Model rejected the thinking setting: retry once without it.
      if (withThinking && getStatus(err) === 400 && /think/i.test(String(err?.message || ''))) {
        console.warn(`Model ${m} rejected the thinking setting; retrying without it`);
        return attempt(m, false);
      }
      throw err;
    }
  };

  let lastErr;
  for (let i = 0; i <= RETRY_WAITS_MS.length; i++) {
    try {
      const response = await attempt(model);
      console.log(`Gemini answered with model: ${model}${i ? ` (after ${i} retr${i === 1 ? 'y' : 'ies'})` : ''}`);
      return response;
    } catch (err) {
      lastErr = err;
      if (isTimeout(err)) break; // slow again if repeated: go straight to the fallback model
      if (!isRetryable(err)) throw err; // 400/401/403/404/429 etc: never retry
      const wait = RETRY_WAITS_MS[i];
      if (wait === undefined || remaining() <= wait + MIN_ATTEMPT_MS) break;
      console.warn(`Gemini ${getStatus(err)} on ${model}; retry ${i + 1}/${RETRY_WAITS_MS.length} in ${wait}ms`);
      await sleep(wait);
    }
  }

  const fallback = process.env.GEMINI_FALLBACK_MODEL?.trim();
  if (fallback && fallback !== model && remaining() >= MIN_ATTEMPT_MS) {
    console.warn(`Gemini failing on ${model}; trying fallback model ${fallback} (${(remaining() / 1000).toFixed(0)}s left)`);
    try {
      const response = await attempt(fallback);
      console.log(`Gemini answered with fallback model: ${fallback}`);
      return response;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}
