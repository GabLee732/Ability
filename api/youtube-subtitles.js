import { getTranslatedSubtitles } from '../server/youtubeSubtitleCore.mjs';

export default async function handler(req, res) {
  const videoId = req.query?.videoId || '';
  const lang = req.query?.lang || 'ko';
  const result = await getTranslatedSubtitles(videoId, lang);
  res.status(200).json(result);
}
