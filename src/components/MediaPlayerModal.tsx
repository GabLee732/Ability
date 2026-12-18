import React, { useEffect, useState } from 'react';
import {
  X,
  ExternalLink,
  Sparkles,
  MessageSquare,
  Send,
  FileText,
  Video,
  Film,
  Globe,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  BookOpen,
  Captions,
} from 'lucide-react';
import type { KnowledgeItem, PlaylistResource } from '../types/ability';
import { ensureDetailedDigest } from '../utils/liveFeedFetcher';
import { generateStudyGuidePdf, type AiStudyGuideOverride } from '../utils/pdfGenerator';
import { synthesizeStudyGuide } from '../utils/studyGuideSynthesizer';
import { PdfPreviewModal } from './PdfPreviewModal';

interface MediaPlayerModalProps {
  resource: PlaylistResource;
  relatedItems: KnowledgeItem[];
  muteOnEmbed: boolean;
  volume: number;
  onClose: () => void;
  onSelectItem: (item: KnowledgeItem) => void;
  onPrev: () => void;
  onNext: () => void;
  onSaveNote: (resourceId: string, note: string) => void;
  onAskAi: (resourceId: string, question: string, customAnswer?: string) => void;
  onCreateTask: (resource: PlaylistResource) => void;
}

export const MediaPlayerModal: React.FC<MediaPlayerModalProps> = ({
  resource,
  relatedItems,
  muteOnEmbed,
  volume,
  onClose,
  onSelectItem,
  onPrev,
  onNext,
  onSaveNote,
  onAskAi,
  onCreateTask,
}) => {
  const [note, setNote] = useState(resource.note ?? '');
  const [question, setQuestion] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [isMuted, setIsMuted] = useState(muteOnEmbed);
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(true);
  const [showOriginalSub, setShowOriginalSub] = useState(true);
  const [subtitleLang, setSubtitleLang] = useState<'ko' | 'en' | 'ja'>('ko');
  const [subtitleCues, setSubtitleCues] = useState<
    { start: number; duration: number; original: string; translated: string }[]
  >([]);
  const [subtitleLoading, setSubtitleLoading] = useState(false);
  const [subtitleSourceLang, setSubtitleSourceLang] = useState('');
  const [showFullTranscript, setShowFullTranscript] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [pdfPreview, setPdfPreview] = useState<{ blob: Blob; pageCount: number } | null>(null);
  const [aiGuide, setAiGuide] = useState<AiStudyGuideOverride | null>(null);
  const [aiGuideLoading, setAiGuideLoading] = useState(false);
  const [qaLoading, setQaLoading] = useState(false);
  const playerRef = React.useRef<{
    mute?: () => void;
    unMute?: () => void;
    setVolume?: (v: number) => void;
    playVideo?: () => void;
    getCurrentTime?: () => number;
    seekTo?: (seconds: number, allowSeekAhead: boolean) => void;
    destroy?: () => void;
  } | null>(null);
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setNote(resource.note ?? '');
  }, [resource.id, resource.note]);

  // Extract YouTube video ID from embedUrl or url
  const youtubeVideoId = React.useMemo(() => {
    if (resource.platform !== 'youtube') return null;
    const src = resource.embedUrl || resource.url;
    const match = src.match(/(?:embed\/|v=|youtu\.be\/|shorts\/)([a-zA-Z0-9_-]{6,})/);
    return match?.[1] ?? null;
  }, [resource.platform, resource.embedUrl, resource.url]);

  // Initialize official YouTube IFrame API so volume & unMute work reliably
  useEffect(() => {
    if (!youtubeVideoId || !containerRef.current) return;

    let cancelled = false;

    const mountPlayer = () => {
      if (cancelled || !containerRef.current) return;
      const YT = (window as unknown as {
        YT?: {
          Player: new (
            el: HTMLElement,
            opts: Record<string, unknown>
          ) => {
            mute?: () => void;
            unMute?: () => void;
            setVolume?: (v: number) => void;
            playVideo?: () => void;
            getCurrentTime?: () => number;
            seekTo?: (seconds: number, allowSeekAhead: boolean) => void;
            destroy?: () => void;
          };
        };
      }).YT;
      if (!YT?.Player) return;

      containerRef.current.innerHTML = '';
      const target = document.createElement('div');
      target.className = 'h-full w-full';
      containerRef.current.appendChild(target);

      playerRef.current = new YT.Player(target, {
        videoId: youtubeVideoId,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 0, // Avoid browser auto-mute on un-gestured iframe autoplay
          mute: isMuted ? 1 : 0,
          rel: 0,
          playsinline: 1,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (ev: {
            target: {
              unMute: () => void;
              mute: () => void;
              setVolume: (v: number) => void;
            };
          }) => {
            if (isMuted) {
              ev.target.mute();
            } else {
              ev.target.unMute();
              ev.target.setVolume(Math.max(10, volume));
            }
          },
        },
      });
    };

    const win = window as unknown as {
      YT?: { Player?: unknown };
      onYouTubeIframeAPIReady?: () => void;
    };

    if (win.YT?.Player) {
      mountPlayer();
    } else {
      const prevReady = win.onYouTubeIframeAPIReady;
      win.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        mountPlayer();
      };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
      }
    }

    return () => {
      cancelled = true;
      try {
        playerRef.current?.destroy?.();
      } catch {
        // ignore cleanup error
      }
      playerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [youtubeVideoId]);

  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    try {
      if (isMuted) {
        p.mute?.();
      } else {
        p.unMute?.();
        p.setVolume?.(Math.max(10, volume));
      }
    } catch {
      // ignore if player not ready yet
    }
  }, [isMuted, volume]);

  const handleUnmuteAndPlay = () => {
    setIsMuted(false);
    try {
      playerRef.current?.unMute?.();
      playerRef.current?.setVolume?.(Math.max(10, volume));
      playerRef.current?.playVideo?.();
    } catch {
      // ignore
    }
  };

  // Fetch & AI-translate timestamped captions for the active YouTube video
  useEffect(() => {
    if (!youtubeVideoId || !subtitlesEnabled) return;
    if (typeof window !== 'undefined' && window.location.protocol === 'file:') return;

    let cancelled = false;
    setSubtitleLoading(true);
    setSubtitleCues([]);

    fetch(
      `/api/youtube-subtitles?videoId=${encodeURIComponent(youtubeVideoId)}&lang=${encodeURIComponent(
        subtitleLang
      )}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            available?: boolean;
            sourceLang?: string;
            cues?: { start: number; duration: number; original: string; translated: string }[];
          } | null
        ) => {
          if (cancelled) return;
          if (data?.available && Array.isArray(data.cues)) {
            setSubtitleCues(data.cues);
            setSubtitleSourceLang(data.sourceLang || '');
          } else {
            setSubtitleCues([]);
            setSubtitleSourceLang('');
          }
        }
      )
      .catch(() => {
        if (!cancelled) setSubtitleCues([]);
      })
      .finally(() => {
        if (!cancelled) setSubtitleLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [youtubeVideoId, subtitleLang, subtitlesEnabled]);

  // Poll YT.Player current playback timestamp every 300ms for real-time subtitle sync
  useEffect(() => {
    if (!youtubeVideoId || !subtitlesEnabled) return;
    const timer = setInterval(() => {
      try {
        const t = playerRef.current?.getCurrentTime?.();
        if (typeof t === 'number' && !Number.isNaN(t)) {
          setCurrentTime(t);
        }
      } catch {
        // ignore if player not ready
      }
    }, 300);
    return () => clearInterval(timer);
  }, [youtubeVideoId, subtitlesEnabled]);

  const activeCue = React.useMemo(() => {
    if (subtitleCues.length === 0) return null;
    const exact = subtitleCues.find(
      (c) => currentTime >= c.start && currentTime < c.start + c.duration + 0.4
    );
    if (exact) return exact;
    // Before first cue starts, preview first cue
    if (currentTime < subtitleCues[0].start) return subtitleCues[0];
    return null;
  }, [subtitleCues, currentTime]);

  const handleSaveNote = () => {
    onSaveNote(resource.id, note);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q || qaLoading) return;
    setQuestion('');

    if (typeof window !== 'undefined' && window.location.protocol !== 'file:') {
      setQaLoading(true);
      try {
        const resp = await fetch('/api/ai-qa', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: resource.title,
            creator: resource.creator,
            summary: resource.summary,
            cues: subtitleCues,
            question: q,
            history: resource.qaHistory,
          }),
        });
        if (resp.ok) {
          const data = (await resp.json()) as { configured?: boolean; answer?: string | null };
          if (data.configured && data.answer) {
            onAskAi(resource.id, q, data.answer);
            setQaLoading(false);
            return;
          }
        }
      } catch {
        // Fallback to local answer below
      }
      setQaLoading(false);
    }

    onAskAi(resource.id, q);
  };

  const digest = ensureDetailedDigest(resource);

  // Request Gemini AI structured study guide once captions finish loading (or immediately for non-video)
  useEffect(() => {
    if (youtubeVideoId && subtitleLoading) return;
    if (typeof window !== 'undefined' && window.location.protocol === 'file:') return;

    let cancelled = false;
    setAiGuide(null);
    setAiGuideLoading(true);

    fetch('/api/ai-study-guide', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: resource.title,
        creator: resource.creator,
        summary: resource.summary,
        cues: subtitleCues,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { configured?: boolean; guide?: AiStudyGuideOverride | null } | null) => {
        if (!cancelled && data?.configured && data.guide) {
          setAiGuide(data.guide);
        }
      })
      .catch(() => {
        // Silently fall back to local synthesizer
      })
      .finally(() => {
        if (!cancelled) setAiGuideLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [resource.id, youtubeVideoId, subtitleLoading, subtitleCues]);

  const localStudyGuide = React.useMemo(
    () => synthesizeStudyGuide(resource, digest, subtitleCues),
    [resource, digest, subtitleCues]
  );
  const studyGuide = aiGuide ?? localStudyGuide;
  const displayOverview = aiGuide?.overview || digest.overview;

  const handleOpenStudyPdf = () => {
    const resWithCurrentNote: PlaylistResource = { ...resource, note };
    const generated = generateStudyGuidePdf(resWithCurrentNote, digest, subtitleCues, aiGuide);
    setPdfPreview(generated);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-5 backdrop-blur-sm">
      <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl bg-[#121212] shadow-2xl">
        {/* Header with Prev / Next Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {resource.platform === 'youtube' && <Video className="h-5 w-5 shrink-0 text-red-400" />}
            {resource.platform === 'instagram' && (
              <Film className="h-5 w-5 shrink-0 text-[#e599ff]" />
            )}
            {resource.platform === 'article' && <Globe className="h-5 w-5 shrink-0 text-[#2CFF05]" />}
            {resource.platform === 'pdf' && <FileText className="h-5 w-5 shrink-0 text-amber-300" />}
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                {resource.title}
              </h2>
              <p className="truncate text-xs text-[#b3b3b3]">
                {resource.creator} · {resource.difficulty} · {resource.durationMinutes}분
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Prev / Next Video Buttons */}
            <button
              type="button"
              onClick={onPrev}
              title="이전 영상/자료"
              className="flex h-9 items-center gap-1 rounded-full bg-[#2a2a2a] px-3 text-xs font-semibold text-white hover:bg-[#3a3a3a]"
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">이전</span>
            </button>
            <button
              type="button"
              onClick={onNext}
              title="다음 영상/자료"
              className="flex h-9 items-center gap-1 rounded-full bg-[#2a2a2a] px-3 text-xs font-semibold text-white hover:bg-[#3a3a3a]"
            >
              <span className="hidden sm:inline">다음</span>
              <ChevronRight className="h-4 w-4" />
            </button>

            {resource.platform === 'youtube' && (
              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                title={isMuted ? '소리 켜기' : '음소거'}
                className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition ${
                  isMuted
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'bg-[#2CFF05]/20 text-[#2CFF05]'
                }`}
              >
                {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                <span className="hidden md:inline">{isMuted ? '음소거됨' : '소리 켜짐'}</span>
              </button>
            )}

            <a
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-9 items-center gap-1 rounded-full bg-[#2a2a2a] px-3 text-xs font-semibold text-white hover:bg-[#3a3a3a]"
            >
              <span>원문</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="플레이어 닫기"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#b3b3b3] hover:bg-[#2a2a2a] hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
          {/* Left: Media Player + Related Videos Navigation Bar + Full AI Digest */}
          <div className="space-y-5 border-b border-white/10 p-5 lg:col-span-7 lg:border-b-0 lg:border-r">
            {resource.platform === 'youtube' && youtubeVideoId ? (
              <div className="space-y-2">
                <div
                  ref={containerRef}
                  className="aspect-video w-full overflow-hidden rounded-lg bg-black"
                />
                <div className="flex items-center justify-between text-[11px] text-[#b3b3b3]">
                  <span>
                    브라우저 정책상 자동재생 시 소리가 차단될 수 있어, 재생 버튼 또는 우측 버튼으로 소리 켜고 바로 재생할 수 있습니다.
                  </span>
                  <button
                    type="button"
                    onClick={handleUnmuteAndPlay}
                    className="shrink-0 rounded-full bg-[#2CFF05] px-3 py-1 font-bold text-black hover:brightness-110"
                  >
                    🔊 소리 켜고 재생
                  </button>
                </div>

                {/* Real-Time AI Translated Subtitle Bar */}
                <div className="rounded-lg bg-[#080808] p-3.5">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSubtitlesEnabled((v) => !v)}
                        className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                          subtitlesEnabled
                            ? 'bg-[#2CFF05]/20 text-[#2CFF05]'
                            : 'bg-[#2a2a2a] text-[#b3b3b3]'
                        }`}
                      >
                        <Captions className="h-3.5 w-3.5" />
                        <span>AI 실시간 번역 자막 {subtitlesEnabled ? 'ON' : 'OFF'}</span>
                      </button>
                      {subtitleSourceLang && (
                        <span className="text-[10px] text-[#b3b3b3]">
                          원문({subtitleSourceLang}) → 실시간 해석
                        </span>
                      )}
                    </div>

                    {subtitlesEnabled && (
                      <div className="flex items-center gap-1.5">
                        <select
                          value={subtitleLang}
                          onChange={(e) =>
                            setSubtitleLang(e.target.value as 'ko' | 'en' | 'ja')
                          }
                          aria-label="자막 번역 언어"
                          className="h-7 rounded-md bg-[#1f1f1f] px-2 text-[11px] font-semibold text-white focus:outline-none"
                        >
                          <option value="ko">한국어 (KO)</option>
                          <option value="en">English (EN)</option>
                          <option value="ja">日本語 (JA)</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => setShowOriginalSub((v) => !v)}
                          className={`h-7 rounded-md px-2 text-[11px] font-semibold ${
                            showOriginalSub
                              ? 'bg-[#BF00FF]/25 text-[#e599ff]'
                              : 'bg-[#1f1f1f] text-[#b3b3b3]'
                          }`}
                        >
                          원문 {showOriginalSub ? '표시' : '숨김'}
                        </button>
                        {subtitleCues.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setShowFullTranscript((v) => !v)}
                            className="h-7 rounded-md bg-[#1f1f1f] px-2 text-[11px] font-semibold text-white hover:bg-[#2a2a2a]"
                          >
                            {showFullTranscript ? '스크립트 접기' : `전체 ${subtitleCues.length}줄`}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {subtitlesEnabled && (
                    <div className="min-h-[54px] rounded-md bg-[#121212] px-3.5 py-2.5 text-center">
                      {subtitleLoading ? (
                        <p className="text-xs text-[#b3b3b3]">
                          영상의 원문 음성을 분석해 실시간 번역 자막을 생성하고 있습니다...
                        </p>
                      ) : activeCue ? (
                        <div className="space-y-1">
                          <p className="text-sm font-bold leading-snug text-[#2CFF05]">
                            {activeCue.translated}
                          </p>
                          {showOriginalSub && activeCue.original !== activeCue.translated && (
                            <p className="text-[11px] text-[#b3b3b3]">{activeCue.original}</p>
                          )}
                        </div>
                      ) : subtitleCues.length > 0 ? (
                        <p className="text-xs text-[#727272]">
                          영상을 재생하면 현재 구간에 맞는 실시간 번역 자막이 표시됩니다.
                        </p>
                      ) : (
                        <p className="text-xs text-[#b3b3b3]">
                          공개 자막 트랙이 없는 영상입니다. 아래 ‘AI 영상 전체 내용 심층 정리본’을 참고해 주세요.
                        </p>
                      )}
                    </div>
                  )}

                  {subtitlesEnabled && showFullTranscript && subtitleCues.length > 0 && (
                    <div className="mt-2 max-h-44 space-y-1 overflow-y-auto rounded-md bg-[#121212] p-2">
                      {subtitleCues.map((cue, idx) => {
                        const isActive = activeCue?.start === cue.start;
                        const mins = Math.floor(cue.start / 60);
                        const secs = Math.floor(cue.start % 60)
                          .toString()
                          .padStart(2, '0');
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              playerRef.current?.seekTo?.(cue.start, true);
                              playerRef.current?.playVideo?.();
                              setCurrentTime(cue.start);
                            }}
                            className={`flex w-full items-start gap-2.5 rounded px-2.5 py-1.5 text-left text-xs transition ${
                              isActive ? 'bg-[#2CFF05]/15' : 'hover:bg-[#1f1f1f]'
                            }`}
                          >
                            <span className="shrink-0 font-mono text-[10px] text-[#2CFF05]">
                              {mins}:{secs}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className={isActive ? 'font-bold text-white' : 'text-[#e5e5e5]'}>
                                {cue.translated}
                              </p>
                              {showOriginalSub && cue.original !== cue.translated && (
                                <p className="text-[10px] text-[#727272]">{cue.original}</p>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : resource.platform === 'instagram' && resource.embedUrl ? (
              <div className="flex w-full flex-col items-center rounded-lg bg-black p-3">
                <div className="h-[440px] w-full max-w-[360px] overflow-hidden rounded-lg bg-black">
                  <iframe
                    src={resource.embedUrl}
                    title={resource.title}
                    className="h-full w-full border-0"
                    allow="encrypted-media"
                    allowFullScreen
                  />
                </div>
                <p className="mt-2 text-[11px] text-[#b3b3b3]">
                  인스타그램 공식 임베드로 사이트 이동 없이 바로 재생합니다.
                </p>
              </div>
            ) : (
              <div className="flex flex-col justify-center rounded-lg bg-[#181818] p-6">
                <div className="mb-3 flex items-center gap-2 text-xs font-bold text-[#2CFF05]">
                  <BookOpen className="h-4 w-4" />
                  <span>아티클 / PDF 핵심 본문 뷰어</span>
                </div>
                <p className="text-sm leading-relaxed text-white">{digest.overview}</p>
                <div className="mt-4">
                  <a
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-[#2CFF05] px-5 text-xs font-bold text-black hover:brightness-110"
                  >
                    <span>원문 전체 페이지 열기</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            )}

            {/* Related / Next Videos Bar (다른 영상으로 바로 이동) */}
            {relatedItems.length > 0 && (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-white">다른 관련 영상 · 자료로 바로 이동</span>
                  <span className="text-[11px] text-[#b3b3b3]">클릭 시 즉시 전환</span>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {relatedItems.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => onSelectItem(rel)}
                      className="flex w-52 shrink-0 items-center gap-2.5 rounded-md bg-[#1f1f1f] p-2 text-left transition hover:bg-[#2a2a2a]"
                    >
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] bg-gradient-to-br ${rel.thumbnailColor}`}
                      >
                        <Video className="h-4 w-4 text-white/80" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-white">{rel.title}</p>
                        <p className="truncate text-[10px] text-[#b3b3b3]">
                          {rel.difficulty} · {rel.durationMinutes}분
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Comprehensive AI Study Digest (전체 내용 심층 정리본) */}
            <div className="space-y-4 rounded-lg bg-[#181818] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-[#2CFF05]">
                  <Sparkles className="h-4 w-4" />
                  AI 영상 전체 내용 심층 정리본
                  {aiGuideLoading && (
                    <span className="rounded-full bg-[#2a2a2a] px-2 py-0.5 text-[10px] font-medium text-[#b3b3b3]">
                      Gemini 분석 중...
                    </span>
                  )}
                  {!aiGuideLoading && aiGuide && (
                    <span className="rounded-full bg-[#BF00FF]/25 px-2 py-0.5 text-[10px] font-bold text-[#e599ff]">
                      Gemini AI 적용됨
                    </span>
                  )}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenStudyPdf}
                    className="flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold text-black transition hover:bg-[#2CFF05]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>정리본 PDF 보기</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCreateTask(resource)}
                    className="rounded-full bg-[#BF00FF] px-3.5 py-1.5 text-[11px] font-bold text-white transition hover:brightness-110"
                  >
                    + 내 일정에 액션 트랙 생성
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-[11px] font-bold text-[#b3b3b3]">1. 학습 목표 및 전체 개요</p>
                <p className="text-xs leading-relaxed text-[#e5e5e5]">{displayOverview}</p>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-bold text-[#b3b3b3]">
                  2. 핵심 개념 및 용어 정리 ({studyGuide.concepts.length}개)
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {studyGuide.concepts.slice(0, 5).map((c, idx) => (
                    <div key={idx} className="rounded-md bg-[#121212] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#2CFF05]">{c.term}</span>
                        <span className="rounded bg-[#2a2a2a] px-2 py-0.5 text-[10px] text-[#b3b3b3]">
                          {c.timestamp}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#d4d4d4]">{c.definition}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-bold text-[#b3b3b3]">
                  3. 핵심 이론 & 단계별 진행 방식
                </p>
                {studyGuide.workflowSteps.slice(0, 5).map((st) => (
                  <div key={st.stepNumber} className="rounded-md bg-[#121212] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">Step {st.stepNumber}</span>
                      <span className="rounded bg-[#2a2a2a] px-2 py-0.5 text-[10px] text-[#e599ff]">
                        {st.timestamp}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#cccccc]">{st.detail}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-[#b3b3b3]">4. 실전 사용법 & 핵심 포인트</p>
                <ul className="space-y-1 text-xs leading-relaxed text-[#e5e5e5]">
                  {studyGuide.practicalUsages.slice(0, 4).map((u, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="text-[#2CFF05]">•</span>
                      <span>{u.detail}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-md bg-[#BF00FF]/10 p-3">
                <p className="text-[11px] font-bold text-[#e599ff]">
                  5. 자가 점검 복습 질문 ({studyGuide.reviewQuestions.length}문항 · PDF에 해설 수록)
                </p>
                <p className="mt-1 text-xs text-white">
                  {studyGuide.reviewQuestions[0]?.question ?? digest.practicePrompt}
                </p>
              </div>
            </div>
          </div>

          {/* Right: Learning Note + AI Q&A (feeds Dynamic Portfolio) */}
          <div className="flex flex-col gap-4 p-5 lg:col-span-5">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-bold text-white">
                  학습 메모 (성장 증명서 자동 연동)
                </label>
                {savedNotice && (
                  <span className="flex items-center gap-1 text-[11px] text-[#2CFF05]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> 저장됨
                  </span>
                )}
              </div>
              <textarea
                rows={4}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="배운 핵심 공식, 코드, 인사이트를 기록해 두세요..."
                className="w-full rounded-md border border-[#3a3a3a] bg-[#181818] p-3 text-xs text-white placeholder-[#727272] focus:border-white focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveNote}
                className="mt-2 h-10 w-full rounded-full bg-[#2a2a2a] text-xs font-semibold text-white transition hover:bg-[#2CFF05] hover:text-black"
              >
                메모 저장하기
              </button>
            </div>

            <div className="flex flex-1 flex-col border-t border-white/10 pt-4">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#e599ff]">
                <MessageSquare className="h-4 w-4 text-[#BF00FF]" />
                <span>AI 튜터 Q&A</span>
              </div>
              <div className="mb-3 max-h-60 flex-1 space-y-2.5 overflow-y-auto pr-1">
                {resource.qaHistory.length === 0 ? (
                  <p className="rounded-md bg-[#181818] p-3 text-center text-[11px] text-[#b3b3b3]">
                    이 자료에서 헷갈리는 개념을 질문해 보세요. Q&A 기록은 성장 증명서에 함께 엮입니다.
                  </p>
                ) : (
                  resource.qaHistory.map((qa, idx) => (
                    <div key={idx} className="space-y-1 rounded-md bg-[#181818] p-3 text-xs">
                      <p className="font-semibold text-[#2CFF05]">Q. {qa.question}</p>
                      <p className="leading-relaxed text-[#e5e5e5]">A. {qa.answer}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAsk} className="flex gap-2">
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="예: 이 개념을 실무에 어떻게 적용하나요?"
                  className="h-10 flex-1 rounded-full border border-[#3a3a3a] bg-[#181818] px-4 text-xs text-white placeholder-[#727272] focus:border-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={qaLoading}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#BF00FF] text-white transition hover:brightness-110 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
      {pdfPreview && (
        <PdfPreviewModal
          title={resource.title}
          pdfBlob={pdfPreview.blob}
          pageCount={pdfPreview.pageCount}
          onClose={() => setPdfPreview(null)}
        />
      )}
    </div>
  );
};
