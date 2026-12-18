import { searchYouTubeViaApi } from '../server/youtubeSearchCore.mjs';

export default async function handler(req, res) {
  const q = req.query?.q || '';
  const maxResults = Number(req.query?.maxResults || 6);
  try {
    const result = await searchYouTubeViaApi(q, maxResults);
    res.status(200).json(result);
  } catch (err) {
    res.status(502).json({
      configured: true,
      items: [],
      message: err instanceof Error ? err.message : 'YouTube 프록시 요청 실패',
    });
  }
}
