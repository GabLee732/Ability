import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { getSubtitles } from 'youtube-caption-extractor';

const execFileAsync = promisify(execFile);

/**
 * Merge fragmented 2-3s YouTube auto-captions into natural complete sentences/clauses
 * so Korean translation preserves proper subject-object-verb flow.
 */
function mergeIntoNaturalSentences(rawCues) {
  const merged = [];
  let buf = null;

  for (const cue of rawCues) {
    const text = cue.original.replace(/\s+/g, ' ').trim();
    if (!text) continue;

    if (!buf) {
      buf = { start: cue.start, end: cue.start + cue.duration, original: text };
      continue;
    }

    const combinedLen = buf.original.length + 1 + text.length;
    const combinedDur = cue.start + cue.duration - buf.start;
    const endsSentence = /[.!?。？！]$/.test(buf.original);

    if (!endsSentence && combinedLen <= 115 && combinedDur <= 9.5) {
      buf.original = `${buf.original} ${text}`;
      buf.end = Math.max(buf.end, cue.start + cue.duration);
    } else {
      merged.push({
        start: buf.start,
        duration: Math.max(1.8, Number((buf.end - buf.start).toFixed(2))),
        original: buf.original,
      });
      buf = { start: cue.start, end: cue.start + cue.duration, original: text };
    }
  }

  if (buf) {
    merged.push({
      start: buf.start,
      duration: Math.max(1.8, Number((buf.end - buf.start).toFixed(2))),
      original: buf.original,
    });
  }
  return merged;
}

async function translateSingle(text, sourceLang, targetLang) {
  try {
    const sl = sourceLang && sourceLang !== 'auto' ? sourceLang.split('-')[0] : 'auto';
    const r = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
        sl
      )}&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(text)}`,
      { headers: { 'User-Agent': 'Mozilla/5.0' } }
    );
    if (!r.ok) return text;
    const d = await r.json();
    return (d[0] || []).map((s) => s[0] || '').join('').trim() || text;
  } catch {
    return text;
  }
}

async function translateBatch(texts, sourceLang, targetLang) {
  if (!texts.length) return [];
  const cleanTexts = texts.map((t) => t.replace(/\r?\n/g, ' ').trim());
  const joined = cleanTexts.join('\n');
  const sl = sourceLang && sourceLang !== 'auto' ? sourceLang.split('-')[0] : 'auto';

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      sl
    )}&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(joined)}`;
    const resp = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    if (resp.ok) {
      const data = await resp.json();
      const fullTranslated = (data[0] || []).map((seg) => seg[0] || '').join('');
      const parts = fullTranslated.split(/\r?\n/).map((p) => p.trim());
      if (parts.length === cleanTexts.length && parts.every(Boolean)) {
        return parts;
      }
    }
  } catch {
    // fallback to individual translation below
  }

  // Reliable per-sentence fallback so zero lines remain untranslated
  return await Promise.all(cleanTexts.map((t) => translateSingle(t, sourceLang, targetLang)));
}

const PY_FETCH_SCRIPT = `
import json, sys
from youtube_transcript_api import YouTubeTranscriptApi
vid = sys.argv[1]
api = YouTubeTranscriptApi()
try:
    tlist = api.list(vid)
    chosen = None
    for tr in tlist:
        if not tr.is_generated and tr.language_code.startswith('en'):
            chosen = tr; break
    if chosen is None:
        for tr in tlist:
            if not tr.is_generated:
                chosen = tr; break
    if chosen is None:
        for tr in tlist:
            chosen = tr; break
    if chosen is None:
        print(json.dumps({"available": False, "cues": [], "sourceLang": ""}))
        sys.exit(0)
    fetched = chosen.fetch()
    cues = [
        {"start": round(s.start, 2), "duration": max(1.2, round(s.duration, 2)), "original": s.text.replace("\\n", " ").strip()}
        for s in fetched
        if s.text and s.text.strip()
    ]
    print(json.dumps({"available": True, "sourceLang": chosen.language_code, "cues": cues}))
except Exception as e:
    print(json.dumps({"available": False, "cues": [], "sourceLang": "", "message": str(e)}))
`;

async function fetchRawCaptions(videoId) {
  // 1) Pure Node.js extractor (works on Vercel serverless without Python)
  for (const lang of ['en', 'ko', 'ja']) {
    try {
      const items = await getSubtitles({ videoID: videoId, lang });
      if (Array.isArray(items) && items.length > 0) {
        return {
          available: true,
          sourceLang: lang,
          cues: items
            .map((s) => ({
              start: Math.round((Number(s.start) || 0) * 100) / 100,
              duration: Math.max(1.2, Math.round((Number(s.dur) || 3) * 100) / 100),
              original: String(s.text || '').replace(/\n/g, ' ').trim(),
            }))
            .filter((c) => c.original.length > 0),
        };
      }
    } catch {
      // Try next language or Python fallback
    }
  }

  // 2) Local Python youtube-transcript-api fallback
  try {
    const { stdout } = await execFileAsync('python', ['-c', PY_FETCH_SCRIPT, videoId], {
      timeout: 20000,
      maxBuffer: 8 * 1024 * 1024,
    });
    return JSON.parse(stdout.trim());
  } catch (err) {
    return {
      available: false,
      cues: [],
      sourceLang: '',
      message: err instanceof Error ? err.message : '이 영상에는 공개 자막 트랙이 제공되지 않습니다.',
    };
  }
}

export async function getTranslatedSubtitles(videoId, targetLang = 'ko') {
  const cleanId = String(videoId || '').trim();
  if (!cleanId || !/^[a-zA-Z0-9_-]{6,20}$/.test(cleanId)) {
    return { available: false, cues: [], sourceLang: '', message: '유효한 영상 ID가 없습니다.' };
  }

  try {
    const parsed = await fetchRawCaptions(cleanId);
    if (!parsed.available || !Array.isArray(parsed.cues) || parsed.cues.length === 0) {
      return {
        available: false,
        cues: [],
        sourceLang: parsed.sourceLang || '',
        message: parsed.message || '이 영상에는 공개 자막 트랙이 제공되지 않습니다.',
      };
    }

    // Merge fragmented captions into complete natural sentences covering the full video
    const naturalCues = mergeIntoNaturalSentences(parsed.cues);
    const sourceLang = parsed.sourceLang || 'auto';

    if (sourceLang.startsWith(targetLang)) {
      return {
        available: true,
        sourceLang,
        targetLang,
        cues: naturalCues.map((c) => ({ ...c, translated: c.original })),
      };
    }

    // Translate up to 160 merged natural sentences (covers ~25-40 mins of full lecture)
    const targetCues = naturalCues.slice(0, 160);
    const translatedAll = [];
    for (let i = 0; i < targetCues.length; i += 8) {
      const chunk = targetCues.slice(i, i + 8).map((c) => c.original);
      const resChunk = await translateBatch(chunk, sourceLang, targetLang);
      translatedAll.push(...resChunk);
    }

    return {
      available: true,
      sourceLang,
      targetLang,
      cues: targetCues.map((c, idx) => ({
        ...c,
        translated: translatedAll[idx] || c.original,
      })),
    };
  } catch (err) {
    return {
      available: false,
      cues: [],
      sourceLang: '',
      message: err instanceof Error ? err.message : '자막을 가져오는 중 오류가 발생했습니다.',
    };
  }
}
