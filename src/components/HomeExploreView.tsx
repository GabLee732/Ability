import React, { useMemo, useState } from 'react';
import { Play, Plus, Video, Film, Globe, FileText, RefreshCw } from 'lucide-react';
import { KNOWLEDGE_CATEGORIES } from '../data/knowledgeCatalog';
import type { KnowledgeItem, LearningPlaylist, UserActivityEvent } from '../types/ability';
import { rankKnowledgeForUser } from '../utils/recommendationEngine';
import { getItemThumbnailUrl } from '../utils/mediaThumbnail';

interface HomeExploreViewProps {
  userName: string;
  targetRole: string;
  catalog: KnowledgeItem[];
  playlists: LearningPlaylist[];
  events: UserActivityEvent[];
  personalizationEnabled: boolean;
  searchQuery: string;
  isSearchingLive: boolean;
  liveSearchResults: KnowledgeItem[];
  lastFeedUpdatedAt: string;
  isFetchingFeed: boolean;
  onRefreshFeed: () => void;
  onPlayItem: (item: KnowledgeItem) => void;
  onAddToPlaylist: (item: KnowledgeItem, playlistId: string) => void;
  onOpenPlaylist: (playlistId: string) => void;
}

export const HomeExploreView: React.FC<HomeExploreViewProps> = ({
  userName,
  catalog,
  playlists,
  events,
  personalizationEnabled,
  searchQuery,
  isSearchingLive,
  liveSearchResults,
  lastFeedUpdatedAt,
  isFetchingFeed,
  onRefreshFeed,
  onPlayItem,
  onAddToPlaylist,
  onOpenPlaylist,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('전체');
  const [addingItem, setAddingItem] = useState<KnowledgeItem | null>(null);

  const rankedItems = useMemo(
    () => rankKnowledgeForUser(catalog, events, playlists, personalizationEnabled),
    [catalog, events, playlists, personalizationEnabled]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const baseFiltered = rankedItems.filter((item) => {
      const matchesCat = selectedCategory === '전체' || item.category === selectedCategory;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.creator.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });

    if (!q || liveSearchResults.length === 0) return baseFiltered;

    const existingIds = new Set(baseFiltered.map((b) => b.id));
    const mergedLive = liveSearchResults
      .filter((r) => !existingIds.has(r.id))
      .map((r) => ({ ...r, matchScore: 95, matchReason: `'${searchQuery}' 실시간 웹·유튜브 검색` }));
    return [...baseFiltered, ...mergedLive];
  }, [rankedItems, selectedCategory, searchQuery, liveSearchResults]);

  const dailyBlend = rankedItems.slice(0, 5);

  const renderMiniMark = (platform: KnowledgeItem['platform']) => {
    if (platform === 'youtube') return <Video className="h-3.5 w-3.5 text-red-400" />;
    if (platform === 'instagram') return <Film className="h-3.5 w-3.5 text-[#e599ff]" />;
    if (platform === 'pdf') return <FileText className="h-3.5 w-3.5 text-amber-300" />;
    return <Globe className="h-3.5 w-3.5 text-[#2CFF05]" />;
  };

  const renderSpotifyCard = (
    item: KnowledgeItem & { matchScore?: number; matchReason?: string },
    subtitleText: string
  ) => {
    const thumbUrl = getItemThumbnailUrl(item);
    return (
      <div
        key={item.id}
        onClick={() => onPlayItem(item)}
        className="group relative flex cursor-pointer flex-col rounded-md p-3 transition hover:bg-[#1f1f1f]"
      >
        {/* 1:1 Square Cover Art with Real Video Thumbnail & Bottom-Right Mini Mark */}
        <div
          className={`relative aspect-square w-full overflow-hidden rounded-md bg-gradient-to-br ${item.thumbnailColor} shadow-lg`}
        >
          {thumbUrl && (
            <img
              src={thumbUrl}
              alt={item.title}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          )}

          {/* Small Platform Mark at bottom-right (fades out on hover for Play button) */}
          <span className="absolute right-2 bottom-2 flex h-6 w-6 items-center justify-center rounded bg-black/75 backdrop-blur-sm transition-opacity duration-150 group-hover:opacity-0">
            {renderMiniMark(item.platform)}
          </span>

          {/* Hover-only circular green Play button (bottom-right) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlayItem(item);
            }}
            aria-label={`${item.title} 재생`}
            className="absolute right-2 bottom-2 flex h-12 w-12 translate-y-2 items-center justify-center rounded-full bg-[#2CFF05] text-black opacity-0 shadow-xl transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 hover:scale-105"
          >
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </button>

          {/* Subtle hover-only quick-add button (top-right) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setAddingItem(item);
            }}
            title="플레이리스트에 담기"
            className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white opacity-0 transition group-hover:opacity-100 hover:bg-[#BF00FF]"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {/* Strictly 2 clean text lines below artwork */}
        <h3 className="mt-2.5 line-clamp-1 text-sm font-semibold text-white">{item.title}</h3>
        <p className="mt-1 line-clamp-2 text-xs leading-snug text-[#b3b3b3]">{subtitleText}</p>
      </div>
    );
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Spotify-style Filter Pills + Live Feed Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {KNOWLEDGE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`h-8 rounded-full px-3.5 text-xs font-semibold transition ${
                selectedCategory === cat
                  ? 'bg-white text-black'
                  : 'bg-[#2a2a2a] text-white hover:bg-[#3a3a3a]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onRefreshFeed}
          disabled={isFetchingFeed}
          className="flex h-8 items-center gap-1.5 rounded-full bg-[#1f1f1f] px-3 text-[11px] font-semibold text-[#2CFF05] transition hover:bg-[#2a2a2a] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetchingFeed ? 'animate-spin' : ''}`} />
          <span>새 영상·자료 더 가져오기 ({lastFeedUpdatedAt})</span>
        </button>
      </div>

      {/* Quick-Access Grid (like Spotify Home top 2x3 tiles) */}
      {!searchQuery && selectedCategory === '전체' && (
        <section className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {playlists.map((pl) => {
            const plThumb = getItemThumbnailUrl(pl.resources[0]);
            return (
              <div
                key={pl.id}
                onClick={() => onOpenPlaylist(pl.id)}
                className="group relative flex h-16 cursor-pointer items-center gap-3 overflow-hidden rounded-[4px] bg-[#2a2a2a]/70 pr-3 transition hover:bg-[#3a3a3a]/80"
              >
                <div
                  className={`h-16 w-16 shrink-0 overflow-hidden bg-gradient-to-br ${pl.coverGradient}`}
                >
                  {plThumb && (
                    <img
                      src={plThumb}
                      alt={pl.title}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <span className="min-w-0 flex-1 truncate text-sm font-bold text-white">
                  {pl.title}
                </span>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2CFF05] text-black opacity-0 shadow-lg transition group-hover:opacity-100">
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                </span>
              </div>
            );
          })}
        </section>
      )}

      {/* Shelf 1: Personalized AI Daily Blend */}
      {!searchQuery && selectedCategory === '전체' && (
        <section>
          <div className="mb-2 flex items-baseline justify-between px-1">
            <h2 className="text-xl font-bold tracking-tight text-white">
              {userName}님을 위한 AI 데일리 블렌드
            </h2>
            <span className="text-xs font-semibold text-[#b3b3b3]">
              {personalizationEnabled ? '실시간 맞춤 추천' : '기본 추천'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-5">
            {dailyBlend.map((item) =>
              renderSpotifyCard(item, `${item.creator} · 적합도 ${item.matchScore}%`)
            )}
          </div>
        </section>
      )}

      {/* Shelf 2: Background Knowledge Explorer */}
      <section>
        <div className="mb-2 flex items-baseline justify-between px-1">
          <h2 className="text-xl font-bold tracking-tight text-white">
            {searchQuery
              ? `'${searchQuery}' 검색 결과`
              : selectedCategory === '전체'
              ? '백그라운드 지식 & 커리어 탐색'
              : selectedCategory}
          </h2>
          <span className="flex items-center gap-2 text-xs font-semibold text-[#b3b3b3]">
            {isSearchingLive && (
              <span className="inline-flex items-center gap-1 text-[#2CFF05]">
                <RefreshCw className="h-3 w-3 animate-spin" />
                유튜브·웹 실시간 서칭 중...
              </span>
            )}
            <span>{filteredItems.length}개 자료</span>
          </span>
        </div>

        {filteredItems.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm font-semibold text-white">검색 결과가 없습니다.</p>
            <p className="mt-1 text-xs text-[#b3b3b3]">다른 키워드나 카테고리를 선택해 보세요.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-5">
            {filteredItems.map((item) =>
              renderSpotifyCard(
                item,
                `${item.creator} · ${item.difficulty} · ${item.durationMinutes}분`
              )
            )}
          </div>
        )}
      </section>

      {/* Quick Add-to-Playlist Modal */}
      {addingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-sm rounded-lg bg-[#282828] p-5 shadow-2xl">
            <h3 className="text-sm font-bold text-white">플레이리스트에 추가</h3>
            <p className="mt-1 line-clamp-1 text-xs text-[#b3b3b3]">{addingItem.title}</p>
            <div className="mt-4 space-y-1.5">
              {playlists.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => {
                    onAddToPlaylist(addingItem, pl.id);
                    setAddingItem(null);
                  }}
                  className="flex h-11 w-full items-center justify-between rounded-md bg-[#1f1f1f] px-3.5 text-left text-xs font-semibold text-white transition hover:bg-[#333333]"
                >
                  <span className="truncate">{pl.title}</span>
                  <span className="text-[11px] text-[#b3b3b3]">{pl.resources.length}개</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setAddingItem(null)}
              className="mt-4 h-10 w-full rounded-full bg-white text-xs font-bold text-black"
            >
              닫기
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
