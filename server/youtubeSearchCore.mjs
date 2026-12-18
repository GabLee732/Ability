import fs from 'node:fs';
import path from 'node:path';

/**
 * Load YOUTUBE_API_KEY from .env.local or .env if not already present in process.env.
 */
export function getYouTubeApiKey() {
  if (process.env.YOUTUBE_API_KEY) {
    return process.env.YOUTUBE_API_KEY.trim();
  }
  for (const filename of ['.env.local', '.env']) {
    const filePath = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;
    const content = fs.readFileSync(filePath, 'utf8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx === -1) continue;
      const key = line.slice(0, eqIdx).trim();
      const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
      if (key === 'YOUTUBE_API_KEY' && val) {
        return val;
      }
    }
  }
  return '';
}

/**
 * Query YouTube Data API v3 (videoEmbeddable=true) and normalize into Ability KnowledgeItem format.
 */
export async function searchYouTubeViaApi(query, maxResults = 6) {
  const apiKey = getYouTubeApiKey();
  if (!apiKey) {
    return {
      configured: false,
      items: [],
      message: 'YOUTUBE_API_KEY가 설정되지 않았습니다. .env.local 파일에 키를 추가해 주세요.',
    };
  }

  const q = String(query || '').trim();
  if (!q) {
    return { configured: true, items: [] };
  }

  const apiUrl = new URL('https://www.googleapis.com/youtube/v3/search');
  apiUrl.searchParams.set('part', 'snippet');
  apiUrl.searchParams.set('type', 'video');
  apiUrl.searchParams.set('videoEmbeddable', 'true');
  apiUrl.searchParams.set('safeSearch', 'moderate');
  apiUrl.searchParams.set('maxResults', String(Math.min(12, Math.max(1, Number(maxResults) || 6))));
  apiUrl.searchParams.set('q', q);
  apiUrl.searchParams.set('key', apiKey);

  const resp = await fetch(apiUrl.toString());
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`YouTube API error (${resp.status}): ${errText.slice(0, 200)}`);
  }

  const data = await resp.json();
  const items = (data.items || [])
    .filter((it) => it?.id?.videoId && it?.snippet)
    .map((it) => {
      const videoId = it.id.videoId;
      const snippet = it.snippet;
      return {
        id: `yt-api-${videoId}`,
        title: snippet.title,
        creator: snippet.channelTitle || 'YouTube',
        platform: 'youtube',
        category: q,
        difficulty: '기초',
        durationMinutes: 20,
        url: `https://www.youtube.com/watch?v=${videoId}`,
        embedUrl: `https://www.youtube.com/embed/${videoId}`,
        thumbnailColor: 'from-[#2CFF05]/25 to-[#121212]',
        summary: [
          snippet.description?.trim() || `'${q}' 검색으로 찾은 임베드 가능 유튜브 영상입니다.`,
          '영상 시청 후 AI 정리본과 실행 과제를 생성해 학습을 이어가세요.',
        ],
        prerequisites: [],
        tags: [q, 'YouTube API', '실시간검색'],
      };
    });

  return { configured: true, items };
}
