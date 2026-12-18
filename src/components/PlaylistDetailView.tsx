import React, { useState } from 'react';
import {
  Sparkles,
  Plus,
  Play,
  ExternalLink,
  Lock,
  Unlock,
  CheckCircle2,
  Trash2,
  Video,
  Film,
  Globe,
  FileText,
  CalendarPlus,
  Clock,
} from 'lucide-react';
import type {
  DifficultyLevel,
  LearningPlaylist,
  MediaPlatform,
  PlaylistResource,
} from '../types/ability';
import { getItemThumbnailUrl } from '../utils/mediaThumbnail';

interface PlaylistDetailViewProps {
  playlist: LearningPlaylist;
  onCurateBlend: (playlistId: string) => void;
  onAddCustomLink: (
    playlistId: string,
    data: {
      title: string;
      url: string;
      platform: MediaPlatform;
      difficulty: DifficultyLevel;
      durationMinutes: number;
    }
  ) => Promise<{ ok: boolean; reason?: string }>;
  onTogglePrivacy: (playlistId: string) => void;
  onRemoveResource: (playlistId: string, resourceId: string) => void;
  onPlayResource: (resource: PlaylistResource) => void;
  onCreateActionTask: (playlistId: string, resource: PlaylistResource) => void;
}

export const PlaylistDetailView: React.FC<PlaylistDetailViewProps> = ({
  playlist,
  onCurateBlend,
  onAddCustomLink,
  onTogglePrivacy,
  onRemoveResource,
  onPlayResource,
  onCreateActionTask,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState<MediaPlatform>('youtube');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('기초');
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [error, setError] = useState('');
  const [isValidating, setIsValidating] = useState(false);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!url.trim().startsWith('http')) {
      setError('올바른 웹 주소(http:// 또는 https://)를 입력해 주세요.');
      return;
    }
    if (!title.trim()) {
      setError('자료 제목을 입력해 주세요.');
      return;
    }
    setIsValidating(true);
    const result = await onAddCustomLink(playlist.id, {
      title: title.trim(),
      url: url.trim(),
      platform,
      difficulty,
      durationMinutes: Math.max(5, Number(durationMinutes) || 15),
    });
    setIsValidating(false);
    if (!result.ok) {
      setError(result.reason ?? '열람할 수 없는 자료라 플레이리스트에 추가할 수 없습니다.');
      return;
    }
    setUrl('');
    setTitle('');
    setShowAddForm(false);
  };

  const renderPlatformIcon = (p: MediaPlatform) => {
    if (p === 'youtube') return <Video className="h-4 w-4 shrink-0 text-red-400" />;
    if (p === 'instagram') return <Film className="h-4 w-4 shrink-0 text-[#e599ff]" />;
    if (p === 'pdf') return <FileText className="h-4 w-4 shrink-0 text-amber-300" />;
    return <Globe className="h-4 w-4 shrink-0 text-[#2CFF05]" />;
  };

  const totalMinutes = playlist.resources.reduce((s, r) => s + r.durationMinutes, 0);
  const heroThumbs = playlist.resources
    .map((r) => getItemThumbnailUrl(r))
    .filter((u): u is string => Boolean(u))
    .slice(0, 4);

  return (
    <div className="space-y-6 pb-10">
      {/* Spotify Playlist Header (Real Video Thumbnail Mosaic or Cover) */}
      <div className="flex flex-col gap-6 pt-2 sm:flex-row sm:items-end">
        <div
          className={`relative flex h-44 w-44 shrink-0 items-center justify-center overflow-hidden rounded-md bg-gradient-to-br ${playlist.coverGradient} shadow-2xl`}
        >
          {heroThumbs.length >= 4 ? (
            <div className="grid h-full w-full grid-cols-2 grid-rows-2">
              {heroThumbs.map((src, i) => (
                <img key={i} src={src} alt="" className="h-full w-full object-cover" />
              ))}
            </div>
          ) : heroThumbs[0] ? (
            <img src={heroThumbs[0]} alt={playlist.title} className="h-full w-full object-cover" />
          ) : (
            <Sparkles className="h-14 w-14 text-white/90" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <span>커리큘럼 플레이리스트</span>
            <span className="text-[#b3b3b3]">·</span>
            <button
              type="button"
              onClick={() => onTogglePrivacy(playlist.id)}
              className="inline-flex items-center gap-1 text-[#b3b3b3] hover:text-white"
            >
              {playlist.isPrivate ? (
                <>
                  <Lock className="h-3 w-3" /> 비공개
                </>
              ) : (
                <>
                  <Unlock className="h-3 w-3 text-[#2CFF05]" /> 공유 가능
                </>
              )}
            </button>
          </div>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-5xl">
            {playlist.title}
          </h1>
          <p className="mt-3 text-xs leading-relaxed text-[#b3b3b3]">{playlist.description}</p>
          <p className="mt-2 text-xs font-semibold text-white">
            능력 큐레이션 · <span className="text-[#b3b3b3]">{playlist.resources.length}개 자료, 약 {totalMinutes}분</span>
          </p>
        </div>
      </div>

      {/* Spotify Action Row: Big Circular Green Play + AI Blend + Add Link */}
      <div className="flex flex-wrap items-center gap-4 py-2">
        {playlist.resources[0] && (
          <button
            type="button"
            onClick={() => onPlayResource(playlist.resources[0])}
            title="첫 자료부터 학습 시작"
            className="flex h-14 w-14 items-center justify-center rounded-full bg-[#2CFF05] text-black shadow-lg transition hover:scale-105"
          >
            <Play className="ml-0.5 h-6 w-6 fill-current" />
          </button>
        )}

        <button
          type="button"
          onClick={() => onCurateBlend(playlist.id)}
          className="flex h-10 items-center gap-2 rounded-full bg-[#BF00FF] px-5 text-xs font-bold text-white transition hover:brightness-110"
        >
          <Sparkles className="h-4 w-4" />
          <span>AI 큐레이션 & 블렌드</span>
        </button>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="flex h-10 items-center gap-1.5 rounded-full bg-[#2a2a2a] px-4 text-xs font-bold text-white transition hover:bg-[#3a3a3a]"
        >
          <Plus className="h-4 w-4" />
          <span>링크·자료 추가</span>
        </button>

        <span className="ml-auto text-[11px] text-[#b3b3b3]">
          저작권 보호를 위해 공식 임베드·딥링크로 연결됩니다
        </span>
      </div>

      {/* AI Gap / Blend Notice */}
      {playlist.aiGapNotice && (
        <div className="flex items-center gap-2.5 rounded-md bg-[#1f1f1f] px-4 py-3 text-xs text-white">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2CFF05]" />
          <span>{playlist.aiGapNotice}</span>
        </div>
      )}

      {/* Custom Link Add Form */}
      {showAddForm && (
        <form onSubmit={handleAddSubmit} className="space-y-4 rounded-lg bg-[#1f1f1f] p-5">
          <h3 className="text-sm font-bold text-white">공개 학습 링크 / 자료 등록</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[#b3b3b3]">자료 제목</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="예: 파이썬 판다스 그룹바이 정리"
                className="h-11 w-full rounded-md border border-[#535353] bg-[#121212] px-3 text-xs text-white focus:border-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#b3b3b3]">공개 웹 주소 (URL)</label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="h-11 w-full rounded-md border border-[#535353] bg-[#121212] px-3 text-xs text-white focus:border-white focus:outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-[#b3b3b3]">플랫폼</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as MediaPlatform)}
                className="h-11 w-full rounded-md border border-[#535353] bg-[#121212] px-3 text-xs text-white focus:border-white focus:outline-none"
              >
                <option value="youtube">유튜브 / 쇼츠 (임베드)</option>
                <option value="instagram">인스타 릴스 (딥링크)</option>
                <option value="article">웹 아티클 / 블로그</option>
                <option value="pdf">강의 PDF 링크</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#b3b3b3]">난이도</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="h-11 w-full rounded-md border border-[#535353] bg-[#121212] px-3 text-xs text-white focus:border-white focus:outline-none"
              >
                <option value="입문">입문</option>
                <option value="기초">기초</option>
                <option value="실전">실전</option>
                <option value="심화">심화</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#b3b3b3]">예상 학습 시간 (분)</label>
              <input
                type="number"
                min={5}
                max={180}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="h-11 w-full rounded-md border border-[#535353] bg-[#121212] px-3 text-xs text-white focus:border-white focus:outline-none"
              />
            </div>
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="h-10 rounded-full bg-[#2a2a2a] px-4 text-xs font-semibold text-white"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isValidating}
              className="h-10 rounded-full bg-[#2CFF05] px-5 text-xs font-bold text-black disabled:opacity-60"
            >
              {isValidating ? '재생 가능 여부 확인 중...' : '추가하기'}
            </button>
          </div>
        </form>
      )}

      {/* Spotify Tracklist Table (borderless rows, hover highlights) */}
      {playlist.resources.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-sm font-bold text-white">아직 담긴 학습 자료가 없습니다.</p>
          <p className="mt-1 text-xs text-[#b3b3b3]">
            상단의 ‘링크·자료 추가’ 버튼이나 홈 탐색에서 자료를 담아보세요.
          </p>
        </div>
      ) : (
        <div>
          <div className="hidden grid-cols-12 border-b border-white/10 px-4 pb-2 text-xs font-medium text-[#b3b3b3] sm:grid">
            <div className="col-span-1">#</div>
            <div className="col-span-5">제목</div>
            <div className="col-span-2">난이도</div>
            <div className="col-span-1">
              <Clock className="h-4 w-4" />
            </div>
            <div className="col-span-3 text-right">과제 / 원문</div>
          </div>

          <div className="mt-2 space-y-1">
            {playlist.resources.map((res, idx) => (
              <div
                key={res.id}
                onClick={() => onPlayResource(res)}
                className="group grid cursor-pointer grid-cols-1 items-center gap-2 rounded-md px-4 py-2.5 transition hover:bg-white/10 sm:grid-cols-12"
              >
                <div className="hidden text-sm font-medium text-[#b3b3b3] sm:col-span-1 sm:flex items-center">
                  <span className="group-hover:hidden">{idx + 1}</span>
                  <Play className="hidden h-4 w-4 fill-current text-white group-hover:block" />
                </div>

                <div className="flex min-w-0 items-center gap-3 sm:col-span-5">
                  <div
                    className={`relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[4px] bg-gradient-to-br ${res.thumbnailColor}`}
                  >
                    {getItemThumbnailUrl(res) && (
                      <img
                        src={getItemThumbnailUrl(res)!}
                        alt={res.title}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <span className="absolute right-0.5 bottom-0.5 flex h-4 w-4 items-center justify-center rounded-[3px] bg-black/80">
                      {renderPlatformIcon(res.platform)}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-white group-hover:text-[#2CFF05]">
                        {res.title}
                      </p>
                      {res.isAiRecommended && (
                        <span className="shrink-0 rounded-full bg-[#BF00FF]/25 px-2 py-0.5 text-[10px] font-bold text-[#e599ff]">
                          AI 추천
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-[#b3b3b3]">
                      {res.creator} {res.note ? '· 메모 있음' : ''}
                    </p>
                  </div>
                </div>

                <div className="text-xs text-[#b3b3b3] sm:col-span-2">{res.difficulty}</div>

                <div className="text-xs text-[#b3b3b3] sm:col-span-1">{res.durationMinutes}분</div>

                <div
                  className="flex items-center justify-end gap-1 sm:col-span-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onCreateActionTask(playlist.id, res)}
                    className="flex h-8 items-center gap-1 rounded-full bg-[#2a2a2a] px-3 text-[11px] font-semibold text-white transition hover:bg-[#2CFF05] hover:text-black"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    <span>과제 생성</span>
                  </button>
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="원문 열기"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#b3b3b3] hover:text-white"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onRemoveResource(playlist.id, res.id)}
                    title="목록에서 제거"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#b3b3b3] hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
