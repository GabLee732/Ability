import http from 'node:http';
import { getYouTubeApiKey, searchYouTubeViaApi } from './youtubeSearchCore.mjs';
import { getTranslatedSubtitles } from './youtubeSubtitleCore.mjs';
import {
  answerAiTutorQuestion,
  generateAiStudyGuide,
  getEnvValue,
} from './geminiCore.mjs';

const PORT = Number(process.env.PROXY_PORT || 4000);

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 5 * 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);

  if (reqUrl.pathname === '/api/health') {
    sendJson(res, 200, {
      ok: true,
      youtubeConfigured: Boolean(getYouTubeApiKey()),
      geminiConfigured: Boolean(getEnvValue('GEMINI_API_KEY')),
    });
    return;
  }

  if (reqUrl.pathname === '/api/youtube-search') {
    const q = reqUrl.searchParams.get('q') || '';
    const maxResults = reqUrl.searchParams.get('maxResults') || '6';
    try {
      const result = await searchYouTubeViaApi(q, Number(maxResults));
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 502, {
        configured: true,
        items: [],
        message: err instanceof Error ? err.message : 'YouTube 프록시 요청 실패',
      });
    }
    return;
  }

  if (reqUrl.pathname === '/api/youtube-subtitles') {
    const videoId = reqUrl.searchParams.get('videoId') || '';
    const lang = reqUrl.searchParams.get('lang') || 'ko';
    const result = await getTranslatedSubtitles(videoId, lang);
    sendJson(res, 200, result);
    return;
  }

  if (reqUrl.pathname === '/api/ai-study-guide' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const result = await generateAiStudyGuide(body);
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 502, {
        configured: Boolean(getEnvValue('GEMINI_API_KEY')),
        guide: null,
        message: err instanceof Error ? err.message : 'Gemini 정리본 생성 실패',
      });
    }
    return;
  }

  if (reqUrl.pathname === '/api/ai-qa' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const result = await answerAiTutorQuestion(body);
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 502, {
        configured: Boolean(getEnvValue('GEMINI_API_KEY')),
        answer: null,
        message: err instanceof Error ? err.message : 'Gemini Q&A 응답 실패',
      });
    }
    return;
  }

  sendJson(res, 404, { error: 'Not Found' });
});

server.listen(PORT, () => {
  const ytConfigured = Boolean(getYouTubeApiKey());
  const geminiConfigured = Boolean(getEnvValue('GEMINI_API_KEY'));
  console.log(
    `[Ability Proxy] listening on http://localhost:${PORT} (YOUTUBE: ${
      ytConfigured ? 'on' : 'off'
    }, GEMINI: ${geminiConfigured ? 'on' : 'off'})`
  );
});
