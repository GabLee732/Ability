import type { KnowledgeItem } from '../types/ability';

export function extractYouTubeId(urlOrEmbed?: string): string | null {
  if (!urlOrEmbed) return null;
  const match = urlOrEmbed.match(/(?:embed\/|v=|youtu\.be\/|shorts\/)([a-zA-Z0-9_-]{6,})/);
  return match?.[1] ?? null;
}

export function getItemThumbnailUrl(item?: Pick<KnowledgeItem, 'platform' | 'url' | 'embedUrl'> | null): string | null {
  if (!item) return null;
  if (item.platform === 'youtube') {
    const id = extractYouTubeId(item.embedUrl) ?? extractYouTubeId(item.url);
    return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
  }
  return null;
}
