# FraudLens — Check before you trust.

An AI scam-message checker for people in Pakistan. Paste a message or upload a screenshot and get a verdict, risk score, red flags, English/Urdu explanation, action steps and a report draft. Includes a "Spot the Scam" quiz.

**Stack:** Vite + React · Vercel serverless functions (`/api`) · Google Gemini via `@google/genai`.
No database, no login. FraudLens does not store your messages. Messages are sent to Google Gemini for analysis; don't submit passwords or full card numbers.

## Setup

1. Install Node.js 18+ and the Vercel CLI: `npm i -g vercel`
2. Install dependencies: `npm install`
3. Get a Gemini API key at https://aistudio.google.com/apikey
4. Create a file named `.env.local` in the project root with `GEMINI_API_KEY`, `GEMINI_MODEL` and `GEMINI_FALLBACK_MODEL`:
   ```
   GEMINI_API_KEY=your-key
   GEMINI_MODEL=your-model-name
   GEMINI_FALLBACK_MODEL=optional-backup-model
   ```
   `GEMINI_FALLBACK_MODEL` is optional: if the main model is overloaded (HTTP 500/503) after 2 retries, FraudLens tries this model once. Requests give up after about 20 seconds.
   These are read **only** inside `/api` (never `VITE_` prefixed, never sent to the browser). `.env` and `.env.local` are git-ignored.

## Run locally

```bash
vercel dev
```
On first run, log in and accept the defaults (link or skip the project). Open http://localhost:3000.
`vercel dev` serves both the React app and `/api/*`. (Plain `npm run dev` only serves the frontend, so API calls will fail.)

## Deploy to Vercel

1. Push this folder to a Git repo and import it at https://vercel.com/new (framework preset: Vite), or run `vercel` then `vercel --prod`.
2. In **Project → Settings → Environment Variables**, add `GEMINI_API_KEY` and `GEMINI_MODEL`.
3. Redeploy. Done.

## API

- `POST /api/analyze` — `{ text?, image?: { data(base64), mimeType } }`. Text ≤ 2000 chars; image jpeg/png/webp ≤ 3 MB. Returns the analysis JSON. 400 on invalid input, 429 when rate-limited.
- `POST /api/quiz` — returns `{ questions: [5 × {message, answer, explanation}] }`; falls back to built-in questions if Gemini fails.

## Disclaimer

FraudLens is an AI second opinion and can be wrong. Always verify using official numbers.
