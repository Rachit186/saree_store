import { GoogleGenerativeAI, HarmBlockThreshold, HarmCategory } from '@google/generative-ai';

/**
 * Single place that talks to Google Gemini. Controllers import from here, never from the SDK,
 * so changing model, retry policy or safety settings is a one-file edit.
 */
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'missing-key');

// Block clearly harmful output (applies to chatbot replies, descriptions and generated images).
const safetySettings = [
  HarmCategory.HARM_CATEGORY_HARASSMENT,
  HarmCategory.HARM_CATEGORY_HATE_SPEECH,
  HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
  HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
].map((category) => ({ category, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE }));

/**
 * Text models. GEMINI_TEXT_MODEL may list SEVERAL names separated by commas; we try them in order and move on when one is
 * missing (404), rate-limited / out of free quota (429) or rejected (400/403). Default: a light model with a generous
 * free tier first, then the stronger one as a backup. Run `npm run check:gemini` to see what your key can use.
 */
export const textModelNames = () =>
  (process.env.GEMINI_TEXT_MODEL || 'gemini-3.5-flash-lite,gemini-3.8-flash').split(',').map((m) => m.trim()).filter(Boolean);

export const textModel = (config = {}) => (opts = {}) =>
  genAI.getGenerativeModel({ model: textModelNames()[0], safetySettings, generationConfig: config, ...opts });

export async function generateText(contents, { config = {}, systemInstruction } = {}) {
  let lastErr;
  const names = textModelNames();
  for (const name of names) {
    try {
      const model = genAI.getGenerativeModel({ model: name, safetySettings, generationConfig: config, ...(systemInstruction ? { systemInstruction } : {}) });
      return await withRetry(() => model.generateContent(contents), 2);
    } catch (err) {
      lastErr = err;
      const status = err.status || err.response?.status;
      console.warn(`[gemini] text model "${name}" failed (${status || 'no status'}); ${names.at(-1) === name ? 'no more models to try' : 'trying the next one'}`);
      if (![400, 403, 404, 429].includes(status)) throw err;
    }
  }
  throw lastErr;
}

/**
 * Image models change names often. GEMINI_IMAGE_MODEL can hold SEVERAL names separated by commas;
 * we try them in order and move on when one is missing (404), out of quota (429) or rejected (400/403).
 * Run `npm run check:gemini` to see which models your key can actually use.
 */
export const imageModelNames = () =>
  (process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-image,gemini-3.1-flash-lite-image,gemini-2.5-flash-image').split(',').map((m) => m.trim()).filter(Boolean);

let imageOverride = null;
export const __setImageGenerator = (fn) => { imageOverride = fn; }; // test hook: lets automated tests fake Gemini

export async function generateImage(parts) {
  if (imageOverride) return imageOverride(parts);
  let lastErr;
  for (const name of imageModelNames()) {
    try {
      const model = genAI.getGenerativeModel({ model: name, safetySettings });
      return await withRetry(() => model.generateContent(parts), 2);
    } catch (err) {
      lastErr = err;
      const status = err.status || err.response?.status;
      console.warn(`[gemini] image model "${name}" failed (${status || 'no status'}); ${imageModelNames().at(-1) === name ? 'no more models to try' : 'trying the next one'}`);
      if (![400, 403, 404, 429].includes(status)) throw err; // unexpected error: stop, do not hide it
    }
  }
  throw lastErr;
}

/**
 * Retry on transient errors (429 rate limit, 500/503 overload) with exponential backoff.
 * The free tier is rate-limited, so one polite retry hides most hiccups from shoppers.
 */
export async function withRetry(fn, attempts = 2) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try { return await fn(); } catch (err) {
      lastErr = err;
      const status = err.status || err.response?.status;
      const quotaZero = /limit:\s*0\b/.test(err.message || '');
      if (![429, 500, 503].includes(status) || quotaZero || i === attempts - 1) break;
      await new Promise((r) => setTimeout(r, 800 * 2 ** i));
    }
  }
  throw lastErr;
}

/**
 * Convert SDK errors into safe, friendly HTTP responses (never leak keys or raw API text to shoppers).
 * The REAL reason is always printed in the server terminal with a HINT line, so look there when something fails.
 */
export function geminiErrorResponse(err) {
  const status = err.status || err.response?.status;
  const msg = err.message || '';
  if (status === 429 && /limit:\s*0\b/.test(msg)) {
    console.error('[gemini] QUOTA IS ZERO for this model on your plan.\n  HINT: image generation needs billing enabled on your Google AI Studio project; light text models usually still work on the free tier.\n  Details:', msg.slice(0, 300));
    return { code: 503, message: 'The AI service is temporarily unavailable. Please try again later.' };
  }
  if (status === 429) {
    console.error('[gemini] Rate limited (too many requests). HINT: wait a minute; free tiers allow only a few requests per minute.\n  Details:', msg.slice(0, 300));
    return { code: 429, message: 'Our stylist is busy right now. Please try again in a minute.' };
  }
  if (status === 404) {
    console.error('[gemini] MODEL NOT FOUND or retired.\n  HINT: run `npm run check:gemini` and set GEMINI_TEXT_MODEL / GEMINI_IMAGE_MODEL in server/.env, then restart.\n  Details:', msg.slice(0, 300));
    return { code: 502, message: 'The AI service is being updated. Please try again later.' };
  }
  if (status === 400 || status === 401 || status === 403) {
    console.error('[gemini] Request or key rejected. HINT: check GEMINI_API_KEY and that the model name is valid.\n  Details:', msg.slice(0, 300));
    return { code: 502, message: 'The AI service is not configured correctly. Please contact the store.' };
  }
  console.error('[gemini] Unexpected error:', msg.slice(0, 300));
  return { code: 502, message: 'The AI service is unavailable. Please try again shortly.' };
}

/** Read the first image part of a generateContent result, if any. */
export const firstImagePart = (result) =>
  result.response.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData;
