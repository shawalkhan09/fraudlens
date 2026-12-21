import { Type } from '@google/genai';
import { getClient, getModel } from './_gemini.js';
import { QUIZ_SYSTEM_PROMPT } from './prompts/quiz.js';
import { QUIZ_FALLBACK } from './quiz-fallback.js';

const schema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      message: { type: Type.STRING },
      answer: { type: Type.STRING, enum: ['SCAM', 'SAFE'] },
      explanation: { type: Type.STRING },
    },
    required: ['message', 'answer', 'explanation'],
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  try {
    const ai = getClient();
    const response = await ai.models.generateContent({
      model: getModel(),
      contents: 'Create the quiz now.',
      config: {
        systemInstruction: QUIZ_SYSTEM_PROMPT,
        responseMimeType: 'application/json',
        responseSchema: schema,
        temperature: 1,
      },
    });
    const questions = JSON.parse(response.text);
    const valid =
      Array.isArray(questions) &&
      questions.length === 5 &&
      questions.every((q) => q && typeof q.message === 'string' && ['SCAM', 'SAFE'].includes(q.answer) && typeof q.explanation === 'string');
    if (!valid) throw new Error('bad-shape');
    return res.status(200).json({ questions, source: 'ai' });
  } catch (err) {
    console.error('quiz failed, using fallback:', err?.status || '', err?.name || '');
    return res.status(200).json({ questions: QUIZ_FALLBACK, source: 'fallback' });
  }
}
