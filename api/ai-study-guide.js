import { generateAiStudyGuide } from '../server/geminiCore.mjs';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const result = await generateAiStudyGuide(body);
    res.status(200).json(result);
  } catch (err) {
    res.status(502).json({
      configured: true,
      guide: null,
      message: err instanceof Error ? err.message : 'Gemini 정리본 생성 실패',
    });
  }
}
