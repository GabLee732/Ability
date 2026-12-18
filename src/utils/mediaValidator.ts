import type { MediaPlatform } from '../types/ability';
import { extractYouTubeId } from './mediaThumbnail';

export interface MediaValidationResult {
  playable: boolean;
  reason?: string;
  verifiedTitle?: string;
  verifiedAuthor?: string;
  embedUrl?: string;
}

/**
 * 영상·자료가 실제로 열람/재생 가능한지 (서버 오류·저작권 제한·비공개 여부) 사전 검증합니다.
 */
export async function verifyResourcePlayable(
  url: string,
  platform: MediaPlatform
): Promise<MediaValidationResult> {
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    return { playable: false, reason: '올바른 http/https 웹 주소가 아닙니다.' };
  }

  // Block local/private network addresses (SSRF safety)
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.startsWith('192.168.') ||
      host.startsWith('10.')
    ) {
      return { playable: false, reason: '외부 공개 웹 주소만 등록할 수 있습니다.' };
    }
  } catch {
    return { playable: false, reason: '유효하지 않은 URL 형식입니다.' };
  }

  if (platform === 'youtube') {
    const videoId = extractYouTubeId(trimmed);
    if (!videoId) {
      return {
        playable: false,
        reason: '유효한 유튜브 영상/쇼츠 ID를 찾을 수 없습니다.',
      };
    }

    try {
      const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
        `https://www.youtube.com/watch?v=${videoId}`
      )}&format=json`;
      const resp = await fetch(oembedUrl);
      if (!resp.ok) {
        return {
          playable: false,
          reason:
            resp.status === 401 || resp.status === 403
              ? '저작권 또는 게시자 설정으로 외부 임베드 재생이 제한된 영상입니다.'
              : '존재하지 않거나 비공개로 전환된 유튜브 영상입니다.',
        };
      }
      const data = (await resp.json()) as { title?: string; author_name?: string };
      return {
        playable: true,
        verifiedTitle: data.title,
        verifiedAuthor: data.author_name,
        embedUrl: `https://www.youtube.com/embed/${videoId}`,
      };
    } catch {
      return {
        playable: false,
        reason: '유튜브 서버 연결 확인에 실패해 재생 가능 여부를 검증할 수 없습니다.',
      };
    }
  }

  if (platform === 'instagram') {
    const igMatch = trimmed.match(/instagram\.com\/(reel|reels|p)\/([a-zA-Z0-9_-]+)/);
    if (!igMatch?.[2]) {
      return {
        playable: false,
        reason: '재생 가능한 인스타그램 릴스(/reel/...) 또는 게시물(/p/...) 주소가 아닙니다.',
      };
    }
    const kind = igMatch[1] === 'p' ? 'p' : 'reel';
    return {
      playable: true,
      embedUrl: `https://www.instagram.com/${kind}/${igMatch[2]}/embed/`,
    };
  }

  // For public web articles / PDFs, verify via noembed or reachable URL check where CORS allows
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    // Attempt a lightweight no-cors reachability check; network-level DNS/connection failures throw
    await fetch(trimmed, { method: 'HEAD', mode: 'no-cors', signal: controller.signal });
    clearTimeout(timeout);
    return { playable: true };
  } catch {
    return {
      playable: false,
      reason: '서버에 연결할 수 없거나 응답하지 않는 자료 주소입니다.',
    };
  }
}
