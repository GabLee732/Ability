import { getYouTubeApiKey } from '../server/youtubeSearchCore.mjs';
import { getEnvValue } from '../server/geminiCore.mjs';

export default function handler(req, res) {
  res.status(200).json({
    ok: true,
    youtubeConfigured: Boolean(getYouTubeApiKey()),
    geminiConfigured: Boolean(getEnvValue('GEMINI_API_KEY')),
  });
}
