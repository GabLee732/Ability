import { answerAiTutorQuestion } from '../server/geminiCore.mjs';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const result = await answerAiTutorQuestion(body);
    res.status(200).json(result);
  } catch (err) {
    res.status(502).json({
      configured: true,
      answer: null,
      message: err instanceof Error ? err.message : 'Gemini Q&A 응답 실패',
    });
  }
}
